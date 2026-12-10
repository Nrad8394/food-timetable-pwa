import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ICONS } from '../src/ui/icons.js';
import { STARTER_FOODS } from '../src/foods.js';
import { CATS } from '../src/cats.js';

test('every icon the app names is bundled', () => {
  const names = new Set([...STARTER_FOODS.map(f => f.icon), ...CATS.map(c => c.icon), 'utensils', 'briefcase', 'coffee', 'sandwich', 'soup', 'cookie', 'droplet']);
  for (const n of names) assert.ok(ICONS[n], `missing icon ${n}`);
});
