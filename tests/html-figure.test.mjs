import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { JSDOM } from 'jsdom';
import { renderHtmlFigure } from '../src/html-figure.mjs';

test('the authored timing diagram can be loaded as a standalone SVG image', async t => {
  const { window } = new JSDOM();
  t.after(() => window.close());
  const example = await readFile(new URL('../examples/code-figures.md', import.meta.url), 'utf8');
  const [, code] = example.match(/```html-figure 420x112\n([\s\S]*?)```/);
  const svg = renderHtmlFigure(code, '420x112', window);
  const xml = new window.DOMParser().parseFromString(svg, 'image/svg+xml');
  assert.equal(xml.querySelector('parsererror'), null);
  assert.equal(xml.documentElement.getAttribute('viewBox'), '0 0 420 112');
  assert.equal(xml.querySelector('foreignObject div').namespaceURI, 'http://www.w3.org/1999/xhtml');
  assert.equal(xml.querySelector('path').namespaceURI, 'http://www.w3.org/2000/svg');
  assert.equal(xml.querySelectorAll('path').length, 3);
});

test('static layouts retain supported CSS and omit active or external content', t => {
  const { window } = new JSDOM();
  t.after(() => window.close());
  const source = `<section style="display:grid;grid-template-columns:repeat(2,1fr);gap:12px;color:#159b80;cursor:pointer">
    <script>console.log('preview')</script>
    <img src="https://example.org/figure.png">
    <p>测量值 &amp; uncertainty</p>
  </section>`;
  const svg = renderHtmlFigure(source, '320x140', window);
  assert.match(svg, /display:\s*grid/);
  assert.match(svg, /grid-template-columns:\s*repeat\(2,\s*1fr\)/);
  assert.match(svg, /color:\s*rgb\(21, 155, 128\)/);
  assert.match(svg, /gap:\s*12px/);
  assert.match(svg, /测量值 &amp; uncertainty/);
  assert.doesNotMatch(svg, /<script|<img|example\.org|cursor/);
  assert.equal(renderHtmlFigure(source, '2000x150', window), null);
  assert.equal(renderHtmlFigure(source, undefined, window), null);
  assert.equal(renderHtmlFigure('<div>' + '界'.repeat(4096) + '</div>', '320x140', window), null);
});
