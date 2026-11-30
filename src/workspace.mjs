import { z } from 'zod';
import { canvasComment, canvasMaterial, maxComments } from './board.mjs';

const address = z.string().regex(/^\d{1,16}\/[a-z][a-z0-9-]{0,47}$/);
const values = z.record(z.string().regex(/^(?:[a-z][a-z0-9-]{0,35}|@preview-width)$/), z.union([z.boolean(), z.number().finite()]));
const position = { x: z.number().finite(), y: z.number().finite() };
export const workspaceMinZoom = .005;
export const workspaceMaxZoom = 1.5;
const groupTitle = z.string().trim().min(1).max(60);
const stateSchema = z.object({
  active: z.record(address, address),
  values: z.record(z.string(), values),
  panes: z.array(z.union([
    z.object({ id: z.string(), material: canvasMaterial, wide: z.boolean().optional(), ...position }),
    z.object({ id: z.string(), object: address, version: address.optional(), wide: z.boolean().optional(), ...position }),
  ])),
  camera: z.object({ ...position, zoom: z.number().min(workspaceMinZoom).max(workspaceMaxZoom) }),
  nextId: z.number().int().nonnegative(),
  groups: z.array(z.object({ id: z.number().int().nonnegative(), title: groupTitle, members: z.array(z.string()).min(2) })).default([]),
  nextGroupId: z.number().int().nonnegative().default(0),
  links: z.array(z.object({
    id: z.number().int().nonnegative(),
    title: groupTitle,
    from: z.string(),
    to: z.string(),
  })).default([]),
  nextLinkId: z.number().int().nonnegative().default(0),
  comments: z.array(canvasComment).max(maxComments).default([]),
  nextCommentId: z.number().int().nonnegative().default(0),
});

export const home = { x: 0, y: 0, zoom: 1 };

export function zoomCamera(camera, zoom, x, y) {
  const next = Math.min(workspaceMaxZoom, Math.max(workspaceMinZoom, zoom));
  const scale = next / camera.zoom;
  return { zoom: next, x: x + (camera.x - x) * scale, y: y + (camera.y - y) * scale };
}

export function fitCamera(panes, sizes, viewport) {
  const measured = panes.filter(pane => sizes.has(pane.id));
  if (!measured.length) return undefined;
  const left = Math.min(...measured.map(pane => pane.x));
  const top = Math.min(...measured.map(pane => pane.y));
  const width = Math.max(...measured.map(pane => pane.x + sizes.get(pane.id).width)) - left;
  const height = Math.max(...measured.map(pane => pane.y + sizes.get(pane.id).height)) - top;
  const zoom = Math.min(1, Math.max(workspaceMinZoom,
    Math.min((viewport.clientWidth - 24) / width, (viewport.clientHeight - 24) / height)));
  return {
    zoom,
    x: (viewport.clientWidth - width * zoom) / 2 - left * zoom,
    y: (viewport.clientHeight - height * zoom) / 2 - top * zoom,
  };
}

export function findPanes(panes, query) {
  const normalize = value => value.normalize('NFKC').toLowerCase();
  const terms = normalize(query).trim().split(/\s+/).filter(Boolean);
  return panes.filter(({ label, kindLabel }) => {
    const name = normalize(label + ' ' + kindLabel);
    return terms.every(term => name.includes(term));
  });
}

function storageKey(sessionId) {
  return 'dsh-stem-canvas/v1/' + sessionId;
}

export function readWorkspace(storage, sessionId) {
  try { return stateSchema.parse(JSON.parse(storage().getItem(storageKey(sessionId)))); }
  catch { return { active: {}, values: {}, panes: [], camera: home, nextId: 0, groups: [], nextGroupId: 0, links: [], nextLinkId: 0,
    comments: [], nextCommentId: 0 }; }
}

export function saveWorkspace(storage, sessionId, state) {
  try { storage().setItem(storageKey(sessionId), JSON.stringify(state)); return true; }
  catch { return false; }
}

