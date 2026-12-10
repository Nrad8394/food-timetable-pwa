import { SLOTS, findFood, setCell, kcalOf } from './state.js';
import { addDays, weekdayIso } from './dates.js';
import { clampQty, scaled } from './qty.js';

/** The cell that applies to a slot: stored, or the workday-lunch default. null = not planned. */
export function effectiveCell(state, date, slot) {
  const stored = state.plans[date]?.[slot];
  if (stored) return stored.type === 'empty' || (stored.type === 'meal' && !stored.items?.length) ? null : stored;
  if (slot === 'lunch' && state.settings.workDays.includes(weekdayIso(date))) return { type: 'work' };
  return null;
}

/**
 * A meal cell's items, resolved against the current foods (name, size, kcal); the snapshot if a food is gone.
 * kcal and ml are for the whole amount (qty); unitKcal is one portion.
 */
export function cellItems(state, cell) {
  if (cell?.type !== 'meal' || !Array.isArray(cell.items)) return [];
  return cell.items.map(it => {
    const qty = clampQty(it.qty ?? 1);
    const food = findFood(state, it.foodId);
    let size = null;
    if (food) {
      size = it.sizeName != null ? food.sizes.find(s => s.name === it.sizeName) : null;
      size ??= food.sizes[it.sizeIdx];
    }
    const base = !food ? { ...it }
      : size ? { ...it, name: food.name, sizeIdx: food.sizes.indexOf(size), sizeName: size.name }
      : { ...it, name: food.name };
    const unitKcal = size ? size.kcal ?? null : it.kcal ?? null;
    const unitMl = size ? size.ml ?? 0 : it.ml ?? 0;
    return { ...base, qty, unitKcal, kcal: scaled(unitKcal, qty), ml: scaled(unitMl, qty) ?? 0 };
  });
}

export function cellKcal(state, cell) {
  if (!cell) return 0;
  if (cell.type === 'work') return state.settings.workLunchKcal;
  return cellItems(state, cell).reduce((sum, it) => sum + kcalOf(it), 0);
}

/** Display name for a cell. */
export function cellName(state, cell) {
  if (!cell) return '';
  if (cell.type === 'work') return 'Work lunch';
  if (cell.type === 'none') return 'None';
  return cellItems(state, cell).map(it => it.name).join(', ');
}

/** Add a food to a slot's plan. An empty, None or Work cell becomes a meal first. */
export function addCellItem(state, date, slot, item) {
  const cell = effectiveCell(state, date, slot);
  const items = cell?.type === 'meal' ? [...cell.items] : [];
  setCell(state, date, slot, { type: 'meal', items: [...items, item] });
}

/** Remove one food. Removing the last clears the slot (a workday lunch stays empty, not Work). */
export function removeCellItem(state, date, slot, index) {
  const cell = effectiveCell(state, date, slot);
  if (cell?.type !== 'meal') return;
  const items = cell.items.filter((_, i) => i !== index);
  if (items.length) { setCell(state, date, slot, { type: 'meal', items }); return; }
  setCell(state, date, slot, null);
  if (effectiveCell(state, date, slot)) setCell(state, date, slot, { type: 'empty' });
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
