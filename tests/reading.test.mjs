import assert from 'node:assert/strict';
import test from 'node:test';
import { earlierReading, searchReading, splitReading } from '../src/reading.mjs';

test('long sessions show recent messages, and opening earlier messages keeps those already mounted', () => {
  const rows = Array.from({ length: 100 }, (_, index) => ({ seq: index + 100 }));
  const newest = splitReading(rows, null);
  assert.deepEqual(newest, [{ start: 68, end: 100 }]);
  const from = earlierReading(rows, newest[0].start, 0);
  assert.equal(from, 136);
  const expanded = splitReading(rows, from);
  assert.deepEqual(expanded, [{ start: 36, end: 100 }]);
  const prepended = [{ seq: 80 }, { seq: 81 }, ...rows, { seq: 200 }];
  assert.deepEqual(splitReading(prepended, from), [{ start: 38, end: 103 }]);
});

test('jumping to a distant match keeps its surrounding messages and the recent range mounted', () => {
  const rows = Array.from({ length: 1_000 }, (_, seq) => ({ seq }));
  assert.deepEqual(splitReading(rows, null, 100), [{ start: 84, end: 116 }, { start: 968, end: 1000 }]);
  assert.deepEqual(splitReading(rows, null, 967), [{ start: 951, end: 1000 }]);
  assert.equal(earlierReading(rows, 125, 116), 116);
});

test('message search finds excerpts in both earlier and recently mounted replies', () => {
  const rows = Array.from({ length: 100 }, (_, index) => ({ seq: index, text: 'Lab note ' + index }));
  rows[1].text = 'Earlier long response. '.repeat(6) + 'Find\nthis value: 2.2 µF.';
  rows[99].text = 'find this in the recent message';
  assert.deepEqual(searchReading(rows, 'FIND THIS').map(match => match.row.seq), [99, 1]);
  const [match] = searchReading(rows, 'µF');
  assert.match(match.before, /^….*2.2 $/);
  assert.equal(match.matched, 'µF');
  assert.equal(match.after, '.');
  assert.equal(searchReading(rows, '  find   this  ')[1].matched, 'Find this');
  assert.equal(searchReading(rows, '2.2')[0].matched, '2.2');
  assert.equal(searchReading(rows, 'Lab note').length, 60);
  assert.deepEqual(searchReading(rows, '   '), []);
});
