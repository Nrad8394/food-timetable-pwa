export const ACTIVITY = { sedentary: 1.2, light: 1.375, moderate: 1.55, active: 1.725 };
export const WALK_CHOICES = [0, 15, 30, 45, 60, 90];
const FLOOR = { male: 1500, female: 1200 };
const WALK_KCAL_PER_KG_HOUR = 2.5; // brisk walking ≈ 3.5 METs, minus the 1 MET already counted at rest
const EXERCISE_KCAL_PER_KG_HOUR = 5; // ≈ 6 METs, net

/** kcal burned in a day: resting × 1.2 plus walking and exercise, or the old activity factor if walking isn't set. */
function dailyBurn(profile) {
  if (profile.walkMin == null) return bmr(profile) * (ACTIVITY[profile.activity] ?? ACTIVITY.light);
  const kg = profile.weightKg;
  const walking = WALK_KCAL_PER_KG_HOUR * kg * (Number(profile.walkMin) / 60);
  const exercise = EXERCISE_KCAL_PER_KG_HOUR * kg * ((Number(profile.exerciseMinWeek) || 0) / 60 / 7);
  return bmr(profile) * ACTIVITY.sedentary + walking + exercise;
}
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
  const burn = dailyBurn(profile);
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
