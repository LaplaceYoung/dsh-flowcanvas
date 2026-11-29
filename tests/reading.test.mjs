import assert from 'node:assert/strict';
import test from 'node:test';
import { earlierReading, splitReading } from '../src/reading.mjs';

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
