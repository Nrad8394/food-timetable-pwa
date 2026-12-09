import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PROFILE, foodCell } from './helpers.js';
import { defaultState, setCell, addLog, upsertFood, findFood } from '../src/state.js';
import { cellKcal } from '../src/plan.js';
import { makeBackup, readBackup, makePlan, readPlan, applyPlan } from '../src/backup.js';

const WEEK = '2026-12-07';
function source() {
  const s = defaultState();
  s.profile = { ...PROFILE };
  const dish = upsertFood(s, { name: 'Rice + ndengu', kind: 'dish', sizes: [{ name: 'Plate', kcal: 550 }] });
  setCell(s, WEEK, 'breakfast', foodCell(s, 'egg', 'Each'));
  setCell(s, WEEK, 'supper', { type: 'food', foodId: dish.id, sizeIdx: 0, name: dish.name, kcal: 550 });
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
  assert.deepEqual(p.days[0].supper, { type: 'food', name: 'Rice + ndengu', sizeName: 'Plate', kcal: 550 });
  assert.equal(p.days[0].lunch, null, 'stored cells only, not the work default');
  assert.deepEqual(p.dishes, [{ name: 'Rice + ndengu', kcal: 550 }]);
});
test('applyPlan supper only', () => {
  const plan = readPlan(makePlan(source(), WEEK));
  const mine = defaultState();
  const { added } = applyPlan(mine, plan, ['supper']);
  assert.equal(added, 1);
  const cell = mine.plans[WEEK].supper;
  assert.equal(findFood(mine, cell.foodId).name, 'Rice + ndengu');
  assert.equal(cellKcal(mine, cell), 550);
  assert.equal(mine.plans[WEEK].breakfast, undefined);
});
test('applyPlan keeps my kcal for a matching dish', () => {
  const plan = readPlan(makePlan(source(), WEEK));
  const mine = defaultState();
  const my = upsertFood(mine, { name: 'rice + ndengu ', kind: 'dish', sizes: [{ name: 'Plate', kcal: 480 }] });
  const { added } = applyPlan(mine, plan, ['supper']);
  assert.equal(added, 0);
  assert.equal(mine.plans[WEEK].supper.foodId, my.id);
  assert.equal(cellKcal(mine, mine.plans[WEEK].supper), 480);
});
test('applyPlan matches builtin food and size', () => {
  const plan = readPlan(makePlan(source(), WEEK));
  const mine = defaultState();
  applyPlan(mine, plan, ['breakfast']);
  assert.equal(mine.plans[WEEK].breakfast.foodId, 'egg');
});
test('null in file keeps mine', () => {
  const plan = readPlan(makePlan(source(), WEEK));
  const mine = defaultState();
  setCell(mine, '2026-12-08', 'supper', { type: 'none' });
  applyPlan(mine, plan, ['supper']);
  assert.deepEqual(mine.plans['2026-12-08'].supper, { type: 'none' });
});
