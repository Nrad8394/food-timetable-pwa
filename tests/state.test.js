import { test } from 'node:test';
import assert from 'node:assert/strict';
import { memStorage, v1State } from './helpers.js';
import {
  defaultState, load, save, STORAGE_KEY, addLog, updateLog, deleteLog, entriesFor,
  setCell, findFood, upsertFood, setFoodHidden, deleteFood, normalize, caloriesOn, kcalOf,
} from '../src/state.js';

const entry = (o = {}) => ({ date: '2026-12-09', time: '12:00', slot: 'other', foodId: 'ugali', name: 'Ugali', sizeName: 'Normal', kcal: 445, ml: 0, ...o });

test('load returns defaults when empty', () => {
  const s = load(memStorage());
  assert.equal(s.profile, null);
  assert.equal(s.settings.workLunchKcal, 600);
  assert.deepEqual(s.settings.mealTimes, { breakfast: '07:00', lunch: '13:00', supper: '19:30' });
  assert.deepEqual(s.settings.workDays, [1, 2, 3, 4, 5]);
  assert.ok(findFood(s, 'ugali'));
});
test('round trip', () => {
  const st = memStorage();
  const s = defaultState();
  addLog(s, entry());
  assert.equal(save(s, st), true);
  assert.deepEqual(load(st), s);
});
test('corrupt JSON is kept aside', () => {
  const st = memStorage({ [STORAGE_KEY]: '{bad' });
  const s = load(st);
  const key = Object.keys(st.data).find(k => k.startsWith('food-timetable:corrupt-'));
  assert.ok(key);
  assert.equal(st.data[key], '{bad');
  assert.equal(s.profile, null);
});
test('missing top-level keys are filled from defaults', () => {
  const st = memStorage({ [STORAGE_KEY]: JSON.stringify({ version: 1, profile: null, log: [] }) });
  const s = load(st);
  assert.deepEqual(s.plans, {});
  assert.ok(s.foods.length > 30);
});
test('save returns false when storage throws', () => {
  const st = { getItem: () => null, setItem: () => { throw new Error('QuotaExceeded'); } };
  assert.equal(save(defaultState(), st), false);
});
test('editing a food does not change past log entries', () => {
  const s = defaultState();
  const e = addLog(s, entry());
  const ugali = findFood(s, 'ugali');
  upsertFood(s, { ...ugali, sizes: ugali.sizes.map(x => x.name === 'Normal' ? { ...x, kcal: 500 } : x) });
  assert.equal(findFood(s, 'ugali').sizes[1].kcal, 500);
  assert.equal(s.log.find(x => x.id === e.id).kcal, 445);
});
test('addLog / updateLog / deleteLog', () => {
  const s = defaultState();
  const e = addLog(s, entry());
  assert.ok(e.id);
  updateLog(s, e.id, { kcal: 300 });
  assert.equal(s.log[0].kcal, 300);
  deleteLog(s, e.id);
  assert.equal(s.log.length, 0);
});
test('entriesFor sorts by time', () => {
  const s = defaultState();
  addLog(s, entry({ time: '19:00' }));
  addLog(s, entry({ time: '07:30' }));
  addLog(s, entry({ date: '2026-12-10', time: '08:00' }));
  assert.deepEqual(entriesFor(s, '2026-12-09').map(e => e.time), ['07:30', '19:00']);
});
test('setCell', () => {
  const s = defaultState();
  setCell(s, '2026-12-09', 'supper', { type: 'none' });
  assert.deepEqual(s.plans['2026-12-09'].supper, { type: 'none' });
  setCell(s, '2026-12-09', 'supper', null);
  assert.equal(s.plans['2026-12-09']?.supper, undefined);
});
test('v1 state converts: food cell → one-item meal, done dropped, calories on, water target moved', () => {
  const s = normalize(v1State());
  assert.equal(s.version, 2);
  assert.deepEqual(s.plans['2026-12-09'].supper, { type: 'meal', items: [{ foodId: 'githeri', sizeIdx: 1, name: 'Githeri', kcal: 550 }] });
  assert.deepEqual(s.plans['2026-12-09'].lunch, { type: 'work' });
  assert.equal(s.done, undefined);
  assert.equal(s.settings.trackCalories, true);
  assert.equal(s.settings.waterTargetMl, 3000);
  assert.equal(s.log.length, 1);
  assert.equal(s.profile.weightKg, 82);
});
test('normalize is safe to run twice', () => {
  const once = normalize(v1State());
  assert.deepEqual(normalize(JSON.parse(JSON.stringify(once))), once);
});
test('v1 state without a profile converts with calories off', () => {
  const raw = v1State(); raw.profile = null;
  assert.equal(normalize(raw).settings.trackCalories, false);
});
test('new state has calories off and no done', () => {
  const s = defaultState();
  assert.equal(s.settings.trackCalories, false);
  assert.equal(caloriesOn(s), false);
  assert.equal('done' in s, false);
});
test('kcalOf treats null as 0', () => {
  assert.equal(kcalOf({ kcal: null }), 0);
  assert.equal(kcalOf(null), 0);
  assert.equal(kcalOf(120), 120);
  assert.equal(kcalOf({ kcal: 445 }), 445);
});
test('upsertFood adds an id to new foods; hide works', () => {
  const s = defaultState();
  const f = upsertFood(s, { name: 'Rice + ndengu', kind: 'dish', sizes: [{ name: 'Plate', kcal: 550 }] });
  assert.ok(f.id);
  assert.equal(findFood(s, f.id).name, 'Rice + ndengu');
  setFoodHidden(s, 'chips', true);
  assert.equal(findFood(s, 'chips').hidden, true);
});
test('deleteFood refuses builtin', () => {
  const s = defaultState();
  deleteFood(s, 'ugali');
  assert.ok(findFood(s, 'ugali'));
  const f = upsertFood(s, { name: 'X', kind: 'food', sizes: [{ name: 'Each', kcal: 1 }] });
  deleteFood(s, f.id);
  assert.equal(findFood(s, f.id), undefined);
});

test('normalize gives saved built-ins their category and icon, keeping a chosen category', () => {
  const s = defaultState();
  for (const f of s.foods) { delete f.cat; delete f.icon; }
  s.foods.find(f => f.id === 'chips').cat = 'snack';
  const n = normalize(JSON.parse(JSON.stringify(s)));
  assert.equal(n.foods.find(f => f.id === 'ugali').cat, 'starch');
  assert.equal(n.foods.find(f => f.id === 'ugali').icon, 'wheat');
  assert.equal(n.foods.find(f => f.id === 'chips').cat, 'snack');
});
