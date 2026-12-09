import { SLOTS, entriesFor, findFood, addLog, setDone } from './state.js';
import { effectiveCell, cellKcal, cellName } from './plan.js';
import { dailyTarget } from './target.js';
import { timeToMin } from './dates.js';
import { WATER_ID } from './foods.js';

const SLOT_WINDOW_MIN = 60;

export function slotStatus(state, date, slot, todayKey) {
  const cell = effectiveCell(state, date, slot);
  const plannedKcal = cellKcal(state, cell);
  const loggedKcal = state.log
    .filter(e => e.date === date && e.slot === slot)
    .reduce((sum, e) => sum + e.kcal, 0);
  const done = !!state.done[date]?.[slot];
  const saved = date < todayKey || done || !cell ? 0 : Math.max(0, plannedKcal - loggedKcal);
  return { cell, plannedKcal, loggedKcal, done, saved };
}

export function daySummary(state, date, todayKey) {
  const entries = entriesFor(state, date);
  const saved = {};
  for (const slot of SLOTS) saved[slot] = slotStatus(state, date, slot, todayKey).saved;
  const savedTotal = SLOTS.reduce((s, k) => s + saved[k], 0);
  const eaten = entries.reduce((s, e) => s + e.kcal, 0);
  const target = dailyTarget(state.profile);
  let waterMl = 0;
  let plainWaterMl = 0;
  for (const e of entries) {
    if (!e.ml || findFood(state, e.foodId)?.alcohol) continue;
    waterMl += e.ml;
    if (e.foodId === WATER_ID) plainWaterMl += e.ml;
  }
  return {
    target, eaten, saved, savedTotal, left: target - eaten - savedTotal,
    waterMl, plainWaterMl, waterTargetMl: state.profile?.waterTargetMl ?? 2500, entries,
  };
}

/** The meal slot whose time is nearest and within an hour, if not done yet; else 'other'. */
export function defaultSlot(state, date, time) {
  const t = timeToMin(time);
  let best = 'other';
  let bestGap = Infinity;
  for (const slot of SLOTS) {
    if (state.done[date]?.[slot]) continue;
    const gap = Math.abs(timeToMin(state.settings.mealTimes[slot]) - t);
    if (gap <= SLOT_WINDOW_MIN && gap < bestGap) { best = slot; bestGap = gap; }
  }
  return best;
}

/** Room left if an entry of `kcal` were logged to `slot`. Does not change state. */
export function previewLeft(state, date, todayKey, { slot, kcal }) {
  const trial = { ...state, log: [...state.log, { date, time: '00:00', slot, kcal, ml: 0, foodId: null }] };
  return daySummary(trial, date, todayKey).left;
}

/** The biggest single portion that still fits in `left`. */
export function suggestFit(state, left) {
  if (left <= 0) return null;
  let best = null;
  for (const food of state.foods) {
    if (food.hidden || food.id === WATER_ID || food.kind === 'dish') continue;
    food.sizes.forEach((s, sizeIdx) => {
      if (s.kcal > 0 && s.kcal <= left && (!best || s.kcal > best.food.sizes[best.sizeIdx].kcal)) {
        best = { food, sizeIdx };
      }
    });
  }
  return best;
}

export const fmt = n => Math.round(n).toLocaleString('en-US');

export function formatLeft(n) {
  return n < 0 ? `Over by ${fmt(-n)}` : `${fmt(n)} left`;
}

/** Log a slot's planned meal as eaten and mark the slot done. */
export function tickMeal(state, date, slot, time) {
  const cell = effectiveCell(state, date, slot);
  let entry = { date, time, slot, foodId: null, name: cellName(state, cell) || 'Meal', sizeName: '', kcal: cellKcal(state, cell), ml: 0 };
  if (cell?.type === 'food') {
    const size = findFood(state, cell.foodId)?.sizes[cell.sizeIdx];
    entry = { ...entry, foodId: cell.foodId, sizeName: size?.name ?? '', ml: size?.ml ?? 0 };
  }
  const logged = addLog(state, entry);
  setDone(state, date, slot, true);
  return logged;
}
