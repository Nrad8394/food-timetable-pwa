// Small pieces shared by the new screens: food discs, short names, food lists.
import { h } from './dom.js';
import { icon } from './icons.js';
import { findFood } from '../state.js';
import { foodCat, foodIcon } from '../cats.js';
import { qtyText } from '../qty.js';
import { WATER_ID } from '../foods.js';

export const CAT_TINT = {
  starch: 'var(--bkfst)', veg: 'var(--supper)', protein: 'var(--lunch)', drink: 'var(--water-soft)', snack: 'var(--snack)',
};

/** Icon and tint for a food, a plate item or a log entry ({ foodId, name, work? }). */
export function lookOf(state, x) {
  if (!x) return { icon: 'utensils', tint: 'var(--neutral)' };
  if (x.work || (!x.foodId && x.name === 'Work lunch')) return { icon: 'briefcase', tint: 'var(--lunch)' };
  const food = x.sizes ? x : x.foodId ? findFood(state, x.foodId) : null;
  if (food?.id === WATER_ID) return { icon: 'droplet', tint: 'var(--water-soft)' };
  if (!food) return { icon: 'utensils', tint: 'var(--neutral)' };
  return { icon: foodIcon(food), tint: CAT_TINT[foodCat(food)] };
}

/** A round tinted icon. */
export function disc(look, d = 44, cls = '') {
  return h('span', { class: `disc ${cls}`, style: `--d:${d}px;background:${look.tint}` }, icon(look.icon, { size: Math.round(d * 0.46) }));
}

/** 'Rice, plain' → 'Rice'; 'Chapati (home, thin)' → 'Chapati'. */
export const shortName = name => String(name ?? '').split(/[,(]/)[0].trim() || String(name ?? '');

/** One food with its amount: 'Toast ×2', 'Soda ×½'. */
export const withQty = (name, qty = 1) => (qty !== 1 ? `${name} ×${qtyText(qty)}` : name);

/** Foods joined for one line: 'Ugali · Sukuma wiki · Beef stew ×2'. */
export const itemsText = (items, sep = ' · ') => items.map(i => withQty(i.name, i.qty ?? 1)).join(sep);
