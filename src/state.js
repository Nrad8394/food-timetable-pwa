import { STARTER_FOODS } from './foods.js';

export const SLOTS = ['breakfast', 'lunch', 'supper'];
export const STORAGE_KEY = 'food-timetable:v1';

const clone = x => JSON.parse(JSON.stringify(x));

export function defaultState() {
  return {
    version: 2,
    profile: null,
    settings: {
      mealTimes: { breakfast: '07:00', lunch: '13:00', supper: '19:30' },
      workDays: [1, 2, 3, 4, 5],
      workLunchKcal: 600,
      trackCalories: false,
      waterTargetMl: 2500,
      lastBackupAt: null,
    },
    foods: clone(STARTER_FOODS),
    plans: {},
    log: [],
  };
}

/** Version 1 → 2: one-food plan cells become meals, "done" flags go, calories stay on for existing profiles. */
function upgradeV1(raw) {
  const s = { ...raw, settings: { ...(raw.settings || {}) } };
  const plans = {};
  for (const [date, day] of Object.entries(raw.plans && typeof raw.plans === 'object' ? raw.plans : {})) {
    if (!day || typeof day !== 'object') continue;
    plans[date] = {};
    for (const [slot, c] of Object.entries(day)) {
      if (c?.type === 'food') {
        plans[date][slot] = { type: 'meal', items: [{ foodId: c.foodId, sizeIdx: c.sizeIdx, name: c.name, kcal: c.kcal }] };
      } else if (c) plans[date][slot] = c;
    }
  }
  s.plans = plans;
  delete s.done;
  s.settings.trackCalories = !!raw.profile;
  if (s.settings.waterTargetMl == null) s.settings.waterTargetMl = raw.profile?.waterTargetMl ?? 2500;
  s.version = 2;
  return s;
}

export function caloriesOn(state) {
  return !!state.settings?.trackCalories;
}

/** kcal of an entry, size or number; unknown (null) counts as 0. */
export function kcalOf(x) {
  return Number(x !== null && typeof x === 'object' ? x.kcal : x) || 0;
}

/** Fill in anything a stored state is missing, so older saves keep working. */
export function normalize(raw) {
  if (raw.version !== 2) raw = upgradeV1(raw);
  const d = defaultState();
  const s = { ...d, ...raw };
  s.settings = { ...d.settings, ...(raw.settings || {}) };
  s.settings.mealTimes = { ...d.settings.mealTimes, ...(raw.settings?.mealTimes || {}) };
  if (!Array.isArray(s.foods) || s.foods.length === 0) s.foods = d.foods;
  // Saves from before categories: give built-ins their category and icon, never overwriting a chosen one.
  for (const f of s.foods) {
    const starter = f?.builtin && STARTER_FOODS.find(x => x.id === f.id);
    if (!starter) continue;
    if (f.cat == null) f.cat = starter.cat;
    if (f.icon == null) f.icon = starter.icon;
  }
  for (const k of ['log']) if (!Array.isArray(s[k])) s[k] = [];
  if (!s.plans || typeof s.plans !== 'object') s.plans = {};
  if (!Array.isArray(s.settings.workDays)) s.settings.workDays = d.settings.workDays;
  return s;
}

export function load(storage) {
  const raw = storage.getItem(STORAGE_KEY);
  if (raw == null) return defaultState();
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('not an object');
    return normalize(parsed);
  } catch {
    try { storage.setItem(`food-timetable:corrupt-${Date.now()}`, raw); } catch { /* keep going */ }
    return defaultState();
  }
}

export function save(state, storage) {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function newId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

// ---- log ----
export function addLog(state, entry) {
  const e = { ...entry, id: newId() };
  state.log.push(e);
  return e;
}
export function updateLog(state, id, patch) {
  const e = state.log.find(x => x.id === id);
  if (e) Object.assign(e, patch, { id });
  return e;
}
export function deleteLog(state, id) {
  state.log = state.log.filter(x => x.id !== id);
}
export function entriesFor(state, date) {
  return state.log.filter(e => e.date === date).sort((a, b) => a.time.localeCompare(b.time));
}

// ---- plan cells ----
export function setCell(state, date, slot, cell) {
  if (cell) {
    (state.plans[date] ||= {})[slot] = cell;
  } else if (state.plans[date]) {
    delete state.plans[date][slot];
    if (Object.keys(state.plans[date]).length === 0) delete state.plans[date];
  }
}

// ---- foods ----
export function findFood(state, id) {
  return state.foods.find(f => f.id === id);
}
export function upsertFood(state, food) {
  const f = { ...food, id: food.id || newId() };
  const i = state.foods.findIndex(x => x.id === f.id);
  if (i >= 0) state.foods[i] = f; else state.foods.push(f);
  return f;
}
export function setFoodHidden(state, id, hidden) {
  const f = findFood(state, id);
  if (f) f.hidden = !!hidden;
}
export function deleteFood(state, id) {
  const f = findFood(state, id);
  if (f && !f.builtin) state.foods = state.foods.filter(x => x.id !== id);
}
