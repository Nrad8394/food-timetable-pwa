import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clampQty, scaled, qtyText, QTY_MIN, QTY_MAX } from '../src/qty.js';

test('clampQty rounds to halves and stays in range', () => {
  assert.deepEqual([1, 2.2, 2.3, 0.1, 0, -3, 12, 'abc', null, '1.5'].map(clampQty), [1, 2, 2.5, 0.5, 1, 1, 10, 1, 1, 1.5]);
  assert.deepEqual([QTY_MIN, QTY_MAX], [0.5, 10]);
});
test('scaled keeps unknown as null', () => {
  assert.equal(scaled(null, 2), null);
  assert.equal(scaled(445, 1.5), 668);
});
test('qtyText uses ½', () => {
  assert.deepEqual([0.5, 1, 1.5, 2, 2.5].map(qtyText), ['½', '1', '1½', '2', '2½']);
});
