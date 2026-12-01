import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { registerTikz } from '../src/tikz-host.mjs';
import { applyVersion, currentVersion, indexObjects, objectQuote, parseObject, undoVersion } from '../src/objects.mjs';
import { parseSheet } from '../src/sheet.mjs';
import { latexFigureFence, latexFigureSource } from '../src/tikz-protocol.mjs';

const fence = String.fromCharCode(96).repeat(3);
const readExample = async name => readFile(new URL('../examples/' + name + '.md', import.meta.url), 'utf8');
const fencedBlocks = markdown => markdown.split(fence).filter((value, index) => index % 2);

function setup(t) {
  let route;
  const dispose = [];
  registerTikz({
    effect: apply => dispose.push(apply()),
    connection: { fetch: { register: spec => { route = spec; return () => {}; } } },
  });
  t.after(async () => { for (const stop of dispose.reverse()) await stop(); });
  return (source, signal) => route.fetch(new Request('http://localhost' + route.path, {
    method: 'POST', body: source, signal, headers: { 'content-type': 'text/plain; charset=utf-8' },
  }));
}

test('TikZ, CircuitikZ and PGFPlots compile to self-contained vector figures', async t => {
  const render = setup(t);
  const blocks = fencedBlocks(await readExample('tikz-figures')).map(value => value.slice(4));
  assert.equal(blocks.length, 2);
  const basic = String.raw`\begin{tikzpicture}\draw[->] (0,0) -- (3,1) node[right] {$V_{in}$};\end{tikzpicture}`;
  for (const [index, source] of [basic, ...blocks].entries()) {
    const response = await render(source);
    const result = await response.json();
    assert.equal(response.status, 200, result.error);
    assert.match(result.svg, /^<svg\b/);
    assert.match(result.svg, /viewBox="-?\d/);
    assert.match(result.svg, /<path\b/);
    assert.doesNotMatch(result.svg, /<text|\bfont-family=|\bhref=|<image/i);
    if (index === 2) {
      const variable = /stroke="var\((--tex-paint-\d+),#00f\)"/.exec(result.svg)?.[1];
      assert.ok(variable, 'PGFPlots keeps the original blue in light mode');
      assert.match(result.svg, new RegExp(variable + ':#[a-f0-9]{6}'));
    }
  }
});

test('TeX sheet and Canvas examples compile, preserve versions, and quote their source', async t => {
  const render = setup(t);
  const original = await readExample('tex-canvas');
  const replacement = await readExample('tex-canvas-revision');
  const [sheet, object, spatial] = fencedBlocks(original);
  const figure = parseSheet(sheet.slice('stem-sheet'.length)).blocks[0].visual;
  assert.equal(figure.type, 'tikz');
  assert.match(figure.alt, /commuting square/);
  const base = parseObject(object.slice('canvas-object'.length));
  assert.equal(base.renderer, 'tikz');
  const candidate = parseObject(fencedBlocks(replacement)[0].slice('canvas-object'.length));
  const mismatch = { ...candidate, key: 'bad-target', target: 'missing' };
  const { versions, errors } = indexObjects([
    { role: 'assistant', seq: 42, text: original },
    { role: 'assistant', seq: 43, text: replacement },
    { role: 'assistant', seq: 44, text: fence + 'canvas-object\n' + JSON.stringify(mismatch) + '\n' + fence },
  ]);
  assert.equal(errors.get('44/bad-target'), 'badTarget');
  const id = '42/ethanol';
  const state = applyVersion(versions, { active: {} }, '43/emphasize-hydroxyl');
  const selected = versions.get(currentVersion(versions, state, id));
  assert.equal(selected.object, id);
  assert.equal(selected.props.source, candidate.change.source);
  assert.equal(versions.get(id).props.source, base.props.source);
  assert.equal(currentVersion(versions, undoVersion(versions, state, id), id), id);
  assert.match(objectQuote(selected, 'figure', 'TeX figure', { 'TeX source': selected.props.source }).text, /Version: 43\/emphasize-hydroxyl/);
  for (const source of [figure.source, base.props.source, selected.props.source, spatial.slice(4)]) {
    const result = await render(source);
    const { svg, error } = await result.json();
    assert.equal(result.status, 200, error);
    assert.match(svg, /<path\b/);
  }
});

test('standalone LaTeX typesets a tightly sized vector image without TikZ', async t => {
  const render = setup(t);
  const [, latex] = fencedBlocks(await readExample('code-figures'));
  for (const source of [latex.slice(latexFigureFence.length),
    String.raw`\[\frac{1}{1+sRC}\]`, String.raw`\begin{tabular}{cc} 1 & 2 \\ 3 & 4 \end{tabular}`]) {
    const result = await render(latexFigureSource(source));
    const { svg, error } = await result.json();
    assert.equal(result.status, 200, error);
    assert.match(svg, /<path\b/);
    const [, width, height] = svg.match(/width="(\d+)" height="(\d+)"/);
    assert.ok(Number(width) < 420 && Number(height) < 80, 'the SVG fits the fragment');
    assert.doesNotMatch(svg, /<text|\bfont-family=|<image/i);
  }
});

test('failed, oversized, and cancelled requests return appropriate diagnostics', async t => {
  const render = setup(t);
  const invalid = String.raw`\begin{tikzpicture}\draw (0,0) -- END;\end{tikzpicture}`;
  const failed = await render(invalid);
  assert.equal(failed.status, 422);
  assert.match((await failed.json()).error, /cannot parse this coordinate/i);
  assert.equal((await render('x'.repeat(12 * 1024 + 1))).status, 400);
  const controller = new AbortController();
  const cancelled = render(invalid, controller.signal);
  controller.abort();
  assert.equal((await cancelled).status, 499);
});

for (const [name, figures] of [['electronics-textbook-reading', 3], ['stem-textbook-reading', 4]]) {
  test(`${name} renders each source figure as a transparent vector image`, async t => {
    const render = setup(t);
    const blocks = fencedBlocks(await readExample(name));
    assert.equal(blocks.length, figures);
    for (const [index, block] of blocks.entries()) {
      const newline = block.indexOf('\n');
      const lang = block.slice(0, newline);
      const source = block.slice(newline + 1);
      const response = await render(lang === latexFigureFence ? latexFigureSource(source) : source);
      const { svg, error } = await response.json();
      assert.equal(response.status, 200, `Figure ${index + 1} (${lang}): ${error}`);
      assert.match(svg, /^<svg[^>]*viewBox="-?\d/);
      assert.match(svg, /<path\b/);
      assert.doesNotMatch(svg, /<text\b|<(?:svg|foreignObject)\b[^>]*background/i);
    }
  });
}
