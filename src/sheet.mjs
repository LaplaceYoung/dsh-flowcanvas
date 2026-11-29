import { z } from 'zod';
import { parseFigure } from './stem/spec.mjs';

const short = z.string().trim().min(1).max(100);
const leaf = z.discriminatedUnion('type', [
  z.object({ type: z.literal('markdown'), text: z.string().min(1).max(12_000) }),
  z.object({ type: z.literal('html'), title: short, body: z.string().min(1).max(18_000),
    height: z.number().int().min(100).max(480).default(180) }),
  z.object({ type: z.literal('power'), setup: z.object({}).passthrough() }),
]);
const grid = z.object({ type: z.literal('grid'), columns: z.array(z.array(leaf).min(1).max(4)).min(2).max(3) });
const sheet = z.object({ title: short, blocks: z.array(z.union([leaf, grid])).min(1).max(16) });

function resolveLeaf(block) {
  return block.type === 'power'
    ? { ...block, setup: parseFigure('power', JSON.stringify(block.setup)) }
    : block;
}

export function parseSheet(code) {
  if (code.length > 48_000) throw new Error('Canvas is too long (48,000 character limit)');
  let data;
  try { data = JSON.parse(code); }
  catch { throw new Error('Use valid JSON in the stem-sheet fence'); }
  const result = sheet.safeParse(data);
  if (!result.success) {
    const issue = result.error.issues[0];
    throw new Error([issue.path.join('.'), issue.message].filter(Boolean).join(' · '));
  }
  return {
    title: result.data.title,
    blocks: result.data.blocks.map(block => block.type === 'grid'
      ? { ...block, columns: block.columns.map(column => column.map(resolveLeaf)) }
      : resolveLeaf(block)),
  };
}

function textOf(content) {
  return (content ?? []).filter(block => block.type === 'text').map(block => block.text).join('\n\n');
}

export function conversationRows(entries, cache = new WeakMap()) {
  const rows = [];
  const live = new Map();
  for (const { event } of entries) {
    const { type, data, seq, surfaceOp } = event;
    if (type === 'user/message' && surfaceOp === 'append' && data.source.kind === 'user') {
      const row = cache.get(event) ?? { id: 'user-' + data.id, seq, role: 'user', text: textOf(data.content) };
      cache.set(event, row);
      rows.push(row);
    } else if (type === 'assistant/message' && surfaceOp === 'append') {
      const row = cache.get(event) ?? { id: 'assistant-' + seq, seq, role: 'assistant', text: textOf(data.message.content) };
      cache.set(event, row);
      rows.push(row);
    } else if (type === 'assistant/live-chunk' && data.chunk.type === 'text-delta') {
      let attempt = live.get(data.attemptId);
      if (!attempt) {
        attempt = { id: 'live-' + data.attemptId, seq, role: 'assistant', blocks: [], streaming: true };
        live.set(data.attemptId, attempt);
      }
      const { index, text } = data.chunk;
      attempt.blocks[index] = (attempt.blocks[index] ?? '') + text;
    }
  }
  const active = [...live.values()].map(({ blocks, ...row }) => ({ ...row, text: blocks.filter(Boolean).join('\n\n') }));
  return [...rows, ...active].filter(row => row.text.trim()).sort((a, b) => a.seq - b.seq);
}
