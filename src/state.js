import { STARTER_FOODS } from './foods.js';

export const SLOTS = ['breakfast', 'lunch', 'supper'];
export const STORAGE_KEY = 'food-timetable:v1';

const clone = x => JSON.parse(JSON.stringify(x));

export function defaultState() {
  return {
    version: 1,
    profile: null,
    settings: {
      mealTimes: { breakfast: '07:00', lunch: '13:00', supper: '19:30' },
      workDays: [1, 2, 3, 4, 5],
      workLunchKcal: 600,
      lastBackupAt: null,
    },
    foods: clone(STARTER_FOODS),
    plans: {},
    log: [],
    done: {},
  };
}

/** Fill in anything a stored state is missing, so older saves keep working. */
export function normalize(raw) {
  const d = defaultState();
  const s = { ...d, ...raw };
  s.settings = { ...d.settings, ...(raw.settings || {}) };
  s.settings.mealTimes = { ...d.settings.mealTimes, ...(raw.settings?.mealTimes || {}) };
  if (!Array.isArray(s.foods) || s.foods.length === 0) s.foods = d.foods;
  for (const k of ['log']) if (!Array.isArray(s[k])) s[k] = [];
  for (const k of ['plans', 'done']) if (!s[k] || typeof s[k] !== 'object') s[k] = {};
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
  if (!e) return e;
  const before = { date: e.date, slot: e.slot };
  Object.assign(e, patch, { id });
  releaseDoneIfEmpty(state, before.date, before.slot);
  return e;
}
export function deleteLog(state, id) {
  const e = state.log.find(x => x.id === id);
  state.log = state.log.filter(x => x.id !== id);
  if (e) releaseDoneIfEmpty(state, e.date, e.slot);
}
/** A meal marked done with nothing left logged to it goes back to planned (undo a mis-tap). */
function releaseDoneIfEmpty(state, date, slot) {
  if (!state.done[date]?.[slot]) return;
  if (!state.log.some(x => x.date === date && x.slot === slot)) setDone(state, date, slot, false);
}
export function entriesFor(state, date) {
  return state.log.filter(e => e.date === date).sort((a, b) => a.time.localeCompare(b.time));
}

// ---- plan cells and done flags ----
export function setCell(state, date, slot, cell) {
  if (cell) {
    (state.plans[date] ||= {})[slot] = cell;
  } else if (state.plans[date]) {
    delete state.plans[date][slot];
    if (Object.keys(state.plans[date]).length === 0) delete state.plans[date];
  }
}
export function setDone(state, date, slot, on) {
  if (on) {
    (state.done[date] ||= {})[slot] = true;
  } else if (state.done[date]) {
    delete state.done[date][slot];
    if (Object.keys(state.done[date]).length === 0) delete state.done[date];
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
