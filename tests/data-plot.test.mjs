import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { nearestSample, panelAxes, parseDataPlot, plotQuote, readingsAt, samplePositions, tickLayout } from '../src/data-plot.mjs';
import { parseSheet } from '../src/sheet.mjs';

const fixture = await readFile(new URL('../examples/rc-measurements.md', import.meta.url), 'utf8');
const source = fixture.match(/```stem-plot\n([\s\S]+?)\n```/)[1];

test('shared coordinates reproduce legacy readings, missing samples and uncertainty inside Chat layouts', () => {
  const legacy = parseDataPlot(source);
  const at = samplePositions(legacy.panels);
  const compact = { ...legacy, x: { ...legacy.x, at }, panels: legacy.panels.map(panel => ({
    ...panel, series: panel.series.map(({ samples, ...series }) => {
      const byX = new Map(samples.map(([x, y, error]) => [x, error === undefined ? y : [y, error]]));
      return { ...series, values: at.map(x => byX.get(x) ?? null) };
    }),
  })) };
  assert.deepEqual(parseDataPlot(JSON.stringify(compact)), legacy);
  const plot = { type: 'plot', ...compact };
  const sheet = parseSheet(JSON.stringify({ blocks: [{ type: 'pair', text: 'Compare the curves.', visual: plot }] }));
  assert.deepEqual(sheet.blocks[0].visual, { type: 'plot', ...legacy });

  const values = compact.panels[0].series[0].values;
  compact.panels[0].series[0].values = values.slice(1);
  assert.throws(() => parseDataPlot(JSON.stringify(compact)), /one entry per x.at coordinate/);
  compact.panels[0].series[0].values = values;
  compact.x.at = [...at.slice(0, -1), at.at(-2)];
  assert.throws(() => parseDataPlot(JSON.stringify(compact)), /strictly increasing/);
  compact.x.at = at;
  compact.x.scale = 'log';
  assert.throws(() => parseDataPlot(JSON.stringify(compact)), /positive x values/);
});

test('shared coordinates require a reading and reject a mixture of formats', () => {
  const plot = {
    title: 'Measured response',
    x: { label: 'Frequency', scale: 'log', at: [10, 100] },
    panels: [{ name: 'Response', y: { label: 'Gain' }, series: [
      { name: 'Measured', values: [null, [8, 0.2]] },
    ] }],
  };
  assert.deepEqual(parseDataPlot(JSON.stringify(plot)).panels[0].series[0].samples, [[100, 8, 0.2]]);

  const series = plot.panels[0].series[0];
  series.values = [null, null];
  assert.throws(() => parseDataPlot(JSON.stringify(plot)), /at least one reading/);
  series.values = [2, 8];
  series.samples = [[10, 2], [100, 8]];
  assert.throws(() => parseDataPlot(JSON.stringify(plot)), /Omit samples/);
});

test('linked panels share the gutter needed by the longest y-axis label', () => {
  const panels = [
    { series: [{ samples: [[0, 0], [1, 1]] }] },
    { series: [{ samples: [[0, -1e100], [1, 1e100]] }] },
  ];
  const { axes, left } = panelAxes(panels);
  assert.equal(axes[0].labels[0], '0');
  assert.equal(axes[1].labels[0], '-1.00e+100');
  assert.ok(left > axes[1].labels[0].length * 8);
});

test('axis tick labels leave a gap in narrow charts and reappear when there is room', () => {
  const labels = width => [0.1, .32, .54, .76, .98].map(ratio => ({ x: ratio * width, text: '1.00e-100' }));
  assert.equal(tickLayout(labels(280), 280).size, 3);
  assert.equal(tickLayout(labels(500), 500).size, 5);
});

test('linked panels snap to exact sample positions and quote the selected readings with units', () => {
  const spec = parseDataPlot(source);
  const positions = samplePositions(spec.panels);
  assert.deepEqual(positions, [0, 0.25, 0.5, 0.75, 1, 1.5, 2, 3, 4]);
  assert.equal(positions[nearestSample(positions, 0.98)], 1);
  assert.equal(positions[nearestSample(positions, 0.875)], 0.75);
  const panels = readingsAt(spec.panels, 1);
  const quote = plotQuote(spec, 1, panels, 'Selected sample');
  const payload = JSON.parse(quote.text);
  assert.deepEqual(payload.x, { label: 'Time', unit: 'ms', value: 1 });
  assert.deepEqual(payload.panels[0].series, [
    { name: 'Ideal', value: 3.16 }, { name: 'Simulated readings', value: 3.05, uncertainty: 0.18 },
  ]);
  assert.deepEqual(payload.panels[1].y, { label: 'Current', unit: 'mA' });
  assert.deepEqual(payload.panels[1].series, [{ name: 'Ideal', value: 1.84 }]);
  assert.equal(quote.summary.body, 'Time 1 ms');
  assert.deepEqual(readingsAt(spec.panels, 0.75)[0].series[1], { name: 'Simulated readings', value: null });
});

test('a plot can sit beside prose and rejects ambiguous coordinates or invalid uncertainty', () => {
  const plot = { type: 'plot', ...JSON.parse(source) };
  const pair = { type: 'pair', text: 'Compare the two curves.', visual: plot, position: 'start' };
  assert.equal(parseSheet(JSON.stringify({ blocks: [pair] })).blocks[0].visual.panels[0].series[0].mode, 'line');
  const points = plot.panels[0].series[1].samples;
  points[1][2] = -0.18;
  assert.throws(() => parseSheet(JSON.stringify({ blocks: [pair] })), /samples\.1\.2/);
  points[1] = [points[0][0], 3.05, 0.18];
  assert.throws(() => parseSheet(JSON.stringify({ blocks: [pair] })), /strictly increasing/);
});
