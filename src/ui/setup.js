import { h, fill } from './dom.js';
import { WALK_CHOICES } from '../target.js';

const WALK_LABELS = { 0: 'None', 15: '15 min', 30: '30 min', 45: '45 min', 60: '1 hr', 90: '1½ hr+' };

/** A blank profile, for when calories are first switched on. */
export const blankProfile = () => ({
  weightKg: null, heightCm: null, age: null, sex: null, walkMin: null, exerciseMinWeek: 0, deficit: 500, targetOverride: null,
});

/** Profile fields for Settings. Calls onChange({ key: value }) with only what changed (undefined = remove). */
export function profileFields(profile, onChange) {
  const p = { ...profile };
  const num = (key, label, attrs = {}) =>
    h('label', { class: 'field' }, h('span', null, label),
      h('input', {
        class: 'input', type: 'number', inputmode: 'decimal', value: p[key] ?? '', ...attrs,
        oninput: e => { p[key] = e.target.value === '' ? null : Number(e.target.value); onChange({ [key]: p[key] }); },
      }));
  const pick = (key, options, cls = '') => {
    const wrap = h('div', { class: `choice ${cls}` });
    const draw = () => fill(wrap, ...options.map(([v, label]) =>
      h('button', { type: 'button', class: p[key] === v ? 'on' : '', onclick: () => {
        p[key] = v;
        const changed = { [key]: v };
        if (key === 'walkMin') { // walking time replaces the old activity level
          delete p.activity; changed.activity = undefined;
          wrap.parentElement?.querySelector('.walknote')?.remove();
        }
        draw(); onChange(changed);
      } }, label)));
    draw();
    return wrap;
  };
  return h('div', null,
    h('div', { class: 'grid3' }, num('weightKg', 'Weight (kg)', { min: 30, max: 250 }), num('heightCm', 'Height (cm)', { min: 120, max: 230 }), num('age', 'Age', { min: 14, max: 100 })),
    h('div', { class: 'field' }, h('span', null, 'Sex'), pick('sex', [['male', 'Male'], ['female', 'Female']], 'two')),
    h('div', { class: 'field' }, h('span', null, 'How much do you walk on a usual day?'),
      pick('walkMin', WALK_CHOICES.map(m => [m, WALK_LABELS[m]]), 'walk'),
      p.walkMin == null && p.activity
        ? h('div', { class: 'muted small walknote' }, 'Pick your walking time and your target will be worked out from it.')
        : null),
    num('exerciseMinWeek', 'Other exercise (minutes a week, optional)', { min: 0, max: 2000, step: 15 }),
    num('deficit', 'Calories below what you burn (deficit)', { min: 0, max: 1500, step: 50 }),
  );
}

export function profileComplete(p) {
  return !!(p && p.weightKg > 0 && p.heightCm > 0 && p.age > 0 && p.sex && (p.walkMin != null || p.activity));
}
