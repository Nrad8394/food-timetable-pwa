import { SLOTS, entriesFor, findFood, addLog, kcalOf } from './state.js';
import { effectiveCell, cellKcal, cellItems } from './plan.js';
import { dailyTarget } from './target.js';
import { timeToMin } from './dates.js';
import { WATER_ID } from './foods.js';

const SLOT_WINDOW_MIN = 60;

/**
 * A meal's state. It counts as eaten once it has any food (water doesn't count);
 * from then on its planned estimate is no longer held back.
 */
export function slotStatus(state, date, slot, todayKey) {
  const cell = effectiveCell(state, date, slot);
  const plannedKcal = cellKcal(state, cell);
  const entries = state.log
    .filter(e => e.date === date && e.slot === slot && e.foodId !== WATER_ID)
    .sort((a, b) => a.time.localeCompare(b.time));
  const loggedKcal = entries.reduce((sum, e) => sum + kcalOf(e), 0);
  const eaten = entries.length > 0;
  const saved = date < todayKey || eaten || !cell ? 0 : plannedKcal;
  return { cell, plannedKcal, entries, loggedKcal, eaten, saved };
}

export function daySummary(state, date, todayKey) {
  const entries = entriesFor(state, date);
  const saved = {};
  for (const slot of SLOTS) saved[slot] = slotStatus(state, date, slot, todayKey).saved;
  const savedTotal = SLOTS.reduce((s, k) => s + saved[k], 0);
  const eaten = entries.reduce((s, e) => s + kcalOf(e), 0);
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
    waterMl, plainWaterMl, waterTargetMl: state.settings.waterTargetMl ?? 2500, entries,
  };
}

/** The meal slot whose time is nearest and within an hour; else 'other'. */
export function defaultSlot(state, date, time) {
  const t = timeToMin(time);
  let best = 'other';
  let bestGap = Infinity;
  for (const slot of SLOTS) {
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
      if (kcalOf(s) > 0 && s.kcal <= left && (!best || s.kcal > best.food.sizes[best.sizeIdx].kcal)) {
        best = { food, sizeIdx };
      }
    });
  }
  return best;
}

export const fmt = n => Math.round(n).toLocaleString('en-US');

/** A total of several kcal values for display: "840", "445 + ?" when some are unknown, "?" when all are. */
export function totalText(values) {
  const sum = values.reduce((s, v) => s + kcalOf(v), 0);
  if (!values.some(v => v == null)) return fmt(sum);
  return sum > 0 ? `${fmt(sum)} + ?` : '?';
}

/** kcal for display: '?' when unknown. */
export const kcalText = k => (k == null ? '?' : fmt(k));

export function formatLeft(n) {
  return n < 0 ? `Over by ${fmt(-n)}` : `${fmt(n)} left`;
}

/** Log every food of a slot's plan, at the meal's time. A work lunch logs one "Work lunch" entry. */
export function eatAsPlanned(state, date, slot) {
  const cell = effectiveCell(state, date, slot);
  const time = state.settings.mealTimes[slot];
  if (cell?.type === 'work') {
    return [addLog(state, { date, time, slot, foodId: null, name: 'Work lunch', sizeName: '', kcal: state.settings.workLunchKcal, ml: 0 })];
  }
  return cellItems(state, cell).map(it => addLog(state, {
    date, time, slot, foodId: it.foodId ?? null, name: it.name, sizeName: it.sizeName ?? '', kcal: it.kcal ?? null, ml: it.ml ?? 0,
    ...(it.qty !== 1 ? { qty: it.qty } : {}),
  }));
}
