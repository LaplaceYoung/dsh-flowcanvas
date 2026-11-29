import assert from 'node:assert/strict';
import test from 'node:test';
import { earlierReading, searchReading, splitReading } from '../src/reading.mjs';

test('long sessions show recent messages, and opening earlier messages keeps those already mounted', () => {
  const rows = Array.from({ length: 100 }, (_, index) => ({ seq: index + 100 }));
  const newest = splitReading(rows, null);
  assert.equal(newest.hidden, 68);
  assert.equal(newest.visible.length, 32);
  const from = earlierReading(rows, newest.hidden);
  assert.equal(from, 136);
  const expanded = splitReading(rows, from);
  assert.equal(expanded.visible.length, 64);
  const prepended = [{ seq: 80 }, { seq: 81 }, ...rows, { seq: 200 }];
  assert.deepEqual(splitReading(prepended, from).visible, [...expanded.visible, { seq: 200 }]);
  assert.equal(splitReading(prepended, 110).visible[0].seq, 110);
});

test('message search finds excerpts in both earlier and recently mounted replies', () => {
  const rows = Array.from({ length: 100 }, (_, index) => ({ seq: index, text: 'Lab note ' + index }));
  rows[1].text = 'Earlier long response. '.repeat(6) + 'Find\nthis value: 2.2 µF.';
  rows[99].text = 'find this in the recent message';
  assert.deepEqual(searchReading(rows, 'FIND THIS').map(match => match.row.seq), [99, 1]);
  assert.match(searchReading(rows, 'µF')[0].excerpt, /^….*2.2 µF\.$/);
  assert.equal(searchReading(rows, 'Lab note').length, 60);
  assert.deepEqual(searchReading(rows, '   '), []);
});
