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

const LAST_MEAL_WINDOW_MIN = 180;

/**
 * The meal to show in the Next up card (today only): the first meal that isn't eaten or skipped
 * and whose time hasn't been overtaken by the next meal's time (supper: 3 hours after its time).
 */
export function nextUp(state, date, now) {
  const times = state.settings.mealTimes;
  const nowMin = timeToMin(now);
  for (let i = 0; i < SLOTS.length; i++) {
    const slot = SLOTS[i];
    const st = slotStatus(state, date, slot, date);
    if (st.eaten || st.cell?.type === 'none') continue;
    const at = timeToMin(times[slot]);
    const end = i + 1 < SLOTS.length ? timeToMin(times[SLOTS[i + 1]]) : at + LAST_MEAL_WINDOW_MIN;
    if (nowMin >= end) continue;
    const diff = nowMin - at;
    const phase = diff < -15 ? 'before' : diff <= 30 ? 'now' : 'late';
    return { slot, time: times[slot], cell: st.cell, phase, minutes: phase === 'now' ? 0 : Math.abs(diff) };
  }
  return null;
}

/** 45 → '45 min', 120 → '2 h', 110 → '1 h 50 min'. */
export function durationText(min) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (!h) return `${m} min`;
  return m ? `${h} h ${m} min` : `${h} h`;
}

export function countdownText({ phase, minutes }) {
  if (phase === 'now') return 'now';
  return phase === 'late' ? `late · ${durationText(minutes)}` : `in ${durationText(minutes)}`;
}
