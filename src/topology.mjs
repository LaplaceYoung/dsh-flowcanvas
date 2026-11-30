import dagre from '@dagrejs/dagre';
import { z } from 'zod';

export const topologyFence = 'stem-topology';
const id = z.string().regex(/^[a-z][a-z0-9-]{0,31}$/);
const text = max => z.string().trim().min(1).max(max);
const label = max => text(max).regex(/^[^\r\n]+$/);
const topologyShape = {
  title: text(100),
  nodes: z.array(z.strictObject({
    id, label: label(36), detail: text(240).optional(),
  })).min(2).max(16),
  edges: z.array(z.strictObject({
    from: id, to: id, label: label(24).optional(),
    directed: z.boolean().default(true), dashed: z.boolean().default(false),
  })).min(1).max(28),
};

function checkTopology(spec, ctx) {
  const ids = new Set();
  for (const [index, node] of spec.nodes.entries()) {
    if (ids.has(node.id)) ctx.addIssue({ code: 'custom', path: ['nodes', index, 'id'], message: 'Duplicate node ID' });
    ids.add(node.id);
  }
  for (const [index, edge] of spec.edges.entries()) {
    for (const endpoint of ['from', 'to']) {
      if (!ids.has(edge[endpoint])) {
        ctx.addIssue({ code: 'custom', path: ['edges', index, endpoint], message: 'Unknown node ID' });
      }
    }
  }
}

const topology = z.strictObject(topologyShape).superRefine(checkTopology);
export const topologyBlock = z.strictObject({ type: z.literal('topology'), ...topologyShape }).superRefine(checkTopology);

export function parseTopology(code) {
  if (code.length > 12_000) throw new Error('Topology exceeds 12,000 characters');
  const result = topology.safeParse(JSON.parse(code));
  if (result.success) return result.data;
  const issue = result.error.issues[0];
  throw new Error([issue.path.join('.'), issue.message].filter(Boolean).join(' · '));
}

export function layoutTopology(spec, rankdir) {
  const graph = new dagre.graphlib.Graph({ multigraph: true })
    .setGraph({ rankdir, ranksep: 32, nodesep: 24, edgesep: 14, marginx: 12, marginy: 12 });
  const keys = new Map(spec.nodes.map((node, index) => [node.id, String(index)]));
  for (const node of spec.nodes) {
    graph.setNode(keys.get(node.id), { width: 108, height: Math.max(44, 12 + Math.ceil(node.label.length / 7) * 17) });
  }
  const edgeKeys = spec.edges.map((edge, index) => {
    const key = { v: keys.get(edge.from), w: keys.get(edge.to), name: String(index) };
    const ink = edge.label ? Array.from(edge.label).reduce((sum, glyph) => sum + (glyph.codePointAt(0) <= 0xff ? 9 : 13), 0) : 0;
    const width = ink ? Math.max(42, Math.min(102, ink + 8)) : 0;
    const height = edge.label ? 6 + Math.ceil(edge.label.length / 7) * 16 : 0;
    graph.setEdge(key, { width, height, labelpos: 'c' });
    return key;
  });
  dagre.layout(graph);
  const nodes = spec.nodes.map(node => ({ ...node, ...graph.node(keys.get(node.id)) }));
  const edges = spec.edges.map((edge, index) => ({ ...edge, ...graph.edge(edgeKeys[index]) }));
  const { width, height } = graph.graph();
  // Dagre sizes the canvas from nodes and labels. Feedback bends can extend farther.
  const points = edges.flatMap(edge => edge.points);
  const left = Math.min(0, ...points.map(point => point.x - 10));
  const top = Math.min(0, ...points.map(point => point.y - 10));
  const right = Math.max(width, ...points.map(point => point.x + 10));
  const bottom = Math.max(height, ...points.map(point => point.y + 10));
  const translate = point => ({ ...point, x: point.x - left, y: point.y - top });
  return {
    width: Math.ceil(right - left), height: Math.ceil(bottom - top),
    nodes: nodes.map(translate),
    edges: edges.map(edge => ({ ...(edge.label ? translate(edge) : edge), points: edge.points.map(translate) })),
  };
}

export function topologyConnections(spec, selected) {
  const nodes = new Map(spec.nodes.map(node => [node.id, node]));
  return spec.edges.filter(edge => edge.from === selected || edge.to === selected).map(edge => ({
    ...edge,
    from: { id: edge.from, label: nodes.get(edge.from).label },
    to: { id: edge.to, label: nodes.get(edge.to).label },
  }));
}

export function topologyQuote(spec, node, label) {
  return {
    text: JSON.stringify({ topology: spec.title, node, connections: topologyConnections(spec, node.id) }, null, 2),
    summary: { label, title: node.label, detail: spec.title, ...(node.detail ? { body: node.detail } : {}) },
  };
}
