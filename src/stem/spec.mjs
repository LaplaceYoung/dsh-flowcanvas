import { z } from 'zod';

const finite = z.number().finite().min(-1e12).max(1e12);
const positive = z.number().finite().min(1e-12).max(1e12);
const label = z.string().trim().min(1).max(72);
const coordinate = z.number().int().min(0).max(24);
const point = z.tuple([coordinate, coordinate]);
const symbolNames = ['resistor', 'capacitor', 'inductor', 'diode', 'voltage', 'current', 'switch', 'nmos', 'pmos', 'ground'];
const placement = z.object({
  type: z.enum(symbolNames), from: point, to: point.optional(),
  label: label.optional(), value: label.optional(),
}).superRefine(({ type, from, to }, ctx) => {
  if (type === 'ground') {
    if (to) ctx.addIssue({ code: 'custom', message: 'A ground symbol uses only from' });
    return;
  }
  if (!to || (from[0] === to[0]) === (from[1] === to[1])) {
    ctx.addIssue({ code: 'custom', message: 'A component needs distinct horizontal or vertical pins' });
  }
});
const wire = z.array(point).min(2).max(32).refine(points => points.slice(1).every(([x, y], i) => {
  const [previousX, previousY] = points[i];
  return (x === previousX) !== (y === previousY);
}), 'Each wire segment must be horizontal or vertical');
const circuitFields = {
  title: label.optional(),
  parts: z.array(placement).min(1).max(40),
  wires: z.array(wire).max(70).default([]),
  junctions: z.array(point).max(50).default([]),
  nodes: z.array(z.object({ at: point, name: label })).max(24).default([]),
};
const circuitSpec = z.object(circuitFields);

const trace = z.object({
  name: label,
  points: z.array(z.tuple([finite, finite])).min(2).max(2000)
    .refine(points => points.slice(1).every(([x], i) => x >= points[i][0]), 'Time or x values must be in ascending order'),
});
const scopeSpec = z.object({
  title: label.optional(),
  x: label,
  y: label,
  scale: z.enum(['linear', 'log']).default('linear'),
  traces: z.array(trace).min(1).max(6),
}).refine(spec => spec.scale === 'linear' || spec.traces.every(t => t.points.every(([x]) => x > 0)), 'Log axes require positive x values');
const rcSpec = z.object({
  type: z.literal('rc'),
  title: label.optional(),
  resistanceOhm: positive,
  capacitanceFarad: positive,
  inputVolt: finite,
}).refine(spec => {
  const tau = spec.resistanceOhm * spec.capacitanceFarad;
  return tau >= 1e-12 && tau <= 1e12;
}, 'The RC time constant must be between 1 ps and 10¹² s');
const bodeSpec = z.object({
  type: z.literal('rc-lowpass'),
  title: label.optional(),
  resistanceOhm: positive,
  capacitanceFarad: positive,
});
const powerSpec = z.object({
  type: z.enum(['buck', 'boost']),
  title: label.optional(),
  inputVolt: z.number().gt(0).max(1e5),
  switchingHz: z.number().min(1).max(1e9),
  duty: z.number().min(0.05).max(0.9),
  inductanceHenry: z.number().min(1e-9).max(100),
  loadOhm: z.number().min(1e-3).max(1e6),
});

const timingText = label.regex(/^[^<>&"'\x00-\x1f]+$/u, 'Use plain text labels');
const timingEdge = label.regex(/^[A-Za-z0-9][<>|~+-]+[A-Za-z0-9](?: [^<>&"'\x00-\x1f]+)?$/u, 'Use a WaveDrom edge and a plain text label');
const lane = z.object({
  name: timingText.optional(),
  wave: z.string().min(1).max(96).regex(/^[01pPnNhHlLxXzZuUdD=2-9.|]+$/),
  data: z.union([timingText, z.array(timingText).max(96)]).optional(),
  node: z.string().max(96).regex(/^[A-Za-z0-9. ]*$/).optional(),
  period: z.number().min(0.5).max(4).multipleOf(0.5).optional(),
  phase: z.number().min(-4).max(4).multipleOf(0.5).optional(),
});
const timingSpec = z.object({
  title: label.optional(),
  signal: z.array(z.union([lane, z.tuple([timingText]).rest(lane).refine(group => group.length >= 2 && group.length <= 13)])).min(1).max(24),
  edge: z.array(timingEdge).max(24).optional(),
  head: z.object({ text: timingText.optional(), tick: z.number().int().min(-100).max(100).optional() }).optional(),
  foot: z.object({ text: timingText.optional(), tick: z.number().int().min(-100).max(100).optional() }).optional(),
  config: z.object({ hscale: z.number().int().min(1).max(3) }).optional(),
}).refine(spec => spec.signal.reduce((total, row) => total + (Array.isArray(row) ? row.length - 1 : 1), 0) <= 24, 'Use up to 24 signals');

const schemas = { circuit: circuitSpec, wavedrom: timingSpec, wavejson: timingSpec, scope: z.union([rcSpec, scopeSpec]), bode: bodeSpec, power: powerSpec };
export const fenceNames = ['stem-math', ...Object.keys(schemas)];

export function parseFigure(kind, text) {
  if (text.length > 120_000) throw new Error('Keep each figure below 120,000 characters');
  if (kind === 'stem-math') return { tex: text.trim() };
  let value;
  try { value = JSON.parse(text); }
  catch { throw new Error('Use valid JSON inside this fence'); }
  const result = schemas[kind].safeParse(value);
  if (result.success) return result.data;
  const issue = result.error.issues[0];
  const primary = issue.code === 'invalid_union' ? issue.errors.flat().at(-1) ?? issue : issue;
  throw new Error([primary.path.join('.'), primary.message].filter(Boolean).join(' — '));
}
