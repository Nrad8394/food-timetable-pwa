import { addDays } from './dates.js';
import { daySummary } from './day.js';
import { dayPlannedKcal, openSlots } from './plan.js';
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
      if (kind === 'past' && d.entries.length === 0) { total = target; noData = true; }
    }
    days.push({ date, kind, total, target, diff: target - total, openSlots: openSlots(state, date), noData });
  }
  const wt = weeklyTarget(state.profile);
  return { days, weeklyTarget: wt, under: wt - days.reduce((s, d) => s + d.total, 0) };
}
