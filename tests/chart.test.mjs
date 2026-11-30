import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { barLayout, heatmapScale, parseChart } from '../src/chart.mjs';
import { parseSheet } from '../src/sheet.mjs';

test('thermal example places prose before a compact chart and preserves heatmap rows, units and missing values', async () => {
  const reply = await readFile(new URL('../examples/thermal-comparison.md', import.meta.url), 'utf8');
  const code = type => reply.match(new RegExp('```' + type + '\\n([\\s\\S]+?)\\n```'))[1];
  const { blocks: [pair] } = parseSheet(code('stem-sheet'));
  assert.match(pair.text, /4\.2 °C/);
  assert.equal(pair.visual.rows[1][1], -4.2);
  const matrix = parseChart(code('stem-chart'));
  assert.equal(matrix.unit, '°C');
  assert.deepEqual(matrix.rows[2], ['40 °C', 54, 63, 73, 86, null]);
  const scale = heatmapScale(matrix.rows);
  assert.equal(scale.shade(scale.low), 0);
  assert.equal(scale.shade(scale.high), 1);
  assert.equal(heatmapScale([['tie', 2, 2]]).shade(2), .5);
});

test('negative and positive comparisons share one zero and are proportional on both sides', () => {
  assert.deepEqual(barLayout([['negative', -2], ['zero', 0], ['positive', 6]]), {
    zero: 25, bars: [{ start: 0, width: 25 }, { start: 25, width: 0 }, { start: 25, width: 75 }],
  });
});

test('malformed charts reject ambiguous or incomplete values', () => {
  const check = (kind, rows, columns, rule) => assert.throws(
    () => parseChart(JSON.stringify({ title: 'Readings', kind, columns, rows })), rule);
  check('heatmap', [['room', 1, 2]], ['A', 'A'], /unique column/);
  check('heatmap', [['room', 1]], ['A', 'B'], /one value per column/);
  check('heatmap', [['room', null, null]], ['A', 'B'], /numeric reading/);
  check('bar', [['A', 1], ['A', 2]], undefined, /unique row/);
  check('bar', [['A', null]], undefined, /one number/);
});
