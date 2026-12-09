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
export const PROFILE = { weightKg: 82, heightCm: 175, age: 30, sex: 'male', activity: 'light', deficit: 500, targetOverride: null, waterTargetMl: 2500 };
export const foodCell = (state, foodId, sizeName = 'Normal') => {
  const f = state.foods.find(x => x.id === foodId);
  const sizeIdx = Math.max(0, f.sizes.findIndex(s => s.name === sizeName));
  return { type: 'food', foodId, sizeIdx, name: f.name, kcal: f.sizes[sizeIdx].kcal };
};
