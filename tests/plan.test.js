import { test } from 'node:test';
import assert from 'node:assert/strict';
import { foodCell } from './helpers.js';
import { defaultState, setCell, addLog, upsertFood, findFood } from '../src/state.js';
import { effectiveCell, cellKcal, dayPlannedKcal, openSlots, copyWeek, clearWeek, weekPlannedTotal } from '../src/plan.js';

test('workday lunch defaults to work', () => {
  const s = defaultState();
  assert.deepEqual(effectiveCell(s, '2026-12-09', 'lunch'), { type: 'work' });
  assert.equal(effectiveCell(s, '2026-12-12', 'lunch'), null);
  assert.equal(effectiveCell(s, '2026-12-09', 'supper'), null);
});
test('explicit empty overrides work default', () => {
  const s = defaultState();
  setCell(s, '2026-12-09', 'lunch', { type: 'empty' });
  assert.equal(effectiveCell(s, '2026-12-09', 'lunch'), null);
});
test('cellKcal by type', () => {
  const s = defaultState();
  assert.equal(cellKcal(s, { type: 'work' }), 600);
  assert.equal(cellKcal(s, { type: 'none' }), 0);
  assert.equal(cellKcal(s, null), 0);
  assert.equal(cellKcal(s, foodCell(s, 'githeri')), 550);
});
test('cellKcal falls back to snapshot when food deleted', () => {
  const s = defaultState();
  assert.equal(cellKcal(s, { type: 'food', foodId: 'gone', sizeIdx: 1, name: 'X', kcal: 300 }), 300);
});
test('cellKcal follows edited food', () => {
  const s = defaultState();
  const cell = foodCell(s, 'ugali');
  const u = findFood(s, 'ugali');
  upsertFood(s, { ...u, sizes: u.sizes.map((x, i) => i === 1 ? { ...x, kcal: 500 } : x) });
  assert.equal(cellKcal(s, cell), 500);
});
test('dayPlannedKcal and openSlots', () => {
  const s = defaultState();
  setCell(s, '2026-12-09', 'supper', foodCell(s, 'githeri'));
  assert.equal(dayPlannedKcal(s, '2026-12-09'), 1150);
  assert.equal(openSlots(s, '2026-12-09'), 1);
  assert.equal(openSlots(s, '2026-12-12'), 3);
  setCell(s, '2026-12-12', 'supper', { type: 'none' });
  assert.equal(openSlots(s, '2026-12-12'), 2);
});
test('copyWeek copies plans not log', () => {
  const s = defaultState();
  setCell(s, '2026-12-07', 'supper', foodCell(s, 'githeri'));
  setCell(s, '2026-12-14', 'breakfast', { type: 'none' });
  addLog(s, { date: '2026-12-07', time: '19:30', slot: 'supper', foodId: 'pilau', name: 'Pilau', sizeName: 'Large', kcal: 850, ml: 0 });
  copyWeek(s, '2026-12-07', '2026-12-14');
  assert.deepEqual(s.plans['2026-12-14'].supper, s.plans['2026-12-07'].supper);
  assert.equal(s.plans['2026-12-14'].breakfast, undefined, 'target week is overwritten');
  assert.equal(s.log.length, 1);
  s.plans['2026-12-14'].supper.name = 'changed';
  assert.equal(s.plans['2026-12-07'].supper.name, 'Githeri', 'copy is independent');
});
test('clearWeek', () => {
  const s = defaultState();
  setCell(s, '2026-12-07', 'supper', foodCell(s, 'githeri'));
  setCell(s, '2026-12-14', 'supper', foodCell(s, 'githeri'));
  clearWeek(s, '2026-12-07');
  assert.equal(s.plans['2026-12-07'], undefined);
  assert.ok(s.plans['2026-12-14']);
});
test('weekPlannedTotal', () => {
  const s = defaultState();
  setCell(s, '2026-12-07', 'supper', foodCell(s, 'githeri'));
  assert.equal(weekPlannedTotal(s, '2026-12-07'), 550 + 5 * 600);
});
