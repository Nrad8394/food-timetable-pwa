import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PROFILE, foodCell } from './helpers.js';
import { defaultState, setCell, deleteLog, updateLog, addLog } from '../src/state.js';
import { followToday } from '../src/dates.js';
import { tickMeal, daySummary } from '../src/day.js';
import { dailyTarget } from '../src/target.js';
import { weekSummary } from '../src/week.js';
import { fileFor } from '../src/ui/files.js';

const TODAY = '2026-12-09';
const setup = () => { const s = defaultState(); s.profile = { ...PROFILE }; setCell(s, TODAY, 'supper', foodCell(s, 'githeri')); return s; };

// I-1: app left open across midnight
test('followToday moves the selected day when it was today', () => {
  assert.equal(followToday('2026-12-09', '2026-12-09', '2026-12-10'), '2026-12-10');
  assert.equal(followToday('2026-12-07', '2026-12-09', '2026-12-10'), '2026-12-07', 'a day the user picked stays');
});

// I-2: undoing a tick by deleting the entry brings the saving back
test('deleting the only entry of a done slot un-does it', () => {
  const s = setup();
  const e = tickMeal(s, TODAY, 'supper', '13:00');
  assert.equal(daySummary(s, TODAY, TODAY).saved.supper, 0);
  deleteLog(s, e.id);
  assert.equal(s.done[TODAY]?.supper, undefined);
  assert.equal(daySummary(s, TODAY, TODAY).saved.supper, 550);
});
test('moving the only entry out of a done slot un-does it', () => {
  const s = setup();
  const e = tickMeal(s, TODAY, 'supper', '13:00');
  updateLog(s, e.id, { slot: 'other' });
  assert.equal(s.done[TODAY]?.supper, undefined);
});
test('done stays while the slot still has entries', () => {
  const s = setup();
  const e = tickMeal(s, TODAY, 'supper', '19:30');
  addLog(s, { date: TODAY, time: '19:40', slot: 'supper', foodId: 'soda', name: 'Soda', sizeName: '300 ml', kcal: 130, ml: 300 });
  deleteLog(s, e.id);
  assert.equal(s.done[TODAY].supper, true);
});

// I-3: share files as text so Android's share menu accepts them
test('fileFor uses text/plain .txt for sharing and .json for download', () => {
  const share = fileFor('plan-2026-12-14', '{}', 'share');
  assert.equal(share.name, 'plan-2026-12-14.txt');
  assert.equal(share.type, 'text/plain');
  const dl = fileFor('plan-2026-12-14', '{}', 'download');
  assert.equal(dl.name, 'plan-2026-12-14.json');
});

// M-2 (re-graded): incomplete profile while editing must not give NaN
test('dailyTarget falls back when a field is cleared', () => {
  assert.equal(dailyTarget({ ...PROFILE, weightKg: null }), 2000);
  assert.ok(Number.isFinite(dailyTarget({ ...PROFILE, age: NaN })));
});

// M-6 (re-graded): days with nothing logged don't count as a huge "under"
test('past days with nothing logged count as on target', () => {
  const s = setup();
  const w = weekSummary(s, '2026-12-07', TODAY);
  assert.equal(w.days[0].total, w.days[0].target);
  assert.equal(w.days[0].noData, true);
  addLog(s, { date: '2026-12-07', time: '12:00', slot: 'other', foodId: null, name: 'X', sizeName: '', kcal: 500, ml: 0 });
  assert.equal(weekSummary(s, '2026-12-07', TODAY).days[0].total, 500);
});
