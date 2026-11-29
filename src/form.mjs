import { z } from 'zod';

const label = z.string().trim().min(1).max(100);
const key = z.string().regex(/^[a-z][a-z0-9-]{0,39}$/);
const common = { id: key, label };
const field = z.discriminatedUnion('type', [
  z.object({ type: z.literal('text'), ...common, initial: z.string().max(240).default(''), required: z.boolean().default(false) }).strict(),
  z.object({ type: z.literal('number'), ...common, unit: label.optional(),
    min: z.number().finite(), max: z.number().finite(), initial: z.number().finite() }).strict(),
  z.object({ type: z.literal('choice'), ...common, initial: key,
    options: z.array(z.object({ label, value: key }).strict()).min(2).max(12) }).strict(),
  z.object({ type: z.literal('toggle'), ...common, initial: z.boolean().default(false) }).strict(),
]);

const form = z.object({
  id: key,
  title: label,
  fields: z.array(field).min(1).max(8),
  actions: z.array(z.object({ id: key, label, fields: z.array(key).min(1).max(8) }).strict()).min(1).max(3),
}).strict();

export const formShape = form.shape;

export function validateForm(spec) {
  const ids = new Set();
  for (const field of spec.fields) {
    if (ids.has(field.id)) throw new Error('Duplicate form field: ' + field.id);
    ids.add(field.id);
    if (field.type === 'number' && (field.min >= field.max || field.initial < field.min || field.initial > field.max)) {
      throw new Error('Check numeric bounds and initial value for ' + field.id);
    }
    if (field.type === 'choice') {
      const options = new Set(field.options.map(option => option.value));
      if (options.size !== field.options.length || !options.has(field.initial)) {
        throw new Error('Check choice values and initial value for ' + field.id);
      }
    }
  }
  const actions = new Set();
  for (const action of spec.actions) {
    if (actions.has(action.id)) throw new Error('Duplicate form action: ' + action.id);
    actions.add(action.id);
    if (new Set(action.fields).size !== action.fields.length || action.fields.some(id => !ids.has(id))) {
      throw new Error('An action must reference distinct form fields: ' + action.id);
    }
  }
  return spec;
}

export function parseForm(code) {
  if (code.length > 12_000) throw new Error('A form is limited to 12,000 characters');
  const result = form.safeParse(JSON.parse(code));
  if (!result.success) {
    const [issue] = result.error.issues;
    throw new Error([issue.path.join('.'), issue.message].filter(Boolean).join(' · '));
  }
  return validateForm(result.data);
}

export function formQuote(spec, action, overrides, label) {
  const fields = action.fields.map(id => {
    const field = spec.fields.find(field => field.id === id);
    const current = Object.hasOwn(overrides, id) ? overrides[id] : field.initial;
    const value = field.type === 'number' ? (current === '' ? null : Number(current)) : current;
    const option = field.type === 'choice' ? field.options.find(option => option.value === value) : undefined;
    if ((field.type === 'number' && (!Number.isFinite(value) || value < field.min || value > field.max))
      || (field.type === 'text' && field.required && !value.trim())
      || (field.type === 'choice' && !option)) return null;
    return { id, label: field.label, value, ...(option && { option: option.label }), ...(field.unit && { unit: field.unit }) };
  });
  if (fields.includes(null)) return null;
  const body = fields.map(field => [field.label + ':', field.option ?? field.value, field.unit]
    .filter(value => value !== undefined).join(' ')).join('\n');
  return {
    text: JSON.stringify({ form: spec.id, title: spec.title, action: action.id, label: action.label, fields }, null, 2),
    summary: { label, title: spec.title, detail: action.label, body },
  };
}
