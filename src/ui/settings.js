import { h, fill } from './dom.js';
import { profileFields, profileComplete, blankProfile } from './setup.js';
import { shareOrDownload, canShareFiles, pickFile } from './files.js';
import { dailyTarget, waterHintMl } from '../target.js';
import { makeBackup, readBackup } from '../backup.js';
import { fmt } from '../day.js';
import { caloriesOn } from '../state.js';
import { dateKey, parseKey } from '../dates.js';

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

export function renderSettings(app) {
  const state = app.state;
  const st = state.settings;
  const msg = app.opts.msg;

  const cal = caloriesOn(state);
  const targetLine = h('div', { class: 'card bigtarget' });
  const waterHint = h('div', { class: 'muted small' });
  const drawTarget = () => {
    const p = state.profile;
    fill(waterHint, cal && p?.weightKg > 0 ? `Suggested: ${fmt(waterHintMl(p.weightKg))} ml (about 30 ml per kg).` : '');
    if (!cal) return;
    fill(targetLine, profileComplete(p) || p.targetOverride
      ? [h('span', { class: 'lbl' }, 'Daily target'),
        h('b', null, `${fmt(dailyTarget(p))} kcal`),
        h('div', { class: 'muted small' }, p.targetOverride ? 'Set by you.' : `Worked out from your details, ${fmt(p.deficit ?? 500)} kcal below what you burn.`)]
      : h('div', { class: 'muted' }, 'Fill in your details to see your daily target.'));
  };
  drawTarget();

  const switchCalories = on => {
    st.trackCalories = on;
    if (on && !state.profile) state.profile = blankProfile();
    app.commit();
  };

  const num = (label, value, onValue, attrs = {}) =>
    h('label', { class: 'field' }, h('span', null, label),
      h('input', { class: 'input', type: 'number', inputmode: 'numeric', value: value ?? '', ...attrs,
        oninput: e => { onValue(e.target.value === '' ? null : Number(e.target.value)); app.persist(); drawTarget(); } }));

  const days = h('div', { class: 'toggles' });
  const drawDays = () => fill(days, ...WEEKDAYS.map((d, i) => {
    const iso = i + 1;
    const on = st.workDays.includes(iso);
    return h('button', { class: on ? 'on' : '', 'aria-pressed': String(on), onclick: () => {
      st.workDays = on ? st.workDays.filter(x => x !== iso) : [...st.workDays, iso].sort();
      app.persist();
      drawDays();
    } }, d);
  }));
  drawDays();

  const lastBackup = st.lastBackupAt
    ? (() => {
        const days = Math.round((parseKey(app.today()) - parseKey(dateKey(new Date(st.lastBackupAt)))) / 86400000);
        return days <= 0 ? 'Last backup: today' : `Last backup: ${days} day${days === 1 ? '' : 's'} ago`;
      })()
    : 'Last backup: never';

  const backup = async mode => {
    try {
      await shareOrDownload(`food-timetable-backup-${app.today()}`, makeBackup(state, new Date()), mode);
      st.lastBackupAt = new Date().toISOString();
      app.opts = { msg: { text: mode === 'download' ? 'Backup saved to Downloads.' : 'Backup shared.' } };
      app.commit();
    } catch (e) {
      if (e?.name !== 'AbortError') { app.opts = { msg: { error: true, text: 'Couldn’t make the backup.' } }; app.render(); }
    }
  };

  const restore = async () => {
    let next;
    try {
      next = readBackup(await pickFile());
    } catch (e) {
      if (e?.message !== 'No file chosen.') { app.opts = { msg: { error: true, text: e.message } }; app.render(); }
      return;
    }
    if (!confirm('Replace everything on this phone with this backup?')) return;
    app.state = next;
    app.opts = { msg: { text: 'Backup restored.' } };
    app.commit();
  };

  return h('div', null,
    h('div', { class: 'topbar' },
      h('button', { class: 'linkbtn', onclick: () => app.go('today') }, '‹ Home'),
      h('h1', null, 'Settings')),
    msg ? h('div', { class: msg.error ? 'error' : 'notice' }, msg.text) : null,

    h('label', { class: 'card switchrow' },
      h('span', null, h('b', null, 'Track calories'), h('div', { class: 'muted small' },
        cal ? 'Shows how much you can still eat today and this week.' : 'Off: the app is a meal timetable only.')),
      h('input', { type: 'checkbox', role: 'switch', checked: cal, onchange: e => switchCalories(e.target.checked) })),
    cal ? [
      targetLine,
      h('h2', null, 'You'),
      profileFields(state.profile, changed => {
        // Merge only what changed, so other settings (like your own target) aren't overwritten.
        for (const [k, v] of Object.entries(changed)) {
          if (v === undefined) delete state.profile[k]; else state.profile[k] = v;
        }
        app.persist(); drawTarget();
      }),
      num('Set my own daily target (leave empty to work it out)', state.profile.targetOverride,
        v => { state.profile.targetOverride = v; }, { placeholder: fmt(dailyTarget({ ...state.profile, targetOverride: null })) }),
    ] : null,
    h('h2', null, 'Water'),
    num('Water target (ml a day)', st.waterTargetMl, v => { st.waterTargetMl = v ?? 2500; }),
    waterHint,

    h('h2', null, 'Meals'),
    h('div', { class: 'grid3' }, ['breakfast', 'lunch', 'supper'].map(slot =>
      h('label', { class: 'field' }, h('span', null, slot[0].toUpperCase() + slot.slice(1)),
        h('input', { class: 'input', type: 'time', value: st.mealTimes[slot],
          onchange: e => { if (e.target.value) { st.mealTimes[slot] = e.target.value; app.persist(); } } })))),
    h('div', { class: 'field' }, h('span', null, 'Work days (lunch at work)'), days),
    cal ? num('Usual work lunch (kcal)', st.workLunchKcal, v => { st.workLunchKcal = v ?? 600; }) : null,

    h('h2', null, 'Foods'),
    h('button', { class: 'btn block', onclick: () => app.go('foods') }, 'Edit foods and dishes ›'),

    h('h2', null, 'Backup'),
    h('p', { class: 'muted small' }, 'Your data lives only on this phone. Keep a backup somewhere safe.'),
    h('div', { class: 'actions', style: 'margin-top:0' },
      h('button', { class: 'btn', onclick: () => backup('download') }, 'Download backup'),
      canShareFiles() ? h('button', { class: 'btn', onclick: () => backup('auto') }, 'Share backup') : null,
      h('button', { class: 'btn ghost', onclick: restore }, 'Import backup')),
    h('p', { class: 'muted small' }, lastBackup),
  );
}

