import assert from 'node:assert/strict';
import test from 'node:test';
import { isLineArtImage } from '../src/line-art.mjs';

test('a line-art fence accepts one described Markdown image from the web or workspace', () => {
  assert.equal(isLineArtImage('![Series circuit](https://example.org/circuit.png)'), true);
  assert.equal(isLineArtImage('![Machine cross-section](<./figures/machine slot.png>)'), true);
});

test('a line-art fence rejects content that would mix other markup or lose the image description', () => {
  for (const code of [
    '',
    '![](./figure.png)',
    '![Figure]()',
    '![Figure](./figure.png) Caption',
    '![A](a.png) ![B](b.png)',
    '[![Figure](a.png)](https://example.org)',
    '<img src="a.png">',
    '![Figure](a.png)\n\n```stem-lineart\n![Other](b.png)\n```',
    '![Figure](./' + 'x'.repeat(4096) + '.png)',
  ]) assert.equal(isLineArtImage(code), false, code);
});