export function openPane(state, object, version, snapshot = state.values[object]) {
  const existing = !version && state.panes.find(pane => pane.id === object);
  if (existing) {
    return { ...state, camera: revealPane(existing) };
  }
  const id = version ? 'copy-' + state.nextId : object;
  const previous = state.panes.at(-1);
  const pane = { id, object, version, ...nextPosition(previous) };
  const values = version ? { ...state.values, [id]: { ...snapshot } } : state.values;
  return {
    ...state, values, nextId: version ? state.nextId + 1 : state.nextId,
    panes: [...state.panes, pane],
    camera: revealPane(pane),
  };
}

function nextPosition(previous) {
  if (!previous) return { x: 12, y: 12 };
  return { x: previous.x + (previous.wide ? 736 : 436), y: previous.y };
}

export function revealPane({ x, y }) {
  return { zoom: 1, x: 12 - x, y: 12 - y };
}

export function openMaterial(state, material) {
  const pane = { id: 'material-' + state.nextId, material, ...nextPosition(state.panes.at(-1)) };
  return { ...state,
    panes: [...state.panes, pane],
    nextId: state.nextId + 1,
    camera: revealPane(pane),
  };
}

export function closePane(state, id) {
  const pane = state.panes.find(panel => panel.id === id);
  if (!pane) return state;
  const values = { ...state.values };
  if (pane.version) delete values[id];
  const groups = state.groups.map(group => ({ ...group, members: group.members.filter(member => member !== id) }))
    .filter(group => group.members.length >= 2);
  const links = state.links.filter(link => link.from !== id && link.to !== id);
  return { ...state, values, groups, links, panes: state.panes.filter(panel => panel.id !== id) };
}

export function setObjectValue(state, id, name, value) {
  if (state.values[id]?.[name] === value) return state;
  return { ...state, values: { ...state.values, [id]: { ...state.values[id], [name]: value } } };
}

export function movePanes(state, ids, dx, dy) {
  if (!dx && !dy) return state;
  return { ...state, panes: state.panes.map(pane => ids.has(pane.id)
    ? { ...pane, x: pane.x + dx, y: pane.y + dy }
    : pane) };
}

export function arrangePanes(state, ids, arrangement, sizes) {
  const selected = state.panes.filter(pane => ids.has(pane.id));
  if (selected.length < 2) return state;
  const x = Math.min(...selected.map(pane => pane.x));
  const y = Math.min(...selected.map(pane => pane.y));
  const positions = new Map();
  if (arrangement === 'align-left' || arrangement === 'align-top') {
    for (const pane of selected) positions.set(pane.id, arrangement === 'align-left' ? { x } : { y });
  } else {
    const row = arrangement === 'row';
    const axis = row ? 'x' : 'y';
    let offset = row ? x : y;
    selected.sort((a, b) => a[axis] - b[axis]);
    for (const pane of selected) {
      positions.set(pane.id, row ? { x: offset, y } : { x, y: offset });
      const size = sizes.get(pane.id);
      offset += (row ? size.width : size.height) + 16;
    }
  }
  return { ...state, panes: state.panes.map(pane => positions.has(pane.id) ? { ...pane, ...positions.get(pane.id) } : pane) };
}

export function createGroup(state, ids, title) {
  const name = groupTitle.safeParse(title);
  const members = state.panes.filter(pane => ids.has(pane.id)).map(pane => pane.id);
  if (!name.success || members.length < 2) return state;
  const group = { id: state.nextGroupId, title: name.data, members };
  return { ...state, groups: [...state.groups, group], nextGroupId: group.id + 1 };
}

export function removeGroup(state, id) {
  return { ...state, groups: state.groups.filter(group => group.id !== id) };
}

export function createLink(state, from, to, title) {
  const label = groupTitle.safeParse(title);
  if (!label.success || from === to || !state.panes.some(pane => pane.id === from) || !state.panes.some(pane => pane.id === to)
    || state.links.some(link => link.from === from && link.to === to)) return state;
  const id = state.nextLinkId;
  return { ...state, links: [...state.links, { id, from, to, title: label.data }], nextLinkId: id + 1 };
}

export function removeLink(state, id) {
  return { ...state, links: state.links.filter(link => link.id !== id) };
}

export function linkQuote(link, source, target, label) {
  const endpoint = version => ({ address: version.object, version: version.id, title: version.title });
  return {
    text: JSON.stringify({ connection: link.title, from: endpoint(source), to: endpoint(target) }, null, 2),
    summary: { label, title: link.title, body: source.title + ' → ' + target.title },
  };
}
