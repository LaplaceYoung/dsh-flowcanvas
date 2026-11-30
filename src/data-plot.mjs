import { z } from 'zod';

export const dataPlotFence = 'stem-plot';
const name = z.string().trim().min(1).max(100);
const number = z.number().min(-1e100).max(1e100);
const axis = z.strictObject({ label: name, unit: z.string().trim().min(1).max(24).optional() });
const uncertainty = z.number().min(0).max(1e100);
const sample = z.tuple([number, number, uncertainty.optional()]);
const sharedValue = z.union([number, z.tuple([number, uncertainty]), z.null()]);
const mode = z.enum(['line', 'scatter']).default('line');
const series = z.strictObject({
  name, mode,
  samples: z.array(sample).min(1).max(160).optional(),
  values: z.array(sharedValue).min(1).max(160).optional(),
});
const unique = items => new Set(items.map(item => item.name)).size === items.length;
const panel = z.strictObject({
  name,
  y: axis,
  series: z.array(series).min(1).max(3).refine(unique, 'Use unique series names.'),
});
const fields = {
  title: name,
  x: axis.extend({
    scale: z.enum(['linear', 'log']).optional(),
    at: z.array(number).min(1).max(160).optional(),
  }),
  panels: z.array(panel).min(1).max(3).refine(unique, 'Use unique panel names.'),
};
function validatePlot({ x, panels }, context) {
  const { at } = x;
  function validateAxis(points, path, indexedSamples = false) {
    for (const [index, value] of points.entries()) {
      const errorPath = indexedSamples ? [...path, index, 0] : [...path, index];
      if (index > 0 && value <= points[index - 1]) {
        context.addIssue({ code: 'custom', path: errorPath, message: 'Use strictly increasing x values.' });
        return;
      }
      if (x.scale === 'log' && value < 1e-100) {
        context.addIssue({ code: 'custom', path: errorPath, message: 'Use positive x values of at least 1e-100 on a log axis.' });
        return;
      }
    }
  }

  if (at) validateAxis(at, ['x', 'at']);
  let count = 0;
  for (const [panelIndex, panel] of panels.entries()) {
    for (const [seriesIndex, { values, samples }] of panel.series.entries()) {
      const path = ['panels', panelIndex, 'series', seriesIndex];
      if (samples && !at && !values) {
        validateAxis(samples.map(([position]) => position), [...path, 'samples'], true);
        count += samples.length;
      } else if (at && !samples && values?.length === at.length && values.some(value => value !== null)) {
        count += values.filter(value => value !== null).length;
      } else {
        context.addIssue({ code: 'custom', path,
          message: at ? 'Use values with one entry per x.at coordinate and at least one reading. Omit samples.'
            : 'Give samples, or supply a shared x.at axis and use values.' });
      }
    }
  }
  if (count > 720) context.addIssue({
    code: 'custom', path: ['panels'], message: 'Use at most 720 samples per figure.',
  });
}

function normalizePlot({ x: { at, ...x }, panels, ...figure }) {
  return { ...figure, x, panels: panels.map(panel => ({
    ...panel,
    series: panel.series.map(({ values, samples, ...trace }) => ({
      ...trace,
      samples: samples ?? values.flatMap((value, index) => {
        if (value === null) return [];
        return [Array.isArray(value) ? [at[index], ...value] : [at[index], value]];
      }),
    })),
  })) };
}

export const dataPlotBlock = z.strictObject({ type: z.literal('plot'), ...fields })
  .superRefine(validatePlot).transform(normalizePlot);
export const dataPlot = z.strictObject(fields).superRefine(validatePlot).transform(normalizePlot);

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

export function nearestSample(positions, x, logarithmic = false) {
  const upper = positions.findIndex(position => position >= x);
  if (upper === -1) return positions.length - 1;
  if (upper === 0) return upper;
  const midpoint = logarithmic
    ? (Math.log10(positions[upper - 1]) + Math.log10(positions[upper])) / 2
    : (positions[upper - 1] + positions[upper]) / 2;
  return (logarithmic ? Math.log10(x) : x) > midpoint ? upper : upper - 1;
}

export function logTicks(min, max) {
  const stride = Math.max(1, Math.ceil((max - min) / 4));
  const ticks = [];
  for (let power = Math.ceil(min / stride) * stride; power <= max; power += stride) ticks.push(power);
  return ticks.length >= 2 ? ticks : [min, (min + max) / 2, max];
}

export const linearTicks = [0, .25, .5, .75, 1];
export const tickLabel = value => value !== 0 && (Math.abs(value) < .001 || Math.abs(value) >= 1e5)
  ? value.toExponential(2) : String(Number(value.toPrecision(4)));

export function scaleDomain(min, max) {
  if (min !== max) return [min, max];
  const margin = Math.abs(min) / 10 || 1;
  return [min - margin, max + margin];
}

export function panelAxes(panels) {
  const axes = panels.map(panel => {
    const samples = panel.series.flatMap(series => series.samples);
    const [minY, maxY] = scaleDomain(
      Math.min(...samples.map(([, y, error = 0]) => y - error)),
      Math.max(...samples.map(([, y, error = 0]) => y + error)),
    );
    const labels = linearTicks.map(tick => tickLabel(minY + (maxY - minY) * tick));
    return { minY, maxY, labels };
  });
  const left = 14 + 8 * Math.max(...axes.flatMap(axis => axis.labels.map(label => label.length)));
  return { axes, left };
}

export function tickLayout(labels, width) {
  const visible = new Map();
  let end = 0;
  for (const { text, x } of labels) {
    const half = text.length * 3.8;
    const center = Math.min(width - half - 2, Math.max(half + 2, x));
    if (center - half < end) continue;
    visible.set(x, center);
    end = center + half + 6;
  }
  return visible;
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
    text: JSON.stringify(plotSnapshot(spec, position, panels), null, 2),
    summary: { label, title: spec.title, body: spec.x.label + ' ' + position + (spec.x.unit ? ' ' + spec.x.unit : '') },
  };
}

export function plotSnapshot(spec, position, panels = readingsAt(spec.panels, position)) {
  return { figure: spec.title, x: { ...spec.x, value: position }, panels };
}
