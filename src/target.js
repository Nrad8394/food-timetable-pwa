export const ACTIVITY = { sedentary: 1.2, light: 1.375, moderate: 1.55, active: 1.725 };
const FLOOR = { male: 1500, female: 1200 };
const FALLBACK = 2000;

/** Mifflin–St Jeor resting energy, kcal/day. */
export function bmr({ weightKg, heightCm, age, sex }) {
  return 10 * weightKg + 6.25 * heightCm - 5 * age + (sex === 'male' ? 5 : -161);
}

export function dailyTarget(profile) {
  if (!profile) return FALLBACK;
  if (profile.targetOverride != null && profile.targetOverride !== '') return Number(profile.targetOverride);
  const { weightKg, heightCm, age } = profile;
  if (![weightKg, heightCm, age].every(v => Number.isFinite(v) && v > 0)) return FALLBACK; // mid-edit in Settings
  const burn = bmr(profile) * (ACTIVITY[profile.activity] ?? ACTIVITY.light);
  const rounded = Math.round((burn - (Number(profile.deficit) || 0)) / 50) * 50;
  return Math.max(FLOOR[profile.sex] ?? FLOOR.female, rounded);
}

export function weeklyTarget(profile) {
  return 7 * dailyTarget(profile);
}

/** About 30 ml per kg, rounded to the nearest 100 ml. */
export function waterHintMl(weightKg) {
  return Math.round((30 * weightKg) / 100) * 100;
}
