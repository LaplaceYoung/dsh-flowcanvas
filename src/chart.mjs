import { z } from 'zod';

export const chartFence = 'stem-chart';
const label = z.string().trim().min(1).max(120);
const fields = {
  kind: z.enum(['bar', 'heatmap']),
  title: label,
  unit: z.string().trim().min(1).max(24).optional(),
  note: z.string().trim().min(1).max(300).optional(),
  columns: z.array(label).min(2).max(8).optional(),
  rows: z.array(z.tuple([label]).rest(z.number().min(-1e100).max(1e100).nullable())).min(1).max(12),
};

function validateChart({ kind, columns, rows }, context) {
  if (kind === 'heatmap' && (!columns || new Set(columns).size !== columns.length)) {
    context.addIssue({ code: 'custom', path: ['columns'], message: 'Give unique column labels for a heatmap.' });
    return;
  }
  if (kind === 'bar' && columns) {
    context.addIssue({ code: 'custom', path: ['columns'], message: 'Use one value per row in a bar chart. Omit columns.' });
  }
  const used = new Set();
  for (const [index, [name, ...values]] of rows.entries()) {
    if (used.has(name)) {
      context.addIssue({ code: 'custom', path: ['rows', index, 0], message: 'Use unique row labels.' });
    }
    used.add(name);
    if (kind === 'bar' && (values.length !== 1 || values[0] === null)) {
      context.addIssue({ code: 'custom', path: ['rows', index], message: 'Give a label and one number.' });
    }
    if (kind === 'heatmap' && values.length !== columns.length) {
      context.addIssue({ code: 'custom', path: ['rows', index], message: 'Give one value per column. Use null for missing readings.' });
    }
  }
  if (kind === 'heatmap' && !rows.some(row => row.slice(1).some(value => value !== null))) {
    context.addIssue({ code: 'custom', path: ['rows'], message: 'Give at least one numeric reading.' });
  }
}

const chart = z.strictObject(fields).superRefine(validateChart);
export const chartBlock = z.strictObject({ type: z.literal('chart'), ...fields }).superRefine(validateChart);

export function parseChart(code) {
  if (code.length > 16_000) throw new Error('Chart exceeds the 16,000 character limit.');
  let data;
  try { data = JSON.parse(code); }
  catch { throw new Error('Use valid JSON in the stem-chart fence.'); }
  const result = chart.safeParse(data);
  if (result.success) return result.data;
  const issue = result.error.issues[0];
  throw new Error([issue.path.join('.'), issue.message].filter(Boolean).join(' · '));
}

export function barLayout(rows) {
  const values = rows.map(([, value]) => value);
  const low = Math.min(0, ...values), high = Math.max(0, ...values);
  const range = high - low || 1;
  const position = value => (value - low) / range * 100;
  const zero = position(0);
  return { zero, bars: values.map(value => {
    const end = position(value);
    return { start: Math.min(zero, end), width: Math.abs(end - zero) };
  }) };
}

export function heatmapScale(rows) {
  const values = rows.flatMap(row => row.slice(1)).filter(value => value !== null);
  const low = Math.min(...values), high = Math.max(...values);
  const shade = value => value === null ? 0 : low === high ? .5 : (value - low) / (high - low);
  return { shade, low, high };
}
