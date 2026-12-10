import { test } from 'node:test';
import assert from 'node:assert/strict';
import { foodCell, mealCell } from './helpers.js';
import { defaultState, setCell, addLog, upsertFood, findFood } from '../src/state.js';
import { effectiveCell, cellKcal, cellName, cellItems, addCellItem, removeCellItem, dayPlannedKcal, openSlots, copyWeek, clearWeek, weekPlannedTotal } from '../src/plan.js';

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
  assert.equal(cellKcal(s, { type: 'meal', items: [{ foodId: 'gone', sizeIdx: 1, name: 'X', kcal: 300 }] }), 300);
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
  s.plans['2026-12-14'].supper.items[0].name = 'changed';
  assert.equal(s.plans['2026-12-07'].supper.items[0].name, 'Githeri', 'copy is independent');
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

test('meal cell sums its items', () => {
  const s = defaultState();
  const cell = mealCell(s, ['ugali'], ['beef-stew']);
  assert.equal(cellKcal(s, cell), 840);
  assert.equal(cellName(s, cell), 'Ugali, Beef stew');
});
test('cell follows edited food name and kcal, and falls back to the snapshot when the food is gone', () => {
  const s = defaultState();
  const cell = mealCell(s, ['ugali'], ['beef-stew']);
  const u = findFood(s, 'ugali');
  upsertFood(s, { ...u, name: 'Ugali (white)', sizes: u.sizes.map(x => x.name === 'Normal' ? { ...x, kcal: 500 } : x) });
  s.foods = s.foods.filter(f => f.id !== 'beef-stew');
  assert.deepEqual(cellItems(s, cell).map(i => [i.name, i.kcal]), [['Ugali (white)', 500], ['Beef stew', 395]]);
});
test('addCellItem on a workday lunch replaces Work', () => {
  const s = defaultState();
  addCellItem(s, '2026-12-09', 'lunch', mealCell(s, ['ugali']).items[0]);
  const c = effectiveCell(s, '2026-12-09', 'lunch');
  assert.equal(c.type, 'meal');
  assert.equal(c.items.length, 1);
  addCellItem(s, '2026-12-09', 'lunch', mealCell(s, ['sukuma']).items[0]);
  assert.equal(effectiveCell(s, '2026-12-09', 'lunch').items.length, 2);
});
test('removing the last item of a workday lunch leaves it empty, not Work', () => {
  const s = defaultState();
  addCellItem(s, '2026-12-09', 'lunch', mealCell(s, ['ugali']).items[0]);
  removeCellItem(s, '2026-12-09', 'lunch', 0);
  assert.equal(effectiveCell(s, '2026-12-09', 'lunch'), null);
  addCellItem(s, '2026-12-12', 'supper', mealCell(s, ['ugali']).items[0]);
  removeCellItem(s, '2026-12-12', 'supper', 0);
  assert.equal(s.plans['2026-12-12'], undefined, 'a non-work slot is simply cleared');
});
test('item keeps its size by name when a smaller size is removed from the food', () => {
  const s = defaultState();
  const cell = mealCell(s, ['ugali']);
  const u = findFood(s, 'ugali');
  upsertFood(s, { ...u, sizes: u.sizes.slice(1) });
  assert.equal(cellKcal(s, cell), 445);
});
test('a meal with no items counts as not planned', () => {
  const s = defaultState();
  setCell(s, '2026-12-12', 'supper', { type: 'meal', items: [] });
  assert.equal(effectiveCell(s, '2026-12-12', 'supper'), null);
});

test('cellItems scales kcal and ml by qty and keeps the unit kcal', () => {
  const s = defaultState();
  const cell = { type: 'meal', items: [{ ...mealCell(s, ['chapati']).items[0], qty: 2 }, { ...mealCell(s, ['soda', '300 ml']).items[0], qty: 1.5 }] };
  const [c, soda] = cellItems(s, cell);
  assert.deepEqual([c.kcal, c.unitKcal, c.qty], [680, 340, 2]);
  assert.deepEqual([soda.kcal, soda.ml, soda.qty], [195, 450, 1.5]);
  assert.equal(cellKcal(s, cell), 875);
});
test('cellItems without qty means one portion', () => {
  const s = defaultState();
  const [u] = cellItems(s, mealCell(s, ['ugali']));
  assert.deepEqual([u.kcal, u.unitKcal, u.qty], [445, 445, 1]);
});
test('cellItems scales a foodless snapshot item', () => {
  const s = defaultState();
  const [x] = cellItems(s, { type: 'meal', items: [{ foodId: null, name: 'Cake', sizeName: '', kcal: 200, qty: 2 }] });
  assert.deepEqual([x.name, x.kcal, x.unitKcal], ['Cake', 400, 200]);
});
