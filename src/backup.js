import { SLOTS, findFood, upsertFood, setCell, normalize } from './state.js';
import { addDays } from './dates.js';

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
  return JSON.stringify({ type: BACKUP_TYPE, version: 1, exportedAt: now.toISOString(), state });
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
      if (!c || c.type === 'empty') day[slot] = null;
      else if (c.type !== 'food') day[slot] = { type: c.type };
      else {
        const food = findFood(state, c.foodId);
        const size = food?.sizes[c.sizeIdx];
        const name = food?.name ?? c.name;
        const kcal = size?.kcal ?? c.kcal;
        day[slot] = { type: 'food', name, sizeName: size?.name ?? '', kcal };
        if (food?.kind === 'dish') dishes.set(name, { name, kcal });
      }
    }
    days.push(day);
  }
  return JSON.stringify({ type: PLAN_TYPE, version: 1, weekStart: weekStartKey, days, dishes: [...dishes.values()] });
}

export function readPlan(text) {
  const v = parse(text);
  if (v?.type === BACKUP_TYPE) throw new Error('This is a backup, not a plan.');
  if (v?.type !== PLAN_TYPE || !/^\d{4}-\d{2}-\d{2}$/.test(v.weekStart) || !Array.isArray(v.days) || v.days.length !== 7) {
    throw new Error(NOT_PLAN);
  }
  return { ...v, dishes: Array.isArray(v.dishes) ? v.dishes : [] };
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
      if (c.type !== 'food' || !c.name) continue;
      let food = state.foods.find(f => norm(f.name) === norm(c.name));
      if (!food) {
        const dishKcal = plan.dishes.find(d => norm(d.name) === norm(c.name))?.kcal ?? c.kcal;
        food = upsertFood(state, { name: String(c.name).trim(), kind: 'dish', sizes: [{ name: 'Plate', kcal: Number(dishKcal) || 0 }] });
        added++;
      }
      let sizeIdx = food.sizes.findIndex(s => s.name === c.sizeName);
      if (sizeIdx < 0) sizeIdx = food.sizes.findIndex(s => s.name === 'Normal');
      if (sizeIdx < 0) sizeIdx = 0;
      setCell(state, date, slot, { type: 'food', foodId: food.id, sizeIdx, name: food.name, kcal: food.sizes[sizeIdx].kcal });
    }
  }
  return { added };
}
