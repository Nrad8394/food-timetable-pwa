import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STARTER_FOODS, WATER_ID } from '../src/foods.js';

const f = id => STARTER_FOODS.find(x => x.id === id);

test('ids unique', () => assert.equal(new Set(STARTER_FOODS.map(x => x.id)).size, STARTER_FOODS.length));
test('values from food-data.md', () => {
  assert.deepEqual(f('ugali').sizes.map(s => s.kcal), [295, 445, 665]);
  assert.deepEqual(f('pilau').sizes.map(s => s.kcal), [425, 640, 850]);
  assert.equal(f('chapati').sizes[0].kcal, 340);
  assert.equal(f('chapati-home').sizes[0].kcal, 250);
  assert.deepEqual(f('lala-plain').sizes.map(s => [s.kcal, s.ml]), [[165, 250], [335, 500]]);
  assert.deepEqual(f('soda').sizes.map(s => [s.kcal, s.ml]), [[130, 300], [215, 500]]);
  assert.deepEqual(f('uji').sizes.map(s => s.ml), [300, 300, 500]);
});
test('water is 0 kcal glass and bottle', () =>
  assert.deepEqual(f(WATER_ID).sizes.map(s => [s.name, s.kcal, s.ml]), [['Glass', 0, 250], ['Bottle', 0, 500]]));
test('beer is alcohol', () => assert.equal(f('beer').alcohol, true));
test('every drink size has ml, every food size has kcal > 0 except water', () => {
  for (const food of STARTER_FOODS) {
    assert.equal(food.builtin, true, food.id);
    assert.ok(food.sizes.length >= 1, food.id);
    for (const s of food.sizes) {
      if (food.kind === 'drink') assert.ok(s.ml > 0, `${food.id} ${s.name} ml`);
      if (food.id !== WATER_ID) assert.ok(s.kcal > 0, `${food.id} ${s.name} kcal`);
    }
  }
});
test('at least 35 foods', () => assert.ok(STARTER_FOODS.length >= 35));
