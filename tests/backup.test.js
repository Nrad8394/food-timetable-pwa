import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PROFILE, foodCell, mealCell, v1State } from './helpers.js';
import { defaultState, setCell, addLog, upsertFood, findFood } from '../src/state.js';
import { cellKcal } from '../src/plan.js';
import { makeBackup, readBackup, makePlan, readPlan, applyPlan, PLAN_TYPE } from '../src/backup.js';

const WEEK = '2026-12-07';
function source() {
  const s = defaultState();
  s.profile = { ...PROFILE };
  const dish = upsertFood(s, { name: 'Rice + ndengu', kind: 'dish', sizes: [{ name: 'Plate', kcal: 550 }] });
  setCell(s, WEEK, 'breakfast', foodCell(s, 'egg', 'Each'));
  setCell(s, WEEK, 'supper', { type: 'meal', items: [{ foodId: dish.id, sizeIdx: 0, sizeName: 'Plate', name: dish.name, kcal: 550 }, ...mealCell(s, ['sukuma']).items] });
  return s;
}

test('backup round trip', () => {
  const s = source();
  addLog(s, { date: WEEK, time: '08:00', slot: 'breakfast', foodId: 'egg', name: 'Boiled egg', sizeName: 'Each', kcal: 65, ml: 0 });
  assert.deepEqual(readBackup(makeBackup(s, new Date(2026, 11, 9))), s);
});
test('readBackup rejects plan file', () =>
  assert.throws(() => readBackup(makePlan(source(), WEEK)), { message: 'This is a plan file, not a backup.' }));
test('readPlan rejects backup', () =>
  assert.throws(() => readPlan(makeBackup(source(), new Date())), { message: 'This is a backup, not a plan.' }));
test('both reject garbage', () => {
  for (const bad of ['hello', '{}', '[]', 'null']) {
    assert.throws(() => readBackup(bad), { message: 'This file is not a Food Timetable backup.' }, bad);
    assert.throws(() => readPlan(bad), { message: 'This file is not a Food Timetable plan.' }, bad);
  }
});
test('backup header without state is rejected', () =>
  assert.throws(() => readBackup('{"type":"food-timetable-backup"}'), { message: 'This file is not a Food Timetable backup.' }));
test('plan file content', () => {
  const p = readPlan(makePlan(source(), WEEK));
  assert.equal(p.weekStart, WEEK);
  assert.equal(p.days.length, 7);
  assert.deepEqual(p.days[0].supper, { type: 'meal', items: [{ name: 'Rice + ndengu', sizeName: 'Plate', kcal: 550 }, { name: 'Sukuma wiki', sizeName: 'Normal', kcal: 80 }] });
  assert.equal(JSON.parse(makePlan(source(), WEEK)).version, 2);
  assert.equal(p.days[0].lunch, null, 'stored cells only, not the work default');
  assert.deepEqual(p.dishes, [{ name: 'Rice + ndengu', kcal: 550 }]);
});
test('applyPlan supper only', () => {
  const plan = readPlan(makePlan(source(), WEEK));
  const mine = defaultState();
  const { added } = applyPlan(mine, plan, ['supper']);
  assert.equal(added, 1);
  const cell = mine.plans[WEEK].supper;
  assert.equal(cell.items.length, 2, 'v2 round trip keeps several items per meal');
  assert.equal(findFood(mine, cell.items[0].foodId).name, 'Rice + ndengu');
  assert.equal(cell.items[1].foodId, 'sukuma');
  assert.equal(cellKcal(mine, cell), 630);
  assert.equal(mine.plans[WEEK].breakfast, undefined);
});
test('applyPlan keeps my kcal for a matching dish', () => {
  const plan = readPlan(makePlan(source(), WEEK));
  const mine = defaultState();
  const my = upsertFood(mine, { name: 'rice + ndengu ', kind: 'dish', sizes: [{ name: 'Plate', kcal: 480 }] });
  const { added } = applyPlan(mine, plan, ['supper']);
  assert.equal(added, 0);
  assert.equal(mine.plans[WEEK].supper.items[0].foodId, my.id);
  assert.equal(cellKcal(mine, mine.plans[WEEK].supper), 480 + 80);
});
test('applyPlan matches builtin food and size', () => {
  const plan = readPlan(makePlan(source(), WEEK));
  const mine = defaultState();
  applyPlan(mine, plan, ['breakfast']);
  assert.equal(mine.plans[WEEK].breakfast.items[0].foodId, 'egg');
});
test('null in file keeps mine', () => {
  const plan = readPlan(makePlan(source(), WEEK));
  const mine = defaultState();
  setCell(mine, '2026-12-08', 'supper', { type: 'none' });
  applyPlan(mine, plan, ['supper']);
  assert.deepEqual(mine.plans['2026-12-08'].supper, { type: 'none' });
});

