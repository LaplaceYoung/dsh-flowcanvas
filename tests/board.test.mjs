import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addComment, batchQuote, boardChanges, canvasMaterial, changeComment, changeUrl, replyFences, replyMaterial } from '../src/board.mjs';
import { closePane, openMaterial, readWorkspace, saveWorkspace } from '../src/workspace.mjs';

test('mixed reviewed sources survive closing a card and reopening the session, and drafts freeze their selection', () => {
  let record;
  const storage = () => ({
    getItem: () => record ?? null,
    setItem: (_, value) => { record = value; },
  });
  const website = canvasMaterial.parse({ kind: 'website', url: 'http://127.0.0.1:5173/demo' });
  const diff = canvasMaterial.parse({ kind: 'diff', seq: 128, turn: 2, index: 3, path: 'src/app.ts' });
  let state = readWorkspace(storage, 'one');
  state = openMaterial(openMaterial(state, website), diff);
  state = addComment(state, { title: 'Preview', source: website, text: 'Tighten the spacing.', selection: { region: [.2, .4] } });
  state = addComment(state, { title: 'app.ts', source: diff, text: 'Why this width?', selection: { lines: '-– +8', excerpt: '+width: 120' } });
  const quote = batchQuote(state.comments, 'Comments');
  state = changeComment(state, 1, 'Derive the width from the container.');
  state = closePane(state, 'material-1');
  assert.ok(saveWorkspace(storage, 'one', state));
  assert.deepEqual(readWorkspace(storage, 'one'), state);
  const { canvasComments } = JSON.parse(quote.text);
  assert.deepEqual(canvasComments[0].selection.region, [.2, .4]);
  assert.equal(canvasComments[1].text, 'Why this width?');
  assert.deepEqual(canvasComments[1].source, diff);
});

test('only HTTP(S) addresses can be embedded and change links identify the DSH turn and file index', () => {
  for (const url of ['javascript:alert(1)', 'file:///tmp/page.html', 'https://name:password@example.com']) {
    assert.equal(canvasMaterial.safeParse({ kind: 'website', url }).success, false);
  }
  const entries = [
    { event: { type: 'workspace/changes', seq: 8, data: { turn: 1 } } },
    { event: { type: 'workspace/changes', seq: 15, data: { turn: 2 } } },
    { event: { type: 'assistant/message', seq: 20, data: { turn: 3 } } },
  ];
  assert.deepEqual(boardChanges(entries), [{ seq: 15, turn: 2 }, { seq: 8, turn: 1 }]);
  assert.equal(changeUrl('diff', 's/1', 15, 0), 'api/changes.diff?sessionId=s%2F1&seq=15&index=0');
});

test('a pinned reply keeps the message sequence and top-level fence position', () => {
  const row = { seq: 42, role: 'assistant', text: 'Compare these two diagrams.\n\n~~~stem-topology\n{"title":"Feedback"}\n~~~' };
  const fence = { lang: 'stem-topology', code: '{"title":"Feedback"}' };
  const material = replyMaterial(row, replyFences(row), fence);
  assert.deepEqual(canvasMaterial.parse(material), { kind: 'reply', seq: 42, lang: 'stem-topology', index: 1, title: 'Feedback' });
  assert.deepEqual(replyFences({ ...row, streaming: true }), []);
});
