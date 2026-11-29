import { z } from 'zod';

export const surfaceFence = 'a2ui';
const catalogId = 'https://a2ui.org/specification/v1_0/catalogs/basic/catalog.json';
const key = z.string().regex(/^[A-Za-z][A-Za-z0-9_-]{0,47}$/);
const path = z.string().regex(/^\/[A-Za-z][A-Za-z0-9_-]{0,47}$/);
const text = z.string().max(600);
const primitive = z.union([text, z.number(), z.boolean(), z.null()]);
const binding = z.strictObject({ '@path': path });
const dynamic = z.union([primitive, binding]);
const dynamicText = z.union([text, binding]);
const model = z.record(key, primitive);
const list = z.array(key).min(1).max(8);
const event = z.strictObject({
  name: key, userMessage: dynamicText.optional(), context: z.record(key, dynamic).optional(),
});
const component = z.discriminatedUnion('component', [
  z.strictObject({ id: key, component: z.literal('Text'), text: dynamicText, variant: z.enum(['caption', 'body']).optional() }),
  z.strictObject({ id: key, component: z.enum(['Row', 'Column']), children: list }),
  z.strictObject({ id: key, component: z.literal('Card'), child: key }),
  z.strictObject({ id: key, component: z.literal('Slider'), label: text.min(1),
    min: z.number().default(0), max: z.number(), steps: z.number().int().min(1).max(1000).optional(), value: binding }),
  z.strictObject({ id: key, component: z.literal('Button'), child: key,
    variant: z.enum(['default', 'primary', 'borderless']).optional(), action: z.strictObject({ event }) }),
]);
const components = z.array(component).max(40).refine(list => new Set(list.map(item => item.id)).size === list.length);
const version = z.literal('1.0');
const surfaceId = key;
const envelope = z.union([
  z.strictObject({ version, createSurface: z.strictObject({ surfaceId, catalogId: z.literal(catalogId).optional(),
    sendDataModel: z.literal(false).optional(), components: components.optional(), dataModel: model.optional() }) }),
  z.strictObject({ version, updateComponents: z.strictObject({ surfaceId, components }) }),
  z.strictObject({ version, updateDataModel: z.strictObject({ surfaceId,
    path: z.union([path, z.literal('/')]).default('/'), value: z.union([model, primitive]) }) }),
  z.strictObject({ version, deleteSurface: z.strictObject({ surfaceId }) }),
]);

export function resolveValue(value, model) {
  return value && typeof value === 'object' ? model.get(value['@path'].slice(1)) : value;
}

function validateTree(surface) {
  const seen = new Set();
  const writable = new Set();
  function visit(id, depth) {
    const node = surface.nodes.get(id);
    if (!node || seen.has(id) || depth > 8) throw new Error('Invalid component tree');
    seen.add(id);
    if (node.component === 'Button' && surface.nodes.get(node.child)?.component !== 'Text') throw new Error('Button needs a text label');
    if (node.component === 'Slider') {
      const field = node.value['@path'];
      const current = resolveValue(node.value, surface.model);
      if (writable.has(field) || typeof current !== 'number' || node.min >= node.max || !Number.isFinite(node.max - node.min)
        || current < node.min || current > node.max) throw new Error('Invalid slider binding');
      writable.add(field);
    }
    for (const child of node.children ?? (node.child ? [node.child] : [])) visit(child, depth + 1);
  }
  visit('root', 1);
}

export function parseSurfaces(code) {
  if (code.length > 24_000) throw new Error('Surface record is too large');
  const lines = code.split('\n');
  if (lines.length > 60) throw new Error('Too many messages');
  const surfaces = new Map();
  for (const [index, line] of lines.entries()) {
    if (!line.trim()) continue;
    try {
      const message = envelope.parse(JSON.parse(line));
      if (message.createSurface) {
        const { surfaceId, components = [], dataModel = {} } = message.createSurface;
        if (surfaces.has(surfaceId) || surfaces.size >= 3) throw new Error();
        surfaces.set(surfaceId, { id: surfaceId, nodes: new Map(components.map(node => [node.id, node])), model: new Map(Object.entries(dataModel)) });
        continue;
      }
      const change = message.updateComponents ?? message.updateDataModel ?? message.deleteSurface;
      const surface = surfaces.get(change.surfaceId);
      if (!surface) throw new Error();
      if (message.updateComponents) {
        for (const node of change.components) surface.nodes.set(node.id, node);
        if (surface.nodes.size > 40) throw new Error();
      } else if (message.updateDataModel) {
        if (change.path === '/') {
          surface.model = new Map(Object.entries(model.parse(change.value)));
        } else {
          const field = change.path.slice(1);
          if (change.value === null) surface.model.delete(field);
          else surface.model.set(field, primitive.parse(change.value));
        }
      } else {
        surfaces.delete(change.surfaceId);
      }
    } catch {
      throw new Error('Line ' + (index + 1));
    }
  }
  for (const surface of surfaces.values()) validateTree(surface);
  return [...surfaces.values()];
}

export function surfaceQuote(surface, button, data, label) {
  const event = button.action.event;
  const context = Object.fromEntries(Object.entries(event.context ?? {}).map(([key, value]) => [key, resolveValue(value, data)]));
  if (Object.values(context).includes(undefined)) return null;
  const userMessage = resolveValue(event.userMessage, data);
  const action = { name: event.name, surfaceId: surface.id, sourceComponentId: button.id, context };
  if (typeof userMessage === 'string') action.userMessage = userMessage;
  return {
    text: JSON.stringify({ version: '1.0', action }, null, 2),
    summary: { label, title: action.userMessage || label, detail: action.name, body: JSON.stringify(context) },
  };
}