const V1_PLAN = JSON.stringify({ type: 'food-timetable-plan', version: 1, weekStart: WEEK,
  days: [{ breakfast: null, lunch: { type: 'work' }, supper: { type: 'food', name: 'Githeri', sizeName: 'Normal', kcal: 999 } }, {}, {}, {}, {}, {}, { supper: { type: 'none' } }],
  dishes: [] });
test('v1 plan file from the old app imports as one-item meals', () => {
  const plan = readPlan(V1_PLAN);
  assert.deepEqual(plan.days[0].supper, { type: 'meal', items: [{ name: 'Githeri', sizeName: 'Normal', kcal: 999 }] });
  const mine = defaultState();
  applyPlan(mine, plan, ['lunch', 'supper']);
  const cell = mine.plans[WEEK].supper;
  assert.equal(cell.items.length, 1);
  assert.equal(cellKcal(mine, cell), 550, 'my own kcal, not the file');
  assert.deepEqual(mine.plans[WEEK].lunch, { type: 'work' });
  assert.deepEqual(mine.plans['2026-12-13'].supper, { type: 'none' });
});
test('malformed plan items are rejected before anything changes', () => {
  const NOT = { message: 'This file is not a Food Timetable plan.' };
  const good = JSON.parse(makePlan(source(), WEEK));
  const bad = [
    { ...good, dishes: [null] },
    { ...good, days: good.days.map((d, i) => i ? d : { ...d, supper: { type: 'meal', items: [{ kcal: 5 }] } }) },
    { ...good, days: good.days.map((d, i) => i ? d : { ...d, supper: { type: 'meal', items: null } }) },
    { ...good, days: good.days.map((d, i) => i ? d : { ...d, supper: 'ugali' }) },
    { ...good, weekStart: '2026-12-09' },
  ];
  for (const b of bad) assert.throws(() => readPlan(JSON.stringify(b)), NOT, JSON.stringify(b).slice(0, 80));
});
test('v1 backup restores into v2 state', () => {
  const text = JSON.stringify({ type: 'food-timetable-backup', version: 1, exportedAt: '2026-12-01T10:00:00.000Z', state: v1State() });
  const s = readBackup(text);
  assert.equal(s.version, 2);
  assert.equal(s.plans['2026-12-09'].supper.type, 'meal');
  assert.equal(s.settings.trackCalories, true);
  assert.equal(JSON.parse(makeBackup(s, new Date())).version, 2);
});

test('plan files carry qty only when it is not 1, with one-portion kcal', () => {
  const s = defaultState();
  const cell = mealCell(s, ['chapati'], ['sukuma']);
  cell.items[0].qty = 2;
  setCell(s, WEEK, 'supper', cell);
  const p = JSON.parse(makePlan(s, WEEK));
  assert.deepEqual(p.days[0].supper.items, [
    { name: 'Chapati', sizeName: 'Each', kcal: 340, qty: 2 },
    { name: 'Sukuma wiki', sizeName: 'Normal', kcal: 80 },
  ]);
});
test('applyPlan keeps qty; bad qty is clamped or dropped', () => {
  const file = JSON.stringify({ type: PLAN_TYPE, version: 2, weekStart: WEEK, dishes: [], days: [
    { supper: { type: 'meal', items: [{ name: 'Chapati', sizeName: 'Each', kcal: 340, qty: 2 }, { name: 'Ugali', sizeName: 'Normal', kcal: 445, qty: 'abc' }, { name: 'Rice, plain', sizeName: 'Normal', kcal: 300, qty: 99 }] } },
    {}, {}, {}, {}, {}, {}] });
  const mine = defaultState();
  applyPlan(mine, readPlan(file), ['supper']);
  assert.deepEqual(mine.plans[WEEK].supper.items.map(it => it.qty ?? 1), [2, 1, 10]);
  assert.equal(cellKcal(mine, mine.plans[WEEK].supper), 680 + 445 + 3000);
});
