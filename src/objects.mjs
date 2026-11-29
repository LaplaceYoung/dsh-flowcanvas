import { fromMarkdown } from 'mdast-util-from-markdown';
import { z } from 'zod';
import { parseFigure } from './stem/spec.mjs';
import { validTikzSource } from './tikz-protocol.mjs';

const key = z.string().regex(/^[a-z][a-z0-9-]{0,47}$/);
const address = z.string().regex(/^\d{1,16}\/[a-z][a-z0-9-]{0,47}$/);
const title = z.string().trim().min(1).max(100);
const base = { schema: z.literal(1), key };
const tikzSource = z.string().trim().min(1).refine(validTikzSource, 'TeX source exceeds 12 KiB');
const create = z.object({
  ...base, op: z.literal('create'), title, summary: z.string().trim().min(1).max(300),
}).and(z.discriminatedUnion('renderer', [
  z.object({ renderer: z.literal('power'), props: z.object({}).passthrough() }),
  z.object({ renderer: z.literal('tikz'), props: z.object({ source: tikzSource }) }),
  z.object({ renderer: z.literal('html'), props: z.object({
    body: z.string().min(1).max(18_000),
    height: z.number().int().min(100).max(480).default(220),
    targets: z.record(key, title).refine(targets => Object.keys(targets).length <= 20),
  }) }),
]));
const revise = z.object({
  ...base, op: z.literal('revise'), object: address, base: address, target: key,
  change: z.union([z.object({ source: tikzSource }).strict(), z.object({
    maxWidthPx: z.number().int().min(240).max(900),
    paddingBlockPx: z.number().int().min(0).max(32),
  }).strict()]),
});

export const objectFence = 'canvas-object';

export function parseObject(code) {
  if (code.length > 24_000) throw new Error('Object exceeds 24,000 characters');
  const value = JSON.parse(code);
  const spec = (value?.op === 'revise' ? revise : create).parse(value);
  if (spec.renderer === 'power') spec.props = parseFigure('power', JSON.stringify(spec.props));
  return spec;
}

function declarations(row) {
  if (!row.text.includes(objectFence)) return [];
  return fromMarkdown(row.text).children.flatMap(node => {
    if (node.type !== 'code' || node.lang !== objectFence) return [];
    const line = row.text.slice(node.position.start.offset).split('\n', 1)[0];
    const delimiter = line.match(/^(`{3,}|~{3,})/)?.[0];
    if (!delimiter) return [];
    const closing = row.text.slice(node.position.start.offset, node.position.end.offset).trimEnd().split('\n').at(-1).trim();
    if (closing.length < delimiter.length || ![...closing].every(character => character === delimiter[0])) return [];
    try { return [parseObject(node.value)]; }
    catch { return []; }
  });
}

export function indexObjects(rows, cache = new WeakMap()) {
  const versions = new Map();
  const errors = new Map();
  for (const row of rows) {
    if (row.role !== 'assistant' || row.streaming) continue;
    let specs = cache.get(row);
    if (!specs) {
      specs = declarations(row);
      cache.set(row, specs);
    }
    const keys = new Set();
    const duplicates = new Set();
    for (const spec of specs) {
      if (keys.has(spec.key)) duplicates.add(spec.key);
      keys.add(spec.key);
    }
    for (const spec of specs) {
      const id = row.seq + '/' + spec.key;
      if (duplicates.has(spec.key)) {
        errors.set(id, 'duplicate');
        continue;
      }
      if (versions.has(id)) continue;
      if (spec.op === 'create') {
        versions.set(id, { id, object: id, title: spec.title, summary: spec.summary, renderer: spec.renderer, props: spec.props, changes: [] });
        continue;
      }
      const prior = versions.get(spec.base);
      if (!prior || Number(spec.base.split('/')[0]) >= row.seq) {
        errors.set(id, 'missingBase');
        continue;
      }
      if (prior.object !== spec.object) {
        errors.set(id, 'badTarget');
        continue;
      }
      const replacement = Object.hasOwn(spec.change, 'source');
      const next = { ...prior, id, base: prior.id, target: spec.target };
      if (replacement && prior.renderer === 'tikz' && spec.target === 'figure') {
        versions.set(id, { ...next, props: { source: spec.change.source } });
      } else if (!replacement && prior.renderer === 'html' && Object.hasOwn(prior.props.targets, spec.target)) {
        versions.set(id, { ...next, changes: [...prior.changes, { target: spec.target, ...spec.change }] });
      } else {
        errors.set(id, 'badTarget');
      }
    }
  }
  return { versions, errors };
}

export function currentVersion(versions, state, object) {
  const active = state.active[object];
  return versions.get(active)?.object === object ? active : object;
}

export function applyVersion(versions, state, id) {
  const version = versions.get(id);
  if (!version?.base || currentVersion(versions, state, version.object) !== version.base) return state;
  return { ...state, active: { ...state.active, [version.object]: id } };
}

export function undoVersion(versions, state, object) {
  const version = versions.get(currentVersion(versions, state, object));
  if (!version?.base) return state;
  return { ...state, active: { ...state.active, [object]: version.base } };
}

export function objectQuote(version, target, label, context) {
  const facts = Object.entries(context).map(([name, value]) => name + ': ' + value).join('\n');
  const text = [
    'Canvas object: ' + version.title,
    'Address: ' + version.object,
    'Version: ' + version.id,
    'Target: ' + target + ' (' + label + ')',
    facts,
  ].filter(Boolean).join('\n');
  return { text, summary: { label: version.title + ' · ' + label, title: version.title, detail: version.id, body: facts } };
}
