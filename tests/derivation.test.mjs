import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { derivationQuote, parseDerivation } from '../src/derivation.mjs';
import { logTicks, nearestSample, parseDataPlot } from '../src/data-plot.mjs';

const example = await readFile(new URL('../examples/rlc-resonance.md', import.meta.url), 'utf8');
const source = example.match(/```stem-derive\n([\s\S]+?)\n```/)[1];

test('the resonance and half-power checkpoints follow the stated series RLC model', () => {
  const example = parseDerivation(source);
  const R = 20, L = 0.01, C = 1e-6;
  const [gain, phase] = example.plot.panels.map(panel => panel.series[0].samples);
  for (const [i, [frequency, db]] of gain.entries()) {
    const omega = 2000 * Math.PI * frequency;
    const reactance = omega * L - 1 / (omega * C);
    assert(Math.abs(db - 20 * Math.log10(R / Math.hypot(R, reactance))) <= 0.005);
    assert.equal(phase[i][0], frequency);
    assert(Math.abs(phase[i][1] + 180 * Math.atan2(reactance, R) / Math.PI) <= 0.005);
  }
  const quote = derivationQuote(example, 1, 1.75864, 'Derivation step');
  const payload = JSON.parse(quote.text);
  assert.equal(payload.step.name, 'At resonance');
  assert.match(payload.step.equations[0], /\\begin\{aligned\}/);
  assert.equal(payload.checkpoint.x.value, 1.59155);
  assert.equal(payload.checkpoint.panels[0].series[0].value, 0);
  assert.equal(payload.inspectedSample.panels[1].series[0].value, -45);
  assert.equal(JSON.parse(derivationQuote(example, 1, 1.59155, 'Step').text).inspectedSample, undefined);
});

test('step checkpoints must exist and log plots reject invalid coordinates', () => {
  const example = JSON.parse(source);
  example.steps[0].at = 0.525;
  assert.throws(() => parseDerivation(JSON.stringify(example)), /steps\.0\.at.+coordinate present/);
  example.plot.panels[0].series[0].samples[0][0] = 0;
  assert.throws(() => parseDataPlot(JSON.stringify(example.plot)), /positive x values/);
  example.plot.x.scale = 'linear';
  assert.equal(parseDataPlot(JSON.stringify(example.plot)).panels[0].series[0].samples[0][0], 0);
});

test('log ticks show decades and point selection follows distance on the rendered axis', () => {
  assert.deepEqual(logTicks(-1, 2), [-1, 0, 1, 2]);
  assert.deepEqual(logTicks(0.25, 0.75), [0.25, 0.5, 0.75]);
  assert.equal(nearestSample([1, 100], 12, true), 1);
  assert.equal(nearestSample([1, 100], 12), 0);
});
