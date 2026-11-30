import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { parseSheet } from '../src/sheet.mjs';

test('a sheet can follow its surrounding heading and preserve the order of reading blocks', async () => {
  const fixture = await readFile(new URL('../examples/reading-layout.md', import.meta.url), 'utf8');
  const { title, blocks } = parseSheet(fixture.match(/```stem-sheet\n([\s\S]+?)\n```/)[1]);
  assert.equal(title, undefined);
  assert.deepEqual(blocks.map(block => block.type), ['pair', 'table', 'disclosure']);
  assert.equal(blocks[0].position, 'end');
  assert.equal(blocks[0].visual.type, 'html');
  assert.deepEqual(blocks[1].rows.at(-1), [75, 7.5, 2.5]);
  assert.equal(blocks[2].blocks[0].type, 'markdown');
});

test('a table with a missing cell is rejected inside a pair or disclosure', () => {
  const table = { type: 'table', caption: 'Response', columns: ['Time', 'Input', 'Output'], rows: [[0, 0]] };
  for (const block of [
    { type: 'pair', text: 'Use the first row.', visual: table },
    { type: 'disclosure', label: 'Measurements', blocks: [table] },
  ]) {
    assert.throws(() => parseSheet(JSON.stringify({ blocks: [block] })), /one cell per column/);
  }
});

test('a wide reading layout can keep a dense figure below its prose', async () => {
  const fixture = await readFile(new URL('../examples/loop-reading.md', import.meta.url), 'utf8');
  const { blocks } = parseSheet(fixture.match(/```stem-sheet\n([\s\S]+?)\n```/)[1]);
  assert.equal(blocks[0].layout, 'auto');
  assert.equal(blocks[0].visual.type, 'formula');
  assert.equal(blocks[0].visual.tex.length, 2);
  assert.match(blocks[0].visual.tex[1], /\\mathrm/);
  assert.equal(blocks[1].layout, 'stack');
  assert.equal(blocks[1].visual.type, 'plot');
});
