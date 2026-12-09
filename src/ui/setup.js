import { h, fill } from './dom.js';
import { dailyTarget, waterHintMl } from '../target.js';
import { fmt } from '../day.js';

export const ACTIVITY_LABELS = [
  ['sedentary', 'Mostly sitting'],
  ['light', 'Desk job + walking commute'],
  ['moderate', 'On my feet a lot'],
  ['active', 'Very active / manual work'],
];

/** Profile fields shared by setup and settings. Calls onChange(profile) on every edit. */
export function profileFields(profile, onChange) {
  const p = { ...profile };
  const num = (key, label, attrs = {}) =>
    h('label', { class: 'field' }, h('span', null, label),
      h('input', {
        class: 'input', type: 'number', inputmode: 'decimal', value: p[key] ?? '', ...attrs,
        oninput: e => { p[key] = e.target.value === '' ? null : Number(e.target.value); onChange({ ...p }); },
      }));
  const pick = (key, options, cls = '') => {
    const wrap = h('div', { class: `choice ${cls}` });
    const draw = () => fill(wrap, ...options.map(([v, label]) =>
      h('button', { type: 'button', class: p[key] === v ? 'on' : '', onclick: () => { p[key] = v; draw(); onChange({ ...p }); } }, label)));
    draw();
    return wrap;
  };
  return h('div', null,
    h('div', { class: 'grid3' }, num('weightKg', 'Weight (kg)', { min: 30, max: 250 }), num('heightCm', 'Height (cm)', { min: 120, max: 230 }), num('age', 'Age', { min: 14, max: 100 })),
    h('div', { class: 'field' }, h('span', null, 'Sex'), pick('sex', [['male', 'Male'], ['female', 'Female']], 'two')),
    h('div', { class: 'field' }, h('span', null, 'How active are you?'), pick('activity', ACTIVITY_LABELS)),
    num('deficit', 'Calories below what you burn (deficit)', { min: 0, max: 1500, step: 50 }),
  );
}

export function profileComplete(p) {
  return p && p.weightKg > 0 && p.heightCm > 0 && p.age > 0 && p.sex && p.activity;
}

export function renderSetup(app) {
  let profile = { weightKg: null, heightCm: null, age: null, sex: null, activity: 'light', deficit: 500, targetOverride: null, waterTargetMl: null };
  const summary = h('div', { class: 'card bigtarget' });
  const start = h('button', { class: 'btn primary block', disabled: true, onclick: () => {
    app.state.profile = { ...profile, waterTargetMl: waterHintMl(profile.weightKg) };
    app.commit();
  } }, 'Start');
  const update = p => {
    profile = p;
    const ok = profileComplete(p);
    start.disabled = !ok;
    fill(summary, ok
      ? h('div', null, h('span', { class: 'lbl' }, 'Your daily target'), h('b', null, `${fmt(dailyTarget(p))} kcal`),
          h('div', { class: 'muted small' }, `Water: ${fmt(waterHintMl(p.weightKg))} ml a day. You can change both later in Settings.`))
      : h('div', { class: 'muted' }, 'Fill in your details to see your daily target.'));
  };
  update(profile);
  return h('div', null,
    h('h1', null, 'Food Timetable'),
    h('p', { class: 'muted' }, 'A few details to work out how much you can eat each day.'),
    profileFields(profile, update),
    summary,
    start);
}
