// Build Plate logic: the foods on a plate, loading a meal onto it, and saving it back.
// A PlateItem is { foodId, sizeIdx, sizeName, name, unitKcal, unitMl, qty, work? }:
// unit values are one portion; the totals are unit × qty.

import { SLOTS, findFood, addLog, deleteLog, setCell } from './state.js';
import { effectiveCell, cellItems } from './plan.js';
import { slotStatus } from './day.js';
import { addDays, parseKey } from './dates.js';
import { clampQty, scaled, QTY_MAX } from './qty.js';
import { DEFAULT_USUAL, foodCat } from './cats.js';
import { WATER_ID } from './foods.js';

export const itemKcal = item => scaled(item.unitKcal, item.qty);
export const itemMl = item => scaled(item.unitMl || 0, item.qty) ?? 0;

const defaultSizeIdx = food => Math.max(0, food.sizes.findIndex(s => s.name === 'Normal'));

export function itemFromFood(food, sizeIdx = defaultSizeIdx(food)) {
  const size = food.sizes[sizeIdx];
  return { foodId: food.id, sizeIdx, sizeName: size.name, name: food.name, unitKcal: size.kcal ?? null, unitMl: size.ml ?? 0, qty: 1 };
}

export function itemFromEntry(entry, state) {
  const qty = clampQty(entry.qty ?? 1);
  const food = entry.foodId ? findFood(state, entry.foodId) : null;
  const item = {
    foodId: entry.foodId ?? null,
    sizeIdx: Math.max(0, food ? food.sizes.findIndex(s => s.name === entry.sizeName) : 0),
    sizeName: entry.sizeName ?? '',
    name: entry.name,
    unitKcal: entry.kcal == null ? null : entry.kcal / qty,
    unitMl: (entry.ml || 0) / qty,
    qty,
  };
  if (!entry.foodId && entry.name === 'Work lunch') item.work = true;
  return item;
}

/** An item from cellItems() (kcal and ml already × qty). */
export function itemFromPlanItem(it) {
  return {
    foodId: it.foodId ?? null, sizeIdx: it.sizeIdx ?? 0, sizeName: it.sizeName ?? '', name: it.name,
    unitKcal: it.unitKcal ?? null, unitMl: (it.ml || 0) / it.qty, qty: it.qty,
  };
}

export function workItem(state) {
  return { foodId: null, sizeIdx: 0, sizeName: '', name: 'Work lunch', unitKcal: state.settings.workLunchKcal, unitMl: 0, qty: 1, work: true };
}

/** Tap a tile: one more of the same food at its default size, or a new item. */
export function addFood(plate, food) {
  const sizeIdx = defaultSizeIdx(food);
  const i = plate.findIndex(it => it.foodId === food.id && it.sizeIdx === sizeIdx);
  if (i < 0) return [...plate, itemFromFood(food, sizeIdx)];
  return plate.map((it, j) => (j === i ? { ...it, qty: Math.min(QTY_MAX, it.qty + 1) } : it));
}

export const setQty = (item, q) => ({ ...item, qty: clampQty(q) });

export function setSize(item, food, sizeIdx) {
  const size = food.sizes[sizeIdx];
  return { ...item, sizeIdx, sizeName: size.name, unitKcal: size.kcal ?? null, unitMl: size.ml ?? 0 };
}

/** Set the kcal for the whole amount by hand; changing qty then scales it. */
export const setTotalKcal = (item, total) => ({ ...item, unitKcal: total == null ? null : total / item.qty });

export const plateModeFor = (date, todayKey) => (date > todayKey ? 'plan' : 'log');

const mealEntries = (state, date, slot) => slotStatus(state, date, slot, date).entries;

export function loadPlate(state, { date, slot, mode }) {
  if (mode === 'plan') {
    return { items: cellItems(state, effectiveCell(state, date, slot)).map(itemFromPlanItem), replaceIds: [] };
  }
  if (!SLOTS.includes(slot)) return { items: [], replaceIds: [] };
  const entries = mealEntries(state, date, slot);
  return { items: entries.map(e => itemFromEntry(e, state)), replaceIds: entries.map(e => e.id) };
}

/** Replace the loaded entries with what's on the plate. Returns the new entries. */
export function savePlate(state, { date, slot, time, items, replaceIds = [] }) {
  for (const id of replaceIds) deleteLog(state, id);
  return items.map(it => addLog(state, {
    date, time, slot, foodId: it.foodId ?? null, name: it.name, sizeName: it.sizeName ?? '',
    kcal: itemKcal(it), ml: itemMl(it), ...(it.qty !== 1 ? { qty: it.qty } : {}),
  }));
}

