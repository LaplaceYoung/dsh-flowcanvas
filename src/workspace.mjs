import { z } from 'zod';

const address = z.string().regex(/^\d{1,16}\/[a-z][a-z0-9-]{0,47}$/);
const values = z.record(z.string().regex(/^(?:[a-z][a-z0-9-]{0,35}|@preview-width)$/), z.union([z.boolean(), z.number().finite()]));
const position = { x: z.number().finite(), y: z.number().finite() };
const stateSchema = z.object({
  active: z.record(address, address),
  values: z.record(z.string(), values),
  panes: z.array(z.object({ id: z.string(), object: address, version: address.optional(), ...position })),
  camera: z.object({ ...position, zoom: z.number().min(.4).max(1.5) }),
  nextId: z.number().int().nonnegative(),
});

export const home = { x: 0, y: 0, zoom: 1 };

function storageKey(sessionId) {
  return 'dsh-stem-canvas/v1/' + sessionId;
}

export function readWorkspace(storage, sessionId) {
  try { return stateSchema.parse(JSON.parse(storage().getItem(storageKey(sessionId)))); }
  catch { return { active: {}, values: {}, panes: [], camera: home, nextId: 0 }; }
}

export function saveWorkspace(storage, sessionId, state) {
  try { storage().setItem(storageKey(sessionId), JSON.stringify(state)); return true; }
  catch { return false; }
}

export function openPane(state, object, version, snapshot = state.values[object]) {
  const existing = !version && state.panes.find(pane => pane.id === object);
  if (existing) {
    return { ...state, camera: { ...state.camera,
      x: 12 - existing.x * state.camera.zoom, y: 12 - existing.y * state.camera.zoom,
    } };
  }
  const id = version ? 'copy-' + state.nextId : object;
  const previous = state.panes.at(-1);
  const x = previous ? previous.x + 436 : 12;
  const y = previous?.y ?? 12;
  const values = version ? { ...state.values, [id]: { ...snapshot } } : state.values;
  return {
    ...state, values, nextId: version ? state.nextId + 1 : state.nextId,
    panes: [...state.panes, { id, object, version, x, y }],
    camera: previous ? { ...state.camera, x: 12 - x * state.camera.zoom, y: 12 - y * state.camera.zoom } : home,
  };
}

export function closePane(state, id) {
  const pane = state.panes.find(panel => panel.id === id);
  if (!pane) return state;
  const values = { ...state.values };
  if (pane.version) delete values[id];
  return { ...state, values, panes: state.panes.filter(panel => panel.id !== id) };
}

export function setObjectValue(state, id, name, value) {
  if (state.values[id]?.[name] === value) return state;
  return { ...state, values: { ...state.values, [id]: { ...state.values[id], [name]: value } } };
}
