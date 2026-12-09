import { SLOTS, findFood } from './state.js';
import { addDays, weekdayIso } from './dates.js';

/** The cell that applies to a slot: stored, or the workday-lunch default. null = not planned. */
export function effectiveCell(state, date, slot) {
  const stored = state.plans[date]?.[slot];
  if (stored) return stored.type === 'empty' ? null : stored;
  if (slot === 'lunch' && state.settings.workDays.includes(weekdayIso(date))) return { type: 'work' };
  return null;
}

export function cellKcal(state, cell) {
  if (!cell) return 0;
  if (cell.type === 'work') return state.settings.workLunchKcal;
  if (cell.type !== 'food') return 0;
  const size = findFood(state, cell.foodId)?.sizes[cell.sizeIdx];
  return size ? size.kcal : cell.kcal;
}

/** Display name for a cell. */
export function cellName(state, cell) {
  if (!cell) return '';
  if (cell.type === 'work') return 'Work lunch';
  if (cell.type === 'none') return 'None';
  if (cell.type !== 'food') return '';
  return findFood(state, cell.foodId)?.name ?? cell.name;
}

export function dayPlannedKcal(state, date) {
  return SLOTS.reduce((sum, slot) => sum + cellKcal(state, effectiveCell(state, date, slot)), 0);
}

export function openSlots(state, date) {
  return SLOTS.filter(slot => effectiveCell(state, date, slot) === null).length;
}

export function copyWeek(state, fromWeekStart, toWeekStart) {
  for (let i = 0; i < 7; i++) {
    const from = state.plans[addDays(fromWeekStart, i)];
    const to = addDays(toWeekStart, i);
    if (from) state.plans[to] = JSON.parse(JSON.stringify(from));
    else delete state.plans[to];
  }
}

export function clearWeek(state, weekStart) {
  for (let i = 0; i < 7; i++) delete state.plans[addDays(weekStart, i)];
}

export function weekPlannedTotal(state, weekStart) {
  let total = 0;
  for (let i = 0; i < 7; i++) total += dayPlannedKcal(state, addDays(weekStart, i));
  return total;
}
