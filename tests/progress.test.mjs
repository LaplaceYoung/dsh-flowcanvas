import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { projectProgress } from '../src/progress.mjs';

const example = await readFile(new URL('../examples/ag-ui-progress.md', import.meta.url), 'utf8');
const code = example.split('```')[1].split('\n').slice(1).join('\n');
const lines = code.trim().split('\n');

test('streaming run progress replays from the message after settlement and reload', () => {
  const partial = lines.slice(0, 7).join('\n') + '\n{"type":';
  const live = projectProgress(partial, true);
  assert.equal(live.status, 'running');
  assert.equal(live.problem, null);
  assert.equal(live.state.percent, 60);
  assert.deepEqual([...live.steps.values()], [true, false]);
  assert.equal(projectProgress(partial, false).problem, 8);
  assert.equal(projectProgress(lines.slice(0, 7).join('\n'), false).status, 'incomplete');
  const archived = projectProgress(code, false);
  assert.equal(archived.status, 'finished');
  assert.equal(archived.state.percent, 100);
  assert.deepEqual([...archived.steps.values()], [true, true]);
});

test('snapshots replace state and invalid patches preserve the last valid snapshot', () => {
  const start = lines.slice(0, 2).join('\n');
  const snapshot = { type: 'STATE_SNAPSHOT', snapshot: { percent: 70 } };
  const base = start + '\n' + JSON.stringify(snapshot);
  assert.deepEqual(projectProgress(base, true).state, { percent: 70 });
  const badUpdates = [
    [{ op: 'replace', path: '/percent', value: 60 }, { op: 'replace', path: '/percent', value: 101 }],
    [{ op: 'replace', path: '/percent', value: 60 }, { op: 'remove', path: '/title' }],
    [{ op: 'copy', from: '/percent', path: '/camera' }],
  ];
  for (const delta of badUpdates) {
    const invalid = projectProgress(base + '\n' + JSON.stringify({ type: 'STATE_DELTA', delta }), true);
    assert.deepEqual(invalid.state, { percent: 70 });
    assert.equal(invalid.problem, 4);
  }
  const error = projectProgress(base + '\n{"type":"RUN_ERROR","message":"No samples"}', false);
  assert.equal(error.status, 'failed');
  assert.equal(error.error, 'No samples');
  const wrongRun = projectProgress(base + '\n{"type":"RUN_FINISHED","threadId":"rc-lab","runId":"different"}', false);
  assert.equal(wrongRun.problem, 4);
});
