import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mealCell } from './helpers.js';
import { defaultState, addLog, setCell, findFood, setFoodHidden } from '../src/state.js';
import { addDays } from '../src/dates.js';
import {
  addFood, itemKcal, itemMl, itemFromFood, setQty, setSize, setTotalKcal, loadPlate, savePlate, savePlanPlate,
  quickFills, usualFoods, tileFoods, plateModeFor, finishPlate, saveLabel,
} from '../src/plate.js';

const TODAY = '2026-12-10'; // a Thursday, a work day

test('addFood adds one, then counts up the same food', () => {
  const s = defaultState(); const ugali = findFood(s, 'ugali');
  let p = addFood([], ugali); p = addFood(p, ugali);
  assert.deepEqual(p.map(i => [i.name, i.sizeName, i.qty]), [['Ugali', 'Normal', 2]]);
  assert.equal(itemKcal(p[0]), 890);
});
test('hand-set kcal scales with qty', () => {
  const s = defaultState();
  let it = setTotalKcal(itemFromFood(findFood(s, 'ugali')), 500);
  it = setQty(it, 2);
  assert.equal(itemKcal(it), 1000);
});
test('setSize takes the size values; ml scales with qty', () => {
  const s = defaultState(); const soda = findFood(s, 'soda');
  const it = setQty(setSize(itemFromFood(soda), soda, 1), 2);
  assert.deepEqual([it.sizeName, itemKcal(it), itemMl(it)], ['500 ml', 430, 1000]);
});
test('loadPlate in log mode loads the meal and its ids, never water', () => {
  const s = defaultState();
  const a = addLog(s, { date: TODAY, time: '19:30', slot: 'supper', foodId: 'chapati', name: 'Chapati', sizeName: 'Each', kcal: 680, ml: 0, qty: 2 });
  addLog(s, { date: TODAY, time: '19:40', slot: 'supper', foodId: 'water', name: 'Water', sizeName: 'Glass', kcal: 0, ml: 250 });
  const { items, replaceIds } = loadPlate(s, { date: TODAY, slot: 'supper', mode: 'log', todayKey: TODAY });
  assert.deepEqual(replaceIds, [a.id]);
  assert.deepEqual([items[0].qty, items[0].unitKcal], [2, 340]);
});
test('loadPlate for a snack starts empty', () => {
  const s = defaultState();
  addLog(s, { date: TODAY, time: '16:00', slot: 'other', foodId: 'soda', name: 'Soda', sizeName: '300 ml', kcal: 130, ml: 300 });
  assert.deepEqual(loadPlate(s, { date: TODAY, slot: 'other', mode: 'log', todayKey: TODAY }), { items: [], replaceIds: [] });
});
test('a deleted food and a foodless entry load and save back unchanged', () => {
  const s = defaultState();
  addLog(s, { date: TODAY, time: '13:00', slot: 'lunch', foodId: 'gone', name: 'Old dish', sizeName: 'Plate', kcal: 500, ml: 0 });
  addLog(s, { date: TODAY, time: '13:00', slot: 'lunch', foodId: null, name: 'Cake', sizeName: '', kcal: null, ml: 0 });
  const { items, replaceIds } = loadPlate(s, { date: TODAY, slot: 'lunch', mode: 'log', todayKey: TODAY });
  savePlate(s, { date: TODAY, slot: 'lunch', time: '13:00', items, replaceIds });
  assert.deepEqual(s.log.map(e => [e.name, e.kcal, e.sizeName]), [['Old dish', 500, 'Plate'], ['Cake', null, '']]);
  assert.ok(s.log.every(e => !('qty' in e)));
});
test('a logged work lunch loads as a work sticker', () => {
  const s = defaultState();
  addLog(s, { date: TODAY, time: '13:00', slot: 'lunch', foodId: null, name: 'Work lunch', sizeName: '', kcal: 600, ml: 0 });
  const { items } = loadPlate(s, { date: TODAY, slot: 'lunch', mode: 'log', todayKey: TODAY });
  assert.equal(items[0].work, true);
});
test('saving after switching the meal pill moves the meal', () => {
  const s = defaultState();
  addLog(s, { date: TODAY, time: '13:00', slot: 'lunch', foodId: 'ugali', name: 'Ugali', sizeName: 'Normal', kcal: 445, ml: 0 });
  const { items, replaceIds } = loadPlate(s, { date: TODAY, slot: 'lunch', mode: 'log', todayKey: TODAY });
  savePlate(s, { date: TODAY, slot: 'supper', time: '19:30', items, replaceIds });
  assert.deepEqual(s.log.map(e => [e.slot, e.time]), [['supper', '19:30']]);
});
test('savePlate writes totals and qty only when not 1', () => {
  const s = defaultState();
  const items = addFood(addFood([], findFood(s, 'chapati')), findFood(s, 'chapati'));
  const [e] = savePlate(s, { date: TODAY, slot: 'supper', time: '19:30', items, replaceIds: [] });
  assert.deepEqual([e.kcal, e.qty, e.foodId], [680, 2, 'chapati']);
});
test('savePlanPlate moves a planned meal and clears a workday lunch to empty', () => {
  const s = defaultState();
  setCell(s, TODAY, 'lunch', mealCell(s, ['ugali']));
  const { items } = loadPlate(s, { date: TODAY, slot: 'lunch', mode: 'plan', todayKey: TODAY });
  savePlanPlate(s, { date: TODAY, slot: 'supper', fromSlot: 'lunch', items });
  assert.deepEqual(s.plans[TODAY].lunch, { type: 'empty' });
  assert.equal(s.plans[TODAY].supper.items[0].name, 'Ugali');
});
test('savePlanPlate keeps qty and a foodless item', () => {
  const s = defaultState();
  const items = [setQty(itemFromFood(findFood(s, 'chapati')), 2), { foodId: null, sizeIdx: 0, sizeName: '', name: 'Cake', unitKcal: 200, unitMl: 0, qty: 1 }];
  savePlanPlate(s, { date: TODAY, slot: 'supper', items });
  assert.deepEqual(s.plans[TODAY].supper.items.map(it => [it.name, it.kcal, it.qty ?? 1]), [['Chapati', 340, 2], ['Cake', 200, 1]]);
  savePlanPlate(s, { date: TODAY, slot: 'supper', items: [] });
  assert.equal(s.plans[TODAY], undefined);
});
test('quickFills: work lunch reads At work; last same weekday, else yesterday', () => {
  const s = defaultState();
  assert.deepEqual(quickFills(s, { date: TODAY, slot: 'lunch', mode: 'log', todayKey: TODAY }).map(f => [f.id, f.title, f.items[0]?.name]),
    [['planned', 'At work', 'Work lunch']]);
  addLog(s, { date: addDays(TODAY, -1), time: '19:30', slot: 'supper', foodId: 'rice', name: 'Rice, plain', sizeName: 'Normal', kcal: 300, ml: 0 });
  assert.deepEqual(quickFills(s, { date: TODAY, slot: 'supper', mode: 'log', todayKey: TODAY }).map(f => f.title), ['Yesterday']);
  addLog(s, { date: addDays(TODAY, -7), time: '19:30', slot: 'supper', foodId: 'pilau', name: 'Pilau', sizeName: 'Normal', kcal: 640, ml: 0 });
  assert.deepEqual(quickFills(s, { date: TODAY, slot: 'supper', mode: 'log', todayKey: TODAY }).map(f => f.title), ['Last Thursday']);
  assert.deepEqual(quickFills(s, { date: TODAY, slot: 'other', mode: 'log', todayKey: TODAY }), []);
});
test('quickFills: As planned in log mode only', () => {
  const s = defaultState();
  setCell(s, TODAY, 'supper', mealCell(s, ['ugali'], ['sukuma']));
  assert.deepEqual(quickFills(s, { date: TODAY, slot: 'supper', mode: 'log', todayKey: TODAY }).map(f => [f.title, f.items.length]), [['As planned', 2]]);
  assert.deepEqual(quickFills(s, { date: TODAY, slot: 'supper', mode: 'plan', todayKey: TODAY }), []);
});
test('usualFoods: most logged first, padded, no water or hidden foods', () => {
  const s = defaultState();
  setFoodHidden(s, 'ugali', true);
  for (const id of ['pilau', 'pilau', 'water', 'ugali']) addLog(s, { date: TODAY, time: '19:30', slot: 'supper', foodId: id, name: id, sizeName: '', kcal: 0, ml: 0 });
  assert.deepEqual(usualFoods(s, 'supper').map(f => f.id),
    ['pilau', 'rice', 'chapati', 'sukuma', 'beans', 'beef-stew', 'chicken-stew']); // padded from DEFAULT_USUAL, up to 8
});
test('tileFoods: by category, or by search across all; no water or hidden', () => {
  const s = defaultState();
  setFoodHidden(s, 'soda', true);
  const drinks = tileFoods(s, { cat: 'drink' }).map(f => f.id);
  assert.ok(drinks.includes('juice') && !drinks.includes('soda') && !drinks.includes('water'));
  assert.deepEqual(tileFoods(s, { cat: 'drink', query: 'CHAP' }).map(f => f.id), ['chapati', 'chapati-home']);
});
test('plateModeFor: future days plan, today and past log', () => {
  assert.deepEqual(['2026-12-11', TODAY, '2026-12-09'].map(d => plateModeFor(d, TODAY)), ['plan', 'log', 'log']);
});

