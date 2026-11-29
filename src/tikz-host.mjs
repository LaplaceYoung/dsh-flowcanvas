import { createHash } from 'node:crypto';
import { Worker } from 'node:worker_threads';
import { tikzPath, tikzSourceLimit } from './tikz-protocol.mjs';

const workerFile = new URL('./tikz-worker.mjs', import.meta.url);

function sourceDocument(source) {
  const commands = source.replace(/(?<!\\)%[^\n]*/g, '');
  if (/\\documentclass\b/.test(commands)) throw new Error('The renderer supplies the standalone document class.');
  return /\\begin\s*\{\s*document\s*\}/.test(commands)
    ? source
    : '\\begin{document}\n' + source + '\n\\end{document}';
}

function compile(source, signal) {
  return new Promise((resolve, reject) => {
    signal.throwIfAborted();
    const worker = new Worker(workerFile, {
      workerData: { source },
      env: {},
      execArgv: [],
      resourceLimits: { maxOldGenerationSizeMb: 160, maxYoungGenerationSizeMb: 24, stackSizeMb: 4 },
    });
    let settled = false;
    async function finish(result) {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      signal.removeEventListener('abort', cancel);
      await worker.terminate();
      resolve(result);
    }
    const cancel = () => void finish({ status: 499, error: 'Compilation cancelled.' });
    const timer = setTimeout(() => {
      void finish({ status: 422, error: 'Compilation exceeded 8 seconds.' });
    }, 8000);
    signal.addEventListener('abort', cancel, { once: true });
    worker.on('message', result => void finish(result));
    worker.on('error', () => void finish({ error: 'The compiler ran out of resources or could not start.' }));
    worker.on('exit', () => void finish({ error: 'The compiler exited without producing a figure.' }));
  });
}

async function readSource(request, signal) {
  const reader = request.body?.getReader();
  if (!reader) return '';
  const onAbort = () => { void reader.cancel().catch(() => {}); };
  signal.addEventListener('abort', onAbort, { once: true });
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let size = 0;
  let source = '';
  try {
    signal.throwIfAborted();
    for (;;) {
      const { done, value } = await reader.read();
      signal.throwIfAborted();
      if (done) return source + decoder.decode();
      size += value.byteLength;
      if (size > tikzSourceLimit) {
        onAbort();
        throw new Error('The TeX source is limited to 12 KiB.');
      }
      source += decoder.decode(value, { stream: true });
    }
  } finally {
    signal.removeEventListener('abort', onAbort);
    reader.releaseLock();
  }
}

export function registerTikz(ctx) {
  const lifetime = new AbortController();
  let pending = 0;
  let chain = Promise.resolve();
  const cache = new Map();
  const reply = (body, status = 200) => Response.json(body, {
    status, headers: { 'cache-control': 'no-store' },
  });
  ctx.effect(() => async () => {
    lifetime.abort();
    await chain;
  });
  ctx.effect(() => ctx.connection.fetch.register({
    path: tikzPath,
    methods: ['POST'],
    requestBody: 'streaming',
    async fetch(request) {
      if (pending >= 12) return reply({ error: 'The TeX compiler queue is full. Try again shortly.' }, 503);
      const type = request.headers.get('content-type')?.split(';')[0];
      if (type !== 'text/plain') return reply({ error: 'Expected plain UTF-8 TeX.' }, 415);
      const signal = AbortSignal.any([request.signal, lifetime.signal]);
      pending++;
      try {
        const source = await readSource(request, AbortSignal.any([signal, AbortSignal.timeout(5000)]));
        if (!source.trim()) return reply({ error: 'The TeX source is empty.' }, 400);
        const document = sourceDocument(source);
        const hash = createHash('sha256').update(document).digest('hex');
        const task = chain.then(async () => {
          signal.throwIfAborted();
          if (cache.has(hash)) {
            const existing = cache.get(hash);
            cache.delete(hash);
            cache.set(hash, existing);
            return { svg: existing };
          }
          const result = await compile(document, signal);
          if (result.svg) {
            cache.set(hash, result.svg);
            if (cache.size > 8) cache.delete(cache.keys().next().value);
          }
          return result;
        });
        chain = task.then(() => {}, () => {});
        const result = await task;
        return reply(result.svg ? { svg: result.svg } : { error: result.error }, result.status ?? (result.svg ? 200 : 422));
      } catch (error) {
        return reply({ error: signal.aborted ? 'Compilation cancelled.' : String(error?.message ?? error).slice(0, 256) },
          signal.aborted ? 499 : 400);
      } finally {
        pending--;
      }
    },
  }));
}