function clearPlanSlot(state, date, slot) {
  setCell(state, date, slot, null);
  if (effectiveCell(state, date, slot)) setCell(state, date, slot, { type: 'empty' });
}

export function savePlanPlate(state, { date, slot, fromSlot, items }) {
  if (fromSlot && fromSlot !== slot) clearPlanSlot(state, date, fromSlot);
  if (!items.length) return clearPlanSlot(state, date, slot);
  setCell(state, date, slot, {
    type: 'meal',
    items: items.map(it => ({
      foodId: it.foodId ?? null, sizeIdx: it.sizeIdx ?? 0, sizeName: it.sizeName ?? '', name: it.name, kcal: it.unitKcal,
      ...(it.qty !== 1 ? { qty: it.qty } : {}),
    })),
  });
}

/** Shortcut cards on the plate: the plan, and what was eaten at this meal a week ago (or yesterday). */
export function quickFills(state, { date, slot, mode }) {
  if (!SLOTS.includes(slot)) return [];
  const fills = [];
  if (mode === 'log') {
    const cell = effectiveCell(state, date, slot);
    if (cell?.type === 'work') fills.push({ id: 'planned', title: 'At work', items: [workItem(state)] });
    else if (cell?.type === 'meal') fills.push({ id: 'planned', title: 'As planned', items: cellItems(state, cell).map(itemFromPlanItem) });
  }
  const weekAgo = addDays(date, -7);
  const last = mealEntries(state, weekAgo, slot);
  if (last.length) {
    const day = parseKey(weekAgo).toLocaleString('en-US', { weekday: 'long' });
    fills.push({ id: 'last', title: `Last ${day}`, items: last.map(e => itemFromEntry(e, state)) });
  } else {
    const yday = mealEntries(state, addDays(date, -1), slot);
    if (yday.length) fills.push({ id: 'yesterday', title: 'Yesterday', items: yday.map(e => itemFromEntry(e, state)) });
  }
  return fills;
}

const showable = f => f && !f.hidden && f.id !== WATER_ID;

/** Foods most often logged at this meal, padded with sensible starters. */
export function usualFoods(state, slot, limit = 8) {
  const counts = new Map();
  state.log.forEach((e, i) => {
    if (e.slot !== slot || !e.foodId) return;
    const c = counts.get(e.foodId) || { n: 0, last: 0 };
    counts.set(e.foodId, { n: c.n + 1, last: i });
  });
  const ids = [...counts.entries()].sort((a, b) => b[1].n - a[1].n || b[1].last - a[1].last).map(([id]) => id);
  const out = [];
  for (const id of [...ids, ...(DEFAULT_USUAL[slot] || [])]) {
    if (out.length >= limit) break;
    const f = findFood(state, id);
    if (showable(f) && !out.includes(f)) out.push(f);
  }
  return out;
}

/** Tiles for a category tab, or for a search across all foods. Dishes first, then by name. */
export function tileFoods(state, { cat, query }) {
  const q = (query || '').trim().toLowerCase();
  return state.foods
    .filter(f => showable(f) && (q ? f.name.toLowerCase().includes(q) : foodCat(f) === cat))
    .sort((a, b) => (a.kind === 'dish' ? 0 : 1) - (b.kind === 'dish' ? 0 : 1) || a.name.localeCompare(b.name));
}

const SLOT_WORD = { breakfast: 'breakfast', lunch: 'lunch', supper: 'supper', other: 'snack' };

/**
 * Save the Build Plate screen. A full plate goes to the chosen meal (moving it from the meal it was
 * loaded from); an emptied plate clears only the meal it was loaded from.
 */
export function finishPlate(state, { mode, date, slot, startSlot, time, items, replaceIds = [] }) {
  if (mode === 'plan') {
    if (!items.length) return savePlanPlate(state, { date, slot: startSlot, items: [] });
    return savePlanPlate(state, { date, slot, fromSlot: startSlot, items });
  }
  return savePlate(state, { date, slot: items.length ? slot : startSlot, time, items, replaceIds });
}

/** The save button's text and whether it does anything. */
export function saveLabel({ mode, editing, hadPlan, items, slot, startSlot }) {
  const empty = items.length === 0;
  if (mode === 'plan') {
    if (empty && hadPlan) return { text: `Clear ${SLOT_WORD[startSlot]} plan`, disabled: false };
    return { text: 'Save plan', disabled: empty };
  }
  if (editing) return { text: empty ? `Clear ${SLOT_WORD[startSlot]}` : `Save ${SLOT_WORD[slot]}`, disabled: false };
  return { text: slot === 'other' ? 'Add snack' : `Add to ${SLOT_WORD[slot]}`, disabled: empty };
}
