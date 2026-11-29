import { z } from 'zod';

const id = z.string().regex(/^[a-z][a-z0-9-]{0,31}$/);
const label = z.string().trim().min(1).max(100);
const inputNumber = z.number().min(-1e12).max(1e12);
const operand = z.union([inputNumber, id]);
const controlCommon = { id, label };
const operations = {
  add: (a, b) => a + b,
  subtract: (a, b) => a - b,
  multiply: (a, b) => a * b,
  divide: (a, b) => a / b,
  power: (a, b) => a ** b,
  minimum: Math.min,
  maximum: Math.max,
  sqrt: Math.sqrt,
  exp: Math.exp,
  log10: Math.log10,
  sin: Math.sin,
  cos: Math.cos,
  abs: Math.abs,
};
const binary = z.enum(['add', 'subtract', 'multiply', 'divide', 'power', 'minimum', 'maximum']);
const unary = z.enum(['sqrt', 'exp', 'log10', 'sin', 'cos', 'abs']);
const formula = z.union([
  z.object({ op: binary, args: z.tuple([operand, operand]) }),
  z.object({ op: unary, args: z.tuple([operand]) }),
]);
const lab = z.object({
  title: label,
  controls: z.array(z.discriminatedUnion('type', [
    z.object({
      ...controlCommon, type: z.literal('range'), min: inputNumber, max: inputNumber,
      step: z.number().positive().max(2e12), initial: inputNumber, unit: z.string().max(24).optional(),
    }),
    z.object({
      ...controlCommon, type: z.literal('choice'), initial: inputNumber,
      options: z.array(z.object({ label, value: inputNumber })).min(2).max(12),
    }),
    z.object({ ...controlCommon, type: z.literal('toggle'), initial: z.boolean() }),
  ])).min(1).max(8),
  results: z.array(z.object({
    id, label, formula, unit: z.string().max(24).optional(), hidden: z.boolean().default(false),
  })).min(1).max(16),
  plot: z.object({ input: id, result: id, xLabel: label, yLabel: label }).optional(),
});

export const labShape = lab.shape;

export function parseLab(source) {
  if (source.length > 16_000) throw new Error('A lab is limited to 16,000 characters');
  const result = lab.safeParse(JSON.parse(source));
  if (!result.success) {
    const [issue] = result.error.issues;
    throw new Error([issue.path.join('.'), issue.message].filter(Boolean).join(' · '));
  }
  return validateLab(result.data);
}

export function validateLab(spec) {
  const seen = new Set();
  function addId(key) {
    if (seen.has(key)) throw new Error(`Duplicate lab key: ${key}`);
    seen.add(key);
  }
  for (const control of spec.controls) {
    addId(control.id);
    if (control.type === 'range') {
      const size = (control.max - control.min) / control.step;
      const start = (control.initial - control.min) / control.step;
      if (control.max <= control.min || size < 1 || size > 10_000
        || control.initial < control.min || control.initial > control.max
        || Math.abs(size - Math.round(size)) > 1e-7 || Math.abs(start - Math.round(start)) > 1e-7) {
        throw new Error(`Invalid range for ${control.id}: align the bounds and initial value to the step`);
      }
    }
    if (control.type === 'choice') {
      const values = new Set(control.options.map(option => option.value));
      if (values.size !== control.options.length || !values.has(control.initial)) {
        throw new Error(`Choice ${control.id} needs distinct option values and a matching initial value`);
      }
    }
  }
  for (const result of spec.results) {
    for (const operand of result.formula.args) {
      if (typeof operand === 'string' && !seen.has(operand)) {
        throw new Error(`Unknown or later lab key ${operand} in ${result.id}`);
      }
    }
    addId(result.id);
  }
  if (!spec.results.some(result => !result.hidden)) throw new Error('Show at least one lab result');
  if (spec.plot) {
    const input = spec.controls.find(control => control.id === spec.plot.input);
    if (input?.type !== 'range' || !spec.results.some(result => result.id === spec.plot.result)) {
      throw new Error('A lab plot needs an existing range input and calculated result');
    }
  }
  return spec;
}

export function labValues(spec, values = {}) {
  const resolved = new Map();
  for (const control of spec.controls) {
    const input = Object.hasOwn(values, control.id) ? values[control.id] : control.initial;
    resolved.set(control.id, Number(input));
  }
  for (const { id, formula } of spec.results) {
    const args = formula.args.map(arg => typeof arg === 'string' ? resolved.get(arg) : arg);
    const value = args.every(Number.isFinite) ? operations[formula.op](...args) : undefined;
    resolved.set(id, Number.isFinite(value) && Math.abs(value) < 1e100 ? value : undefined);
  }
  return resolved;
}

export function labSweep(spec, values, results = labValues(spec, values)) {
  const plot = spec.plot;
  const control = spec.controls.find(control => control.id === plot.input);
  const current = results.get(plot.input);
  const xs = new Set([control.min, control.max, current]);
  for (let index = 1; index < 40; index++) xs.add(control.min + (control.max - control.min) * index / 40);
  return [...xs].sort((a, b) => a - b)
    .map(x => [x, labValues(spec, { ...values, [plot.input]: x }).get(plot.result)]);
}
