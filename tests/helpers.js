// Test-only helpers.
export function memStorage(initial = {}) {
  const data = { ...initial };
  return {
    data,
    getItem: k => (k in data ? data[k] : null),
    setItem: (k, v) => { data[k] = String(v); },
    removeItem: k => { delete data[k]; },
  };
}
export const PROFILE = { weightKg: 82, heightCm: 175, age: 30, sex: 'male', activity: 'light', walkMin: null, exerciseMinWeek: 0, deficit: 500, targetOverride: null, waterTargetMl: 2500 };
const item = (state, foodId, sizeName = 'Normal') => {
  const f = state.foods.find(x => x.id === foodId);
  const sizeIdx = Math.max(0, f.sizes.findIndex(s => s.name === sizeName));
  return { foodId, sizeIdx, sizeName: f.sizes[sizeIdx].name, name: f.name, kcal: f.sizes[sizeIdx].kcal };
};
/** A plan cell of several foods: mealCell(state, ['ugali'], ['beef-stew', 'Large']). */
export const mealCell = (state, ...pairs) => ({ type: 'meal', items: pairs.map(([id, size]) => item(state, id, size)) });
/** One-food meal cell (kept for older tests). */
export const foodCell = (state, foodId, sizeName = 'Normal') => mealCell(state, [foodId, sizeName]);
/** A raw version 1 saved state, as the first release stored it. */
export const v1State = () => ({
  version: 1,
  profile: { weightKg: 82, heightCm: 175, age: 30, sex: 'male', activity: 'light', deficit: 500, targetOverride: null, waterTargetMl: 3000 },
  settings: { mealTimes: { breakfast: '07:00', lunch: '13:00', supper: '19:30' }, workDays: [1, 2, 3, 4, 5], workLunchKcal: 600, lastBackupAt: null },
  plans: { '2026-12-09': { supper: { type: 'food', foodId: 'githeri', sizeIdx: 1, name: 'Githeri', kcal: 550 }, lunch: { type: 'work' } } },
  log: [{ id: 'a1', date: '2026-12-09', time: '07:30', slot: 'breakfast', foodId: 'tea-milk', name: 'Tea', sizeName: 'Cup', kcal: 60, ml: 250 }],
  done: { '2026-12-09': { breakfast: true } },
});
