import { SLOTS, findFood, upsertFood, setCell, normalize } from './state.js';
import { addDays, weekdayIso } from './dates.js';
import { cellItems } from './plan.js';
import { clampQty } from './qty.js';

export const BACKUP_TYPE = 'food-timetable-backup';
export const PLAN_TYPE = 'food-timetable-plan';

const NOT_BACKUP = 'This file is not a Food Timetable backup.';
const NOT_PLAN = 'This file is not a Food Timetable plan.';

function parse(text) {
  try {
    const v = JSON.parse(text);
    return v && typeof v === 'object' && !Array.isArray(v) ? v : null;
  } catch {
    return null;
  }
}

// ---- full backup ----
export function makeBackup(state, now) {
  return JSON.stringify({ type: BACKUP_TYPE, version: 2, exportedAt: now.toISOString(), state });
}

export function readBackup(text) {
  const v = parse(text);
  if (v?.type === PLAN_TYPE) throw new Error('This is a plan file, not a backup.');
  if (v?.type !== BACKUP_TYPE || !v.state || typeof v.state !== 'object' || !Array.isArray(v.state.log)) {
    throw new Error(NOT_BACKUP);
  }
  return normalize(v.state);
}

// ---- one week's plan, to share ----
export function makePlan(state, weekStartKey) {
  const dishes = new Map();
  const days = [];
  for (let i = 0; i < 7; i++) {
    const stored = state.plans[addDays(weekStartKey, i)] || {};
    const day = {};
    for (const slot of SLOTS) {
      const c = stored[slot];
      const items = cellItems(state, c);
      if (!c || c.type === 'empty' || (c.type === 'meal' && items.length === 0)) day[slot] = null;
      else if (c.type !== 'meal') day[slot] = { type: c.type };
      else {
        day[slot] = { type: 'meal', items: items.map(it => ({ name: it.name, sizeName: it.sizeName ?? '', kcal: it.unitKcal, ...(it.qty !== 1 ? { qty: it.qty } : {}) })) };
        for (const it of items) {
          if (findFood(state, it.foodId)?.kind === 'dish') dishes.set(it.name, { name: it.name, kcal: it.unitKcal });
        }
      }
    }
    days.push(day);
  }
  return JSON.stringify({ type: PLAN_TYPE, version: 2, weekStart: weekStartKey, days, dishes: [...dishes.values()] });
}

/** A file item's qty, only when it's a usable number other than 1. */
function fileQty(q) {
  const ok = typeof q === 'number' || (typeof q === 'string' && q.trim() !== '' && Number.isFinite(Number(q)));
  const v = ok ? clampQty(q) : 1;
  return v !== 1 ? { qty: v } : {};
}

const hasName = x => x && typeof x === 'object' && typeof x.name === 'string' && x.name.trim() !== '';

/** A file cell in v2 form, or undefined if it isn't a valid cell. Converts v1 one-food cells. */
function readCell(c) {
  if (c == null) return null;
  if (typeof c !== 'object') return undefined;
  if (c.type === 'none' || c.type === 'work') return { type: c.type };
  if (c.type === 'food' && hasName(c)) return { type: 'meal', items: [{ name: c.name, sizeName: c.sizeName ?? '', kcal: c.kcal }] };
  if (c.type === 'meal' && Array.isArray(c.items) && c.items.length && c.items.every(hasName)) {
    return { type: 'meal', items: c.items.map(it => ({ name: it.name, sizeName: it.sizeName ?? '', kcal: it.kcal, ...fileQty(it.qty) })) };
  }
  return undefined;
}

export function readPlan(text) {
  const v = parse(text);
  if (v?.type === BACKUP_TYPE) throw new Error('This is a backup, not a plan.');
  if (v?.type !== PLAN_TYPE || !/^\d{4}-\d{2}-\d{2}$/.test(v.weekStart) || weekdayIso(v.weekStart) !== 1
    || !Array.isArray(v.days) || v.days.length !== 7) {
    throw new Error(NOT_PLAN);
  }
  const dishes = v.dishes == null ? [] : v.dishes;
  if (!Array.isArray(dishes) || !dishes.every(hasName)) throw new Error(NOT_PLAN);
  const days = v.days.map(d => {
    if (d == null) d = {};
    if (typeof d !== 'object' || Array.isArray(d)) throw new Error(NOT_PLAN);
    const day = {};
    for (const slot of SLOTS) {
      const cell = readCell(d[slot]);
      if (cell === undefined) throw new Error(NOT_PLAN);
      day[slot] = cell;
    }
    return day;
  });
  return { type: PLAN_TYPE, version: 2, weekStart: v.weekStart, days, dishes };
}

const norm = s => String(s ?? '').trim().toLowerCase();

/** Copy the chosen slots of a shared plan into my timetable. Uses my own kcal where I have the food. */
export function applyPlan(state, plan, slots) {
  let added = 0;
  for (let i = 0; i < 7; i++) {
    const date = addDays(plan.weekStart, i);
    for (const slot of slots) {
      const c = plan.days[i]?.[slot];
      if (!c) continue;
      if (c.type === 'none' || c.type === 'work') { setCell(state, date, slot, { type: c.type }); continue; }
      const items = c.items.map(it => {
        let food = state.foods.find(f => norm(f.name) === norm(it.name));
        if (!food) {
          const dishKcal = plan.dishes.find(d => norm(d.name) === norm(it.name))?.kcal ?? it.kcal;
          const kcal = dishKcal == null || dishKcal === '' ? null : Number(dishKcal) || 0;
          food = upsertFood(state, { name: String(it.name).trim(), kind: 'dish', sizes: [{ name: 'Plate', kcal }] });
          added++;
        }
        let sizeIdx = food.sizes.findIndex(s => s.name === it.sizeName);
        if (sizeIdx < 0) sizeIdx = food.sizes.findIndex(s => s.name === 'Normal');
        if (sizeIdx < 0) sizeIdx = 0;
        const size = food.sizes[sizeIdx];
        return { foodId: food.id, sizeIdx, sizeName: size.name, name: food.name, kcal: size.kcal, ...(it.qty != null ? { qty: it.qty } : {}) };
      });
      setCell(state, date, slot, { type: 'meal', items });
    }
  }
  return { added };
}
