import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dailyTarget, weeklyTarget, waterHintMl, bmr, WALK_CHOICES } from '../src/target.js';

const p = { weightKg: 82, heightCm: 175, age: 30, sex: 'male', activity: 'light', deficit: 500, targetOverride: null, waterTargetMl: 2500 };
test('bmr Mifflin-St Jeor', () => assert.equal(bmr(p), 1768.75));
test('daily target = bmr × activity − deficit, rounded to 50', () => assert.equal(dailyTarget(p), 1950));
test('override wins', () => assert.equal(dailyTarget({ ...p, targetOverride: 1800 }), 1800));
test('floor male 1500', () => assert.equal(dailyTarget({ ...p, deficit: 2000 }), 1500));
test('floor female 1200', () => assert.equal(dailyTarget({ ...p, sex: 'female', weightKg: 50, heightCm: 155, deficit: 1500 }), 1200));
test('no profile → 2000', () => assert.equal(dailyTarget(null), 2000));
test('weekly', () => assert.equal(weeklyTarget(p), 13650));
test('water hint', () => assert.equal(waterHintMl(82), 2500));
test('walk 60 min gives 1850', () => assert.equal(dailyTarget({ ...p, walkMin: 60 }), 1850));
test('walk 60 + 120 min exercise a week gives 1950', () => assert.equal(dailyTarget({ ...p, walkMin: 60, exerciseMinWeek: 120 }), 1950));
test('old profile without walkMin keeps its activity target', () => assert.equal(dailyTarget({ ...p, walkMin: null }), 1950));
test('walk 0 is allowed and is not treated as unset', () => assert.equal(dailyTarget({ ...p, walkMin: 0 }), 1600));
test('walking choices', () => assert.deepEqual(WALK_CHOICES, [0, 15, 30, 45, 60, 90]));
