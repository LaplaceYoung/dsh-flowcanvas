import { z } from 'zod';

export const dataPlotFence = 'stem-plot';
const name = z.string().trim().min(1).max(100);
const number = z.number().min(-1e100).max(1e100);
const axis = z.strictObject({ label: name, unit: z.string().trim().min(1).max(24).optional() });
const sample = z.tuple([number, number, z.number().min(0).max(1e100).optional()]);
const series = z.strictObject({
  name,
  mode: z.enum(['line', 'scatter']).default('line'),
  samples: z.array(sample).min(1).max(160),
}).superRefine(({ samples }, context) => {
  const index = samples.findIndex(([x], index) => index > 0 && x <= samples[index - 1][0]);
  if (index >= 0) {
    context.addIssue({ code: 'custom', path: ['samples', index, 0], message: 'Use strictly increasing x values.' });
  }
});
const unique = items => new Set(items.map(item => item.name)).size === items.length;
const panel = z.strictObject({
  name,
  y: axis,
  series: z.array(series).min(1).max(3).refine(unique, 'Use unique series names.'),
});
const fields = {
  title: name,
  x: axis,
  panels: z.array(panel).min(1).max(3).refine(unique, 'Use unique panel names.'),
};
const withinLimit = ({ panels }) => panels.reduce(
  (total, panel) => total + panel.series.reduce((size, series) => size + series.samples.length, 0), 0,
) <= 720;
export const dataPlotBlock = z.strictObject({ type: z.literal('plot'), ...fields })
  .refine(withinLimit, { path: ['panels'], message: 'Use at most 720 samples per figure.' });
const dataPlot = z.strictObject(fields)
  .refine(withinLimit, { path: ['panels'], message: 'Use at most 720 samples per figure.' });

export function parseDataPlot(code) {
  if (code.length > 48_000) throw new Error('Plot exceeds the 48,000 character limit.');
  let input;
  try { input = JSON.parse(code); }
  catch { throw new Error('Use valid JSON in the stem-plot fence.'); }
  const result = dataPlot.safeParse(input);
  if (result.success) return result.data;
  const issue = result.error.issues[0];
  throw new Error([issue.path.join('.'), issue.message].filter(Boolean).join(' · '));
}

export function samplePositions(panels) {
  return [...new Set(panels.flatMap(panel => panel.series.flatMap(series =>
    series.samples.map(([x]) => x))))].sort((a, b) => a - b);
}

export function nearestSample(positions, x) {
  const upper = positions.findIndex(position => position >= x);
  if (upper === -1) return positions.length - 1;
  if (upper === 0 || positions[upper] - x < x - positions[upper - 1]) return upper;
  return upper - 1;
}

export function readingsAt(panels, position) {
  return panels.map(({ name, y, series }) => ({
    name, y,
    series: series.map(({ name, samples }) => {
      const sample = samples.find(([x]) => x === position);
      return sample
        ? { name, value: sample[1], ...(sample.length === 3 ? { uncertainty: sample[2] } : {}) }
        : { name, value: null };
    }),
  }));
}

export function plotQuote(spec, position, panels, label) {
  return {
    text: JSON.stringify({ figure: spec.title, x: { ...spec.x, value: position }, panels }, null, 2),
    summary: { label, title: spec.title, body: spec.x.label + ' ' + position + (spec.x.unit ? ' ' + spec.x.unit : '') },
  };
}
