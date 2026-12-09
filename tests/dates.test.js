import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dateKey, parseKey, addDays, weekStart, weekdayIso, nowTime, timeToMin } from '../src/dates.js';

test('dateKey uses local date after midnight', () =>
  assert.equal(dateKey(new Date(2026, 11, 9, 0, 30)), '2026-12-09'));
test('parseKey gives local midnight', () => {
  const d = parseKey('2026-12-09');
  assert.deepEqual([d.getFullYear(), d.getMonth(), d.getDate(), d.getHours()], [2026, 11, 9, 0]);
});
test('addDays crosses month and year', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2026-03-01', -1), '2026-02-28');
});
test('weekStart returns Monday, Sunday belongs to previous Monday', () => {
  assert.equal(weekStart('2026-12-09'), '2026-12-07');
  assert.equal(weekStart('2026-12-13'), '2026-12-07');
  assert.equal(weekStart('2026-12-07'), '2026-12-07');
});
test('weekdayIso', () => { assert.equal(weekdayIso('2026-12-07'), 1); assert.equal(weekdayIso('2026-12-13'), 7); });
test('times', () => { assert.equal(timeToMin('19:30'), 1170); assert.equal(nowTime(new Date(2026, 0, 1, 7, 5)), '07:05'); });
