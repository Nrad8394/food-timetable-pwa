import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dailyTarget, weeklyTarget, waterHintMl, bmr } from '../src/target.js';

const p = { weightKg: 82, heightCm: 175, age: 30, sex: 'male', activity: 'light', deficit: 500, targetOverride: null, waterTargetMl: 2500 };
test('bmr Mifflin-St Jeor', () => assert.equal(bmr(p), 1768.75));
test('daily target = bmr × activity − deficit, rounded to 50', () => assert.equal(dailyTarget(p), 1950));
test('override wins', () => assert.equal(dailyTarget({ ...p, targetOverride: 1800 }), 1800));
test('floor male 1500', () => assert.equal(dailyTarget({ ...p, deficit: 2000 }), 1500));
test('floor female 1200', () => assert.equal(dailyTarget({ ...p, sex: 'female', weightKg: 50, heightCm: 155, deficit: 1500 }), 1200));
test('no profile → 2000', () => assert.equal(dailyTarget(null), 2000));
test('weekly', () => assert.equal(weeklyTarget(p), 13650));
test('water hint', () => assert.equal(waterHintMl(82), 2500));
