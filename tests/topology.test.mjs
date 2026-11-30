import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { parseSheet } from '../src/sheet.mjs';
import { layoutTopology, parseTopology, topologyQuote } from '../src/topology.mjs';

const spec = {
  title: 'State transitions',
  nodes: [{ id: 'ready', label: 'Ready' }, { id: 'run', label: '执行中', detail: 'Processes one sample.' }],
  edges: [
    { from: 'ready', to: 'run', label: 'Start' },
    { from: 'run', to: 'ready', label: 'Stop', dashed: true },
    { from: 'run', to: 'run', label: 'Next sample' },
    { from: 'ready', to: 'run', label: 'Shared clock', directed: false },
  ],
};

test('topologies reject duplicate IDs and missing endpoints in either entry point', () => {
  const duplicate = { ...spec, nodes: [spec.nodes[0], spec.nodes[0]] };
  assert.throws(() => parseTopology(JSON.stringify(duplicate)), /nodes\.1\.id.*Duplicate node ID/);
  const unknown = { ...spec, edges: [{ from: 'run', to: 'missing' }] };
  assert.throws(() => parseTopology(JSON.stringify(unknown)), /edges\.0\.to.*Unknown node ID/);
  assert.throws(() => parseSheet(JSON.stringify({ blocks: [{ type: 'pair', text: 'Follow the next state.',
    visual: { type: 'topology', ...unknown },
  }] })), /visual\.edges\.0\.to.*Unknown node ID/);
});

test('both orientations route parallel, feedback and self-loop edges inside the diagram', () => {
  const parsed = parseTopology(JSON.stringify(spec));
  for (const direction of ['LR', 'TB']) {
    const layout = layoutTopology(parsed, direction);
    assert.equal(layout.nodes.length, 2);
    assert.equal(layout.edges.length, 4);
    assert.notDeepEqual(layout.edges[0].points, layout.edges[3].points);
    for (const edge of layout.edges) {
      const { points } = edge;
      for (const { x, y } of points) {
        assert.ok(x > 0 && x < layout.width && y > 0 && y < layout.height);
      }
      for (const [endpoint, point] of [[edge.from, points[0]], [edge.to, points.at(-1)]]) {
        const node = layout.nodes.find(node => node.id === endpoint);
        const distance = Math.max(Math.abs(point.x - node.x) / (node.width / 2), Math.abs(point.y - node.y) / (node.height / 2));
        assert.ok(Math.abs(distance - 1) < 1e-8);
      }
    }
  }
});

test('the Buck example and a sheet visual can reference the selected node with its original edge directions', () => {
  const example = readFileSync(new URL('../examples/buck-feedback.md', import.meta.url), 'utf8');
  const parsed = parseTopology(example.split('\x60\x60\x60stem-topology\n')[1].split('\x60\x60\x60')[0]);
  const sheet = parseSheet(JSON.stringify({ blocks: [{ type: 'pair', text: 'Read the return path.',
    visual: { type: 'topology', ...parsed },
  }] }));
  const visual = sheet.blocks[0].visual;
  const quote = topologyQuote(visual, visual.nodes[3], 'Reference this node');
  assert.equal(quote.summary.title, 'Voltage sense');
  const { connections } = JSON.parse(quote.text);
  assert.deepEqual(connections.map(edge => [edge.from.id, edge.to.id, edge.dashed]), [
    ['buck', 'sense', false], ['sense', 'compare', true],
  ]);
});

test('dense return paths fit within the diagram even when their bends pass beyond the labels', () => {
  const dense = parseTopology(JSON.stringify({
    title: 'Parallel signal paths',
    nodes: ['First control', 'Second control', 'Third control'].map((label, index) => ({ id: 'n' + index, label })),
    edges: [
      { from: 'n1', to: 'n2', label: '測試信號 1' },
      { from: 'n0', to: 'n2', label: '測試ABABABABABAB' },
      { from: 'n0', to: 'n2', label: '測試ABABABABABABABABAB' },
      { from: 'n0', to: 'n1' },
      { from: 'n2', to: 'n0', label: '測試ABABABABABAB' },
      { from: 'n2', to: 'n0' },
      { from: 'n0', to: 'n2', label: '測試ABABABABABABABAB' },
    ],
  }));
  for (const direction of ['LR', 'TB']) {
    const { width, height, edges } = layoutTopology(dense, direction);
    for (const { x, y } of edges.flatMap(edge => edge.points)) {
      assert.ok(x >= 9.99 && x <= width - 9.99 && y >= 9.99 && y <= height - 9.99);
    }
  }
});
