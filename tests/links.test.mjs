import assert from 'node:assert/strict';
import test from 'node:test';
import { closePane, createLink, linkQuote, openPane, readWorkspace, removeLink, saveWorkspace } from '../src/workspace.mjs';

test('directed links keep their endpoints across reload and clean up after a pane closes', () => {
  const disk = new Map();
  const storage = () => ({ getItem: key => disk.get(key), setItem: (key, data) => disk.set(key, data) });
  let state = readWorkspace(storage, 'session');
  state = openPane(state, '42/buck');
  state = openPane(state, '42/course', '43/candidate');
  state = createLink(state, 'copy-0', '42/buck', '  Compare output  ');
  assert.equal(state.links[0].title, 'Compare output');
  assert.equal(createLink(state, '42/buck', '42/buck', 'Same pane'), state);
  assert.equal(createLink(state, 'copy-0', '42/buck', 'Second'), state);
  state = createLink(state, '42/buck', 'copy-0', 'Show first');
  assert.equal(saveWorkspace(storage, 'session', state), true);
  const restored = readWorkspace(storage, 'session');
  assert.deepEqual(restored.links.map(link => [link.from, link.to]), [['copy-0', '42/buck'], ['42/buck', 'copy-0']]);
  const removed = removeLink(restored, restored.links[0].id);
  assert.equal(removed.links.length, 1);
  assert.equal(removed.panes.length, 2);
  assert.deepEqual(closePane(removed, 'copy-0').links, []);
});

test('a connection reference includes both underlying addresses and the endpoint versions', () => {
  const source = { object: '42/course', id: '43/candidate', title: 'Course card' };
  const target = { object: '42/buck', id: '42/buck', title: 'Buck' };
  const quote = linkQuote({ title: 'Contrast' }, source, target, 'Connection');
  assert.deepEqual(JSON.parse(quote.text), {
    connection: 'Contrast',
    from: { address: '42/course', version: '43/candidate', title: 'Course card' },
    to: { address: '42/buck', version: '42/buck', title: 'Buck' },
  });
});
