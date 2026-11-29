import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { labSweep, labValues, parseLab } from '../src/lab.mjs';
import { parseSheet } from '../src/sheet.mjs';

const markdown = await readFile(new URL('../examples/rc-lab.md', import.meta.url), 'utf8');
const fixture = markdown.match(/```stem-lab\n([\s\S]+?)\n```/)[1];

test('an RC lab recomputes dependent results and includes the actual slider value on its sweep', () => {
  const spec = parseLab(fixture);
  assert.equal(labValues(spec).get('tau'), 10);
  const values = { r: 15, c: 2.2 };
  const resolved = labValues(spec, values);
  assert.equal(resolved.get('tau'), 33);
  assert.ok(Math.abs(resolved.get('cutoff') - 4.822877063390768) < 1e-10);
  const points = labSweep(spec, values, resolved);
  assert.equal(points[0][0], 1);
  assert.equal(points.at(-1)[0], 20);
  assert.deepEqual(points.find(([x]) => x === 15), [15, resolved.get('cutoff')]);
  assert.ok(points.every(([, y], index) => index === 0 || y < points[index - 1][1]));
});

test('invalid forward references, duplicate names, and inadmissible inputs are rejected', () => {
  const raw = parseLab(fixture);
  const badFormula = { ...raw, results: [...raw.results].reverse() };
  assert.throws(() => parseLab(JSON.stringify(badFormula)), /Unknown or later lab key/);
  raw.controls[1].id = 'r';
  assert.throws(() => parseLab(JSON.stringify(raw)), /Duplicate lab key/);
  raw.controls[1].id = 'c';
  raw.controls[0].initial = 9.9;
  assert.throws(() => parseLab(JSON.stringify(raw)), /Invalid range/);
  raw.controls[0].initial = 10;
  raw.controls[1].initial = 999;
  assert.throws(() => parseLab(JSON.stringify(raw)), /matching initial/);
});

test('native labs work inside reading layouts and do not propagate non-finite output', () => {
  const raw = {
    type: 'lab', title: 'Toggle a denominator',
    controls: [{ type: 'toggle', id: 'enabled', label: 'Enabled', initial: false }],
    results: [
      { id: 'inverse', label: 'Inverse', formula: { op: 'divide', args: [1, 'enabled'] } },
      { id: 'square', label: 'Square', formula: { op: 'power', args: ['inverse', 2] } },
    ],
  };
  const { blocks: [{ visual }] } = parseSheet(JSON.stringify({
    blocks: [{ type: 'pair', text: 'A disabled denominator is zero.', visual: raw }],
  }));
  assert.equal(labValues(visual).get('square'), undefined);
  assert.equal(labValues(visual, { enabled: true }).get('square'), 1);
});
