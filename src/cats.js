// Food categories for the Build Plate tabs, with each one's fallback icon.

export const CATS = [
  { id: 'starch', label: 'Starches', icon: 'wheat' },
  { id: 'veg', label: 'Veg & fruit', icon: 'carrot' },
  { id: 'protein', label: 'Meat & fish', icon: 'drumstick' },
  { id: 'drink', label: 'Drinks', icon: 'cup-soda' },
  { id: 'snack', label: 'Snacks', icon: 'cookie' },
];

/** A food's category: its own if known, else drinks → drink, everything else → starch. */
export function foodCat(food) {
  if (CATS.some(c => c.id === food?.cat)) return food.cat;
  return food?.kind === 'drink' ? 'drink' : 'starch';
}

/** A food's icon: its own, else its category's. No food → utensils. */
export function foodIcon(food) {
  if (!food) return 'utensils';
  return food.icon || CATS.find(c => c.id === foodCat(food)).icon;
}

/** Starter foods shown under "Usual" until there's enough history. */
export const DEFAULT_USUAL = {
  breakfast: ['tea-milk', 'bread', 'mandazi', 'egg', 'uji', 'banana', 'chapati', 'sweet-potato'],
  lunch: ['ugali', 'rice', 'chapati', 'sukuma', 'beans', 'beef-stew', 'chicken-stew', 'pilau'],
  supper: ['ugali', 'rice', 'chapati', 'sukuma', 'beans', 'beef-stew', 'chicken-stew', 'pilau'],
  other: ['banana', 'orange', 'mandazi', 'samosa', 'soda', 'juice', 'tea-milk', 'avocado'],
};
