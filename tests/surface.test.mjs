import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { parseSurfaces, surfaceQuote } from '../src/surface.mjs';

const sample = await readFile(new URL('../examples/a2ui-course-card.md', import.meta.url), 'utf8');
const code = sample.split('```')[1].split('\n').slice(1).join('\n');

test('a catalog surface resolves data updates and captures only the clicked action context', () => {
  const [surface] = parseSurfaces(code);
  assert.equal(surface.model.get('points'), 50);
  const data = new Map(surface.model).set('points', 70);
  const first = surfaceQuote(surface, surface.nodes.get('preview'), data, 'Draft the course card');
  const second = surfaceQuote(surface, surface.nodes.get('compact'), data, 'Try a compact layout');
  assert.deepEqual(JSON.parse(first.text).action.context, { points: 70, layout: 'full' });
  assert.deepEqual(JSON.parse(second.text).action.context, { points: 70, layout: 'compact' });
  assert.equal(JSON.parse(second.text).action.sourceComponentId, 'compact');
  data.set('points', 100);
  assert.equal(JSON.parse(second.text).action.context.points, 70);
  assert.equal(surface.model.get('points'), 50);
});

test('closed surfaces disappear and invalid component trees and actions keep a source fallback', () => {
  const update = updateComponents => '\n' + JSON.stringify({ version: '1.0', updateComponents: { surfaceId: 'course-card', components: updateComponents } });
  assert.deepEqual(parseSurfaces(code + '\n{"version":"1.0","deleteSurface":{"surfaceId":"course-card"}}'), []);
  assert.throws(() => parseSurfaces(code + update([{ id: 'root', component: 'Column', children: ['root'] }])), /tree/);
  assert.throws(() => parseSurfaces(code + update([{ id: 'root', component: 'Row', children: ['points', 'points'] }])), /tree/);
  assert.throws(() => parseSurfaces(code + update([{ id: 'root', component: 'Image', url: 'https://example.com' }])), /Line/);
  const call = { id: 'root', component: 'Button', child: 'request-label', action: { '@call': 'send' } };
  assert.throws(() => parseSurfaces(code + update([call])), /Line/);
});
