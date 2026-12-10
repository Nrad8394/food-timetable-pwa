import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PROFILE, foodCell } from './helpers.js';
import { defaultState, setCell, addLog } from '../src/state.js';
import { weekSummary, mealMarks } from '../src/week.js';

const WEEK = '2026-12-07';
const TODAY = '2026-12-09';
function setup() {
  const s = defaultState();
  s.profile = { ...PROFILE };
  setCell(s, TODAY, 'supper', foodCell(s, 'githeri'));
  return s;
}

test('kinds', () => {
  const w = weekSummary(setup(), WEEK, TODAY);
  assert.deepEqual(w.days.map(d => d.kind), ['past', 'past', 'today', 'future', 'future', 'future', 'future']);
  assert.equal(w.weeklyTarget, 13650);
});
test('today total = eaten + saved', () => {
  const w = weekSummary(setup(), WEEK, TODAY);
  assert.equal(w.days[2].total, 1150);
  assert.equal(w.days[2].diff, 800);
});
test('future days use plan, open slots counted', () => {
  const w = weekSummary(setup(), WEEK, TODAY);
  const thu = w.days[3], sat = w.days[5];
  assert.equal(sat.total, 0);
  assert.equal(sat.openSlots, 3);
  assert.equal(thu.total, 600);
  assert.equal(thu.openSlots, 2);
});
test('past days use what was eaten', () => {
  const s = setup();
  addLog(s, { date: '2026-12-08', time: '13:00', slot: 'lunch', foodId: null, name: 'X', sizeName: '', kcal: 900, ml: 0 });
  const w = weekSummary(s, WEEK, TODAY);
  assert.equal(w.days[1].total, 900);
  assert.equal(w.days[1].diff, 1050);
});
test('week under ignores future days', () => {
  const s = setup();
  for (const d of ['2026-12-10', '2026-12-11']) setCell(s, d, 'supper', foodCell(s, 'githeri'));
  addLog(s, { date: '2026-12-08', time: '13:00', slot: 'lunch', foodId: null, name: 'X', sizeName: '', kcal: 900, ml: 0 });
  const w = weekSummary(s, WEEK, TODAY);
  const [mon, tue, wed] = w.days;
  assert.equal(w.under, 3 * 1950 - (mon.total + tue.total + wed.total));
});
test('a past day with only water counts as no data', () => {
  const s = setup();
  addLog(s, { date: '2026-12-08', time: '09:00', slot: 'other', foodId: 'water', name: 'Water', sizeName: 'Glass', kcal: 0, ml: 250 });
  const w = weekSummary(s, WEEK, TODAY);
  assert.equal(w.days[1].noData, true);
  assert.equal(w.days[1].total, 1950);
});
test('meals planned and eaten per day', () => {
  const s = setup();
  addLog(s, { date: TODAY, time: '07:10', slot: 'breakfast', foodId: 'tea-milk', name: 'Tea', sizeName: 'Cup', kcal: 60, ml: 250 });
  const w = weekSummary(s, WEEK, TODAY);
  assert.equal(w.days[2].mealsEaten, 1);
  assert.equal(w.days[2].mealsPlanned, 2, 'work lunch + supper');
  assert.equal(w.days[5].mealsPlanned, 0);
});
test('over week', () => {
  const base = weekSummary(setup(), WEEK, TODAY).under;
  const s = setup();
  addLog(s, { date: '2026-12-07', time: '13:00', slot: 'other', foodId: null, name: 'Feast', sizeName: '', kcal: 3000, ml: 0 });
  const w = weekSummary(s, WEEK, TODAY);
  assert.equal(w.days[0].diff, -1050);
  // Mon had nothing logged, so the base counted it as on target (1,950).
  assert.equal(w.under, base - (3000 - 1950));
});

test('mealMarks: eaten, planned or none per meal', () => {
  const s = defaultState();
  addLog(s, { date: TODAY, time: '07:00', slot: 'breakfast', foodId: 'egg', name: 'Egg', sizeName: 'Each', kcal: 65, ml: 0 });
  setCell(s, TODAY, 'supper', { type: 'none' });
  assert.deepEqual(mealMarks(s, TODAY, TODAY), ['eaten', 'planned', 'none']);
});
