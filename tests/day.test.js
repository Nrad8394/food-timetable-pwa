import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PROFILE, foodCell, mealCell } from './helpers.js';
import { defaultState, setCell, addLog, deleteLog } from '../src/state.js';
import { slotStatus, daySummary, defaultSlot, previewLeft, suggestFit, formatLeft, eatAsPlanned, kcalText } from '../src/day.js';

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
test('logging food to a meal releases its whole estimate', () => {
  const s = setup();
  log(s, { slot: 'supper', kcal: 300 });
  const st = slotStatus(s, TODAY, 'supper', TODAY);
  assert.equal(st.eaten, true);
  assert.equal(st.loggedKcal, 300);
  assert.equal(daySummary(s, TODAY, TODAY).saved.supper, 0);
});
test("water near a meal doesn't close it", () => {
  const s = setup();
  log(s, { slot: 'lunch', foodId: 'water', kcal: 0, ml: 250 });
  const st = slotStatus(s, TODAY, 'lunch', TODAY);
  assert.equal(st.eaten, false);
  assert.equal(st.entries.length, 0);
  assert.equal(daySummary(s, TODAY, TODAY).saved.lunch, 600);
});
test("deleting the meal's food brings the estimate back", () => {
  const s = setup();
  const e = log(s, { slot: 'supper', kcal: 300 });
  deleteLog(s, e.id);
  assert.equal(daySummary(s, TODAY, TODAY).saved.supper, 550);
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
  log(s, { slot: 'lunch', kcal: 400 });
  assert.equal(defaultSlot(s, TODAY, '12:15'), 'lunch', 'a meal with food still takes more');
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
  assert.equal(previewLeft(s, TODAY, TODAY, { slot: 'lunch', kcal: 250 }), 1150, 'logging to lunch releases its whole estimate');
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
test('eatAsPlanned logs every item at the meal time', () => {
  const s = setup();
  setCell(s, TODAY, 'supper', mealCell(s, ['ugali'], ['beef-stew']));
  const es = eatAsPlanned(s, TODAY, 'supper');
  assert.equal(es.length, 2);
  assert.deepEqual(es.map(e => [e.time, e.slot, e.foodId, e.sizeName, e.kcal]),
    [['19:30', 'supper', 'ugali', 'Normal', 445], ['19:30', 'supper', 'beef-stew', 'Normal', 395]]);
  assert.equal(slotStatus(s, TODAY, 'supper', TODAY).loggedKcal, 840);
});
test('eatAsPlanned on a work lunch logs one Work lunch entry', () => {
  const s = setup();
  const [w, ...rest] = eatAsPlanned(s, TODAY, 'lunch');
  assert.equal(rest.length, 0);
  assert.equal(w.name, 'Work lunch');
  assert.equal(w.kcal, 600);
  assert.equal(w.time, '13:00');
  assert.equal(daySummary(s, TODAY, TODAY).left, 1950 - 1150);
});
test('null kcal entries count as 0', () => {
  const s = setup();
  log(s, { slot: 'other', kcal: null });
  const d = daySummary(s, TODAY, TODAY);
  assert.equal(d.eaten, 0);
  assert.equal(d.left, 800);
  assert.equal(kcalText(null), '?');
  assert.equal(kcalText(1200), '1,200');
});
test('totalText marks unknown kcal with ?', async () => {
  const { totalText } = await import('../src/day.js');
  assert.equal(totalText([445, 395]), '840');
  assert.equal(totalText([445, null]), '445 + ?');
  assert.equal(totalText([null]), '?');
  assert.equal(totalText([]), '0');
});

test('eatAsPlanned carries qty and logs totals', () => {
  const s = defaultState();
  const cell = mealCell(s, ['chapati']);
  cell.items[0].qty = 2;
  setCell(s, TODAY, 'supper', cell);
  const [e] = eatAsPlanned(s, TODAY, 'supper');
  assert.deepEqual([e.kcal, e.qty], [680, 2]);
});
test('eatAsPlanned leaves qty out when it is 1', () => {
  const s = defaultState();
  setCell(s, TODAY, 'supper', mealCell(s, ['ugali']));
  assert.equal('qty' in eatAsPlanned(s, TODAY, 'supper')[0], false);
});