test('finishPlate: an emptied plate clears the meal it came from, not the pill now chosen (log)', () => {
  const s = defaultState();
  addLog(s, { date: TODAY, time: '19:30', slot: 'supper', foodId: 'ugali', name: 'Ugali', sizeName: 'Normal', kcal: 445, ml: 0 });
  addLog(s, { date: TODAY, time: '13:00', slot: 'lunch', foodId: 'rice', name: 'Rice, plain', sizeName: 'Normal', kcal: 300, ml: 0 });
  const { replaceIds } = loadPlate(s, { date: TODAY, slot: 'supper', mode: 'log', todayKey: TODAY });
  finishPlate(s, { mode: 'log', date: TODAY, slot: 'lunch', startSlot: 'supper', time: '13:00', items: [], replaceIds });
  assert.deepEqual(s.log.map(e => e.slot), ['lunch']);
});
test('finishPlate: an emptied plan plate clears only the meal it came from', () => {
  const s = defaultState();
  setCell(s, '2026-12-11', 'supper', mealCell(s, ['ugali']));
  setCell(s, '2026-12-11', 'lunch', mealCell(s, ['rice']));
  finishPlate(s, { mode: 'plan', date: '2026-12-11', slot: 'lunch', startSlot: 'supper', items: [] });
  assert.equal(s.plans['2026-12-11'].supper, undefined);
  assert.equal(s.plans['2026-12-11'].lunch.items[0].foodId, 'rice');
});
test('finishPlate: a full plate saves to the chosen meal and moves it from where it came', () => {
  const s = defaultState();
  setCell(s, '2026-12-11', 'supper', mealCell(s, ['ugali']));
  const { items } = loadPlate(s, { date: '2026-12-11', slot: 'supper', mode: 'plan', todayKey: TODAY });
  finishPlate(s, { mode: 'plan', date: '2026-12-11', slot: 'lunch', startSlot: 'supper', items });
  assert.equal(s.plans['2026-12-11'].supper, undefined);
  assert.equal(s.plans['2026-12-11'].lunch.items[0].foodId, 'ugali');
});
test('saveLabel: names the right meal and disables when there is nothing to do', () => {
  const ugali = { foodId: 'ugali', qty: 1 };
  assert.deepEqual(saveLabel({ mode: 'log', editing: true, hadPlan: false, items: [], slot: 'lunch', startSlot: 'supper' }), { text: 'Clear supper', disabled: false });
  assert.deepEqual(saveLabel({ mode: 'log', editing: true, hadPlan: false, items: [ugali], slot: 'lunch', startSlot: 'supper' }), { text: 'Save lunch', disabled: false });
  assert.deepEqual(saveLabel({ mode: 'log', editing: false, hadPlan: false, items: [ugali], slot: 'supper', startSlot: 'supper' }), { text: 'Add to supper', disabled: false });
  assert.deepEqual(saveLabel({ mode: 'log', editing: false, hadPlan: false, items: [], slot: 'other', startSlot: 'other' }), { text: 'Add snack', disabled: true });
  assert.deepEqual(saveLabel({ mode: 'plan', editing: false, hadPlan: true, items: [], slot: 'lunch', startSlot: 'supper' }), { text: 'Clear supper plan', disabled: false });
  assert.deepEqual(saveLabel({ mode: 'plan', editing: false, hadPlan: false, items: [], slot: 'lunch', startSlot: 'lunch' }), { text: 'Save plan', disabled: true });
});
