import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STARTER_FOODS } from '../src/foods.js';
import { CATS, foodCat, foodIcon, DEFAULT_USUAL } from '../src/cats.js';

test('every starter food has a known category and an icon', () => {
  for (const f of STARTER_FOODS) {
    assert.ok(CATS.some(c => c.id === f.cat), `${f.id} cat`);
    assert.ok(f.icon, `${f.id} icon`);
  }
});
test('foodCat falls back by kind; foodIcon falls back to the category', () => {
  assert.equal(foodCat({ kind: 'drink' }), 'drink');
  assert.equal(foodCat({ kind: 'dish' }), 'starch');
  assert.equal(foodCat({ kind: 'food', cat: 'bogus' }), 'starch');
  assert.equal(foodIcon({ kind: 'food', cat: 'veg' }), 'carrot');
  assert.equal(foodIcon(null), 'utensils');
});
test('default usual lists only name starter foods', () => {
  const ids = new Set(STARTER_FOODS.map(f => f.id));
  for (const list of Object.values(DEFAULT_USUAL)) for (const id of list) assert.ok(ids.has(id), id);
});
