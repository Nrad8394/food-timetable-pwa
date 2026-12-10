import { addDays } from './dates.js';
import { daySummary, slotStatus } from './day.js';
import { dayPlannedKcal, openSlots } from './plan.js';
import { SLOTS } from './state.js';
import { WATER_ID } from './foods.js';
import { dailyTarget, weeklyTarget } from './target.js';

/** Numbers for the week strip. under > 0 means under target; negative means over. */
export function weekSummary(state, weekStartKey, todayKey) {
  const target = dailyTarget(state.profile);
  const days = [];
  for (let i = 0; i < 7; i++) {
    const date = addDays(weekStartKey, i);
    const kind = date < todayKey ? 'past' : date === todayKey ? 'today' : 'future';
    let total;
    let noData = false;
    if (kind === 'future') {
      total = dayPlannedKcal(state, date);
    } else {
      const d = daySummary(state, date, todayKey);
      total = d.eaten + d.savedTotal;
      // A past day with nothing logged is unknown (e.g. before install), not a 0 kcal day.
      if (kind === 'past' && !d.entries.some(e => e.foodId !== WATER_ID)) { total = target; noData = true; }
    }
    const status = SLOTS.map(slot => slotStatus(state, date, slot, todayKey));
    days.push({
      date, kind, total, target, diff: target - total, openSlots: openSlots(state, date), noData,
      mealsPlanned: status.filter(st => st.cell && st.cell.type !== 'none').length,
      mealsEaten: status.filter(st => st.eaten).length,
    });
  }
  // Only Monday to today: days still to come haven't happened yet.
  const under = days.filter(d => d.kind !== 'future').reduce((s, d) => s + d.diff, 0);
  return { days, weeklyTarget: weeklyTarget(state.profile), under };
}

/** One mark per meal for the week strip: eaten, planned (not skipped) or none. */
export function mealMarks(state, date, todayKey) {
  return SLOTS.map(slot => {
    const st = slotStatus(state, date, slot, todayKey);
    if (st.eaten) return 'eaten';
    return st.cell && st.cell.type !== 'none' ? 'planned' : 'none';
  });
}
