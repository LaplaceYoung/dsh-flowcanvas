import { z } from 'zod';
import { parseFigure } from './stem/spec.mjs';
import { labShape, validateLab } from './lab.mjs';
import { formShape, validateForm } from './form.mjs';
import { validTikzSource } from './tikz-protocol.mjs';
import { dataPlotBlock } from './data-plot.mjs';
import { topologyBlock } from './topology.mjs';
import { chartBlock } from './chart.mjs';

const short = z.string().trim().min(1).max(100);
const prose = z.string().trim().min(1).max(12_000);
const table = z.object({
  type: z.literal('table'), caption: short,
  columns: z.array(short).min(2).max(6),
  rows: z.array(z.array(z.union([z.string().max(240), z.number().finite()])).min(2).max(6)).min(1).max(12),
});
const visual = z.discriminatedUnion('type', [
  table,
  z.strictObject({ type: z.literal('formula'), title: short,
    tex: z.array(z.string().trim().min(1).max(1500)).min(1).max(3),
    note: prose.max(1200).optional() }),
  dataPlotBlock,
  chartBlock,
  topologyBlock,
  z.object({ type: z.literal('tikz'), alt: short, source: z.string().trim().min(1).refine(validTikzSource, 'TeX source exceeds 12 KiB') }),
  z.object({ type: z.literal('lab'), ...labShape }),
  z.object({ type: z.literal('form'), ...formShape }).strict(),
  z.object({ type: z.literal('html'), title: short, body: z.string().min(1).max(18_000),
    height: z.number().int().min(100).max(480).default(180) }),
  z.object({ type: z.literal('power'), setup: z.object({}).passthrough() }),
]);
const leaf = z.union([z.object({ type: z.literal('markdown'), text: prose }), visual]);
const grid = z.object({ type: z.literal('grid'), columns: z.array(z.array(leaf).min(1).max(4)).min(2).max(3) });
const pair = z.object({
  type: z.literal('pair'), text: prose.max(1800), visual,
  position: z.enum(['start', 'end']).default('end'),
  layout: z.enum(['auto', 'stack']).default('auto'),
});
const disclosure = z.object({
  type: z.literal('disclosure'), label: short, blocks: z.array(leaf).min(1).max(4),
});
const sheet = z.object({
  title: short.optional(), blocks: z.array(z.union([leaf, grid, pair, disclosure])).min(1).max(16),
});

function resolveLeaf(block) {
  if (block.type === 'lab') return validateLab(block);
  if (block.type === 'form') return validateForm(block);
  if (block.type === 'table' && block.rows.some(row => row.length !== block.columns.length)) {
    throw new Error('Each table row must have one cell per column');
  }
  return block.type === 'power'
    ? { ...block, setup: parseFigure('power', JSON.stringify(block.setup)) }
    : block;
}

function resolveBlock(block) {
  switch (block.type) {
    case 'grid': return { ...block, columns: block.columns.map(column => column.map(resolveLeaf)) };
    case 'pair': return { ...block, visual: resolveLeaf(block.visual) };
    case 'disclosure': return { ...block, blocks: block.blocks.map(resolveLeaf) };
    default: return resolveLeaf(block);
  }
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
    blocks: result.data.blocks.map(resolveBlock),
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
