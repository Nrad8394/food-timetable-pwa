import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PROFILE, foodCell } from './helpers.js';
import { defaultState, setCell, addLog, setDone } from '../src/state.js';
import { slotStatus, daySummary, defaultSlot, previewLeft, suggestFit, formatLeft, tickMeal } from '../src/day.js';

const TODAY = '2026-12-09';
function setup() {
  const s = defaultState();
  s.profile = { ...PROFILE };
  setCell(s, TODAY, 'supper', foodCell(s, 'githeri'));
  return s;
}
const log = (s, o) => addLog(s, { date: TODAY, time: '12:00', slot: 'other', foodId: null, name: 'X', sizeName: 'Each', kcal: 0, ml: 0, ...o });

test('nothing eaten', () => {
  const d = daySummary(setup(), TODAY, TODAY);
  assert.equal(d.target, 1950);
  assert.deepEqual(d.saved, { breakfast: 0, lunch: 600, supper: 550 });
  assert.equal(d.left, 800);
});
test("logging to lunch shrinks lunch's saving", () => {
  const s = setup();
  log(s, { slot: 'lunch', kcal: 400 });
  const d = daySummary(s, TODAY, TODAY);
  assert.equal(d.saved.lunch, 200);
  assert.equal(d.left, 800);
  assert.equal(slotStatus(s, TODAY, 'lunch', TODAY).loggedKcal, 400);
});
test('done releases the rest', () => {
  const s = setup();
  log(s, { slot: 'lunch', kcal: 400 });
  setDone(s, TODAY, 'lunch', true);
  const d = daySummary(s, TODAY, TODAY);
  assert.equal(d.saved.lunch, 0);
  assert.equal(d.left, 1000);
});
test("other items don't touch meal savings", () => {
  const s = setup();
  log(s, { slot: 'other', kcal: 210, foodId: 'soda', ml: 500 });
  const d = daySummary(s, TODAY, TODAY);
  assert.equal(d.left, 590);
  assert.equal(d.saved.lunch, 600);
});
test('past days save nothing', () => {
  const s = setup();
  setCell(s, '2026-12-08', 'supper', foodCell(s, 'githeri'));
  assert.equal(daySummary(s, '2026-12-08', TODAY).savedTotal, 0);
});
test('defaultSlot', () => {
  const s = setup();
  assert.equal(defaultSlot(s, TODAY, '12:15'), 'lunch');
  assert.equal(defaultSlot(s, TODAY, '11:00'), 'other');
  assert.equal(defaultSlot(s, TODAY, '19:00'), 'supper');
  assert.equal(defaultSlot(s, TODAY, '07:30'), 'breakfast');
  setDone(s, TODAY, 'lunch', true);
  assert.equal(defaultSlot(s, TODAY, '12:15'), 'other');
});
test('water', () => {
  const s = setup();
  log(s, { foodId: 'water', kcal: 0, ml: 250 });
  log(s, { foodId: 'lala-plain', kcal: 335, ml: 500 });
  log(s, { foodId: 'beer', kcal: 210, ml: 500 });
  const d = daySummary(s, TODAY, TODAY);
  assert.equal(d.waterMl, 750);
  assert.equal(d.plainWaterMl, 250);
  assert.equal(d.waterTargetMl, 2500);
});
test('previewLeft does not mutate', () => {
  const s = setup();
  assert.equal(previewLeft(s, TODAY, TODAY, { slot: 'other', kcal: 250 }), 550);
  assert.equal(previewLeft(s, TODAY, TODAY, { slot: 'lunch', kcal: 250 }), 800);
  assert.equal(s.log.length, 0);
});
test('suggestFit', () => {
  const s = setup();
  const pick = suggestFit(s, 100);
  assert.ok(pick);
  assert.ok(pick.food.sizes[pick.sizeIdx].kcal <= 100);
  assert.notEqual(pick.food.id, 'water');
  assert.equal(suggestFit(s, 0), null);
  assert.equal(suggestFit(s, -50), null);
});
test('suggestFit skips hidden foods', () => {
  const s = setup();
  for (const f of s.foods) f.hidden = f.id !== 'orange';
  assert.equal(suggestFit(s, 100).food.id, 'orange');
});
test('formatLeft negative', () => {
  assert.equal(formatLeft(-200), 'Over by 200');
  assert.equal(formatLeft(1350), '1,350 left');
  assert.equal(formatLeft(0), '0 left');
});
test('tickMeal logs planned and marks done', () => {
  const s = setup();
  const e = tickMeal(s, TODAY, 'supper', '19:40');
  assert.equal(e.kcal, 550);
  assert.equal(e.foodId, 'githeri');
  assert.equal(e.slot, 'supper');
  assert.equal(s.done[TODAY].supper, true);
  const w = tickMeal(s, TODAY, 'lunch', '13:05');
  assert.equal(w.name, 'Work lunch');
  assert.equal(w.kcal, 600);
  assert.equal(daySummary(s, TODAY, TODAY).left, 1950 - 1150);
});
