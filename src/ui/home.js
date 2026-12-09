import { h, ringGradient, SLOT_LABEL, SLOT_COLOR } from './dom.js';
import { openLogSheet } from './logSheet.js';
import { weekSummary } from '../week.js';
import { daySummary, slotStatus, tickMeal, formatLeft, fmt } from '../day.js';
import { cellName } from '../plan.js';
import { SLOTS, addLog, setDone } from '../state.js';
import { weekStart, addDays, parseKey, timeToMin } from '../dates.js';
import { WATER_ID } from '../foods.js';

const DAY_LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function renderHome(app) {
  const today = app.today();
  const sel = app.selectedDate;
  const ws = weekStart(sel);
  const week = weekSummary(app.state, ws, today);
  const day = daySummary(app.state, sel, today);

  return h('div', null,
    header(app, week, ws, today),
    openNote(week),
    strip(app, week, today),
    plate(day, sel),
    waterBar(day),
    timeline(app, day, sel, today),
    h('button', { class: 'waterbtn', 'aria-label': 'Add a glass of water', onclick: () => addWater(app, sel, today) }, '+ 💧 glass'),
    h('button', { class: 'fab', 'aria-label': 'Log food', onclick: () => openLogSheet(app, { date: sel }) }, '+'),
  );
}

function header(app, week, ws, today) {
  const thisWeek = ws === weekStart(today);
  const label = thisWeek ? 'This week' : `Week of ${parseKey(ws).getDate()} ${parseKey(ws).toLocaleString('en-US', { month: 'short' })}`;
  const u = week.under;
  const move = n => () => { app.selectedDate = addDays(app.selectedDate, 7 * n); app.render(); };
  return h('div', { class: 'spread' },
    h('div', { class: 'row', style: 'gap:2px' },
      h('button', { class: 'iconbtn', 'aria-label': 'Previous week', onclick: move(-1) }, '‹'),
      h('span', { class: 'lbl' }, label),
      h('button', { class: 'iconbtn', 'aria-label': 'Next week', onclick: move(1) }, '›')),
    h('span', { class: u >= 0 ? 'under' : 'over', style: 'font-weight:600' }, u >= 0 ? `${fmt(u)} under` : `${fmt(-u)} over`),
    h('div', { class: 'row', style: 'gap:0' },
      h('button', { class: 'linkbtn', onclick: () => app.go('plan', { weekStart: ws }) }, 'Plan ›'),
      h('button', { class: 'iconbtn', 'aria-label': 'Settings', onclick: () => app.go('settings') }, '⚙')),
  );
}

function openNote(week) {
  const open = week.days.filter(d => d.kind === 'future').reduce((n, d) => n + d.openSlots, 0);
  return open > 0 ? h('div', { class: 'muted small', style: 'text-align:center' }, `${open} meal${open === 1 ? '' : 's'} not planned yet`) : null;
}

function strip(app, week, today) {
  return h('div', { class: 'week' }, week.days.map((d, i) => {
    let ring, note;
    if (d.kind === 'past' && d.noData) {
      ring = 'var(--empty)';
      note = h('span', { class: 'muted' }, '—');
    } else if (d.kind === 'past') {
      ring = ringGradient([{ value: d.total, color: d.diff >= 0 ? 'var(--green)' : 'var(--accent)' }], d.target);
      const over = d.total - d.target;
      note = h('span', { class: over > 0 ? 'over' : 'under' }, over > 0 ? `+${fmt(over)}` : `−${fmt(-over)}`);
    } else if (d.kind === 'today') {
      const s = daySummary(app.state, d.date, today);
      ring = ringGradient([{ value: s.eaten, color: 'var(--accent)' }, ...SLOTS.map(k => ({ value: s.saved[k], color: SLOT_COLOR[k] }))], s.target);
      note = h('span', { class: s.left < 0 ? 'over' : '' }, s.left < 0 ? `+${fmt(-s.left)}` : fmt(s.left));
    } else {
      ring = ringGradient([{ value: d.total, color: 'var(--planned)' }], d.target);
      note = h('span', { class: 'muted' }, d.openSlots > 0 ? `${d.openSlots} open` : 'plan');
    }
    const cls = ['d', d.kind, d.date === app.selectedDate ? 'sel' : '', d.date === today ? 'today' : ''].join(' ');
    return h('button', { class: cls, onclick: () => { app.selectedDate = d.date; app.render(); } },
      h('b', null, DAY_LETTERS[i]),
      h('div', { class: 'ring mini', style: `background:${ring}` }, h('div', { class: 'hole' })),
      note);
  }));
}

function plate(day, sel) {
  const over = day.left < 0;
  const bg = over
    ? 'var(--accent)'
    : ringGradient([{ value: day.eaten, color: 'var(--accent)' }, ...SLOTS.map(k => ({ value: day.saved[k], color: SLOT_COLOR[k] }))], day.target);
  const dayName = DAY_NAMES[(parseKey(sel).getDay() + 6) % 7];
  return h('div', { class: 'plate' },
    h('div', { class: 'ring big', style: `background:${bg}` },
      h('div', { class: 'hole' }, h('b', null, fmt(Math.abs(day.left))), h('span', null, over ? 'over' : 'left'))),
    h('div', { class: 'legend' },
      h('div', null, h('span', { class: 'sw', style: 'background:var(--accent)' }), `Eaten ${fmt(day.eaten)}`),
      SLOTS.filter(k => day.saved[k] > 0).map(k =>
        h('div', null, h('span', { class: 'sw', style: `background:${SLOT_COLOR[k]}` }), `${SLOT_LABEL[k]} saved ${fmt(day.saved[k])}`)),
      h('div', { class: 'muted' }, `${dayName} · target ${fmt(day.target)}`),
      h('div', { class: over ? 'over' : 'muted', style: 'font-weight:600' }, formatLeft(day.left))),
  );
}

function waterBar(day) {
  const t = day.waterTargetMl || 2500;
  const plain = Math.min(100, (day.plainWaterMl / t) * 100);
  const drinks = Math.min(100 - plain, ((day.waterMl - day.plainWaterMl) / t) * 100);
  return h('div', { class: 'water', title: `${fmt(day.waterMl - day.plainWaterMl)} ml from drinks` },
    '💧',
    h('div', { class: 'wb' },
      h('span', { style: `width:${plain}%;background:var(--water)` }),
      h('span', { style: `width:${drinks}%;background:var(--water-drinks)` })),
    `${(day.waterMl / 1000).toFixed(1)} / ${(t / 1000).toFixed(1)} L`);
}

function timeline(app, day, sel, today) {
  const items = day.entries.map(e => ({ time: e.time, kind: 'log', e }));
  for (const slot of SLOTS) {
    const st = slotStatus(app.state, sel, slot, today);
    if (st.cell && !st.done && st.cell.type !== 'none') {
      items.push({ time: app.state.settings.mealTimes[slot], kind: 'plan', slot, st });
    }
  }
  items.sort((a, b) => a.time.localeCompare(b.time) || (a.kind === 'log' ? -1 : 1));

  const rows = [];
  const nowMin = timeToMin(app.now());
  let nowPlaced = sel !== today;
  for (const it of items) {
    if (!nowPlaced && timeToMin(it.time) > nowMin) { rows.push(nowMarker(app)); nowPlaced = true; }
    rows.push(it.kind === 'log' ? logRow(app, it.e) : planRow(app, it, sel, today));
  }
  if (!nowPlaced) rows.push(nowMarker(app));
  if (items.length === 0) rows.push(h('div', { class: 'emptyday' }, 'Nothing logged or planned yet.'));
  return h('div', { class: 'tl' }, rows);
}

function nowMarker(app) {
  return h('div', { class: 'now' }, `● NOW ${app.now()}`);
}

function logRow(app, e) {
  const dot = SLOT_COLOR[e.slot] || 'var(--accent)';
  const sub = [e.sizeName, e.ml && !/ml$/.test(e.sizeName) ? `${fmt(e.ml)} ml` : '', e.slot !== 'other' ? SLOT_LABEL[e.slot] : ''].filter(Boolean).join(' · ');
  return h('div', { class: 'ev', style: `--dot:${dot}` },
    h('span', { class: 't' }, e.time),
    h('button', { class: 'tc', onclick: () => openLogSheet(app, { date: e.date, entryId: e.id }) },
      h('div', { class: 'grow' }, h('div', null, e.name), sub && h('div', { class: 'sub' }, sub)),
      h('b', null, fmt(e.kcal))));
}

function planRow(app, it, sel, today) {
  const { slot, st } = it;
  const name = cellName(app.state, st.cell);
  const remaining = Math.max(0, st.plannedKcal - st.loggedKcal);
  const sub = st.loggedKcal > 0 ? `${SLOT_LABEL[slot]} · ${fmt(st.loggedKcal)} logged so far` : `${SLOT_LABEL[slot]} · planned`;
  const tickTime = sel === today ? app.now() : app.state.settings.mealTimes[slot];
  return h('div', { class: 'ev', style: `--dot:${SLOT_COLOR[slot]}` },
    h('span', { class: 't' }, it.time),
    h('div', { class: 'tc planned' },
      st.loggedKcal === 0
        ? h('button', { class: 'tick', 'aria-label': `Ate ${name} as planned`, onclick: () => { tickMeal(app.state, sel, slot, tickTime); app.commit(); } }, '✓')
        : null,
      h('button', { class: 'grow', style: 'border:0;background:none;text-align:left;padding:0', onclick: () => openLogSheet(app, { date: sel, slot }) },
        h('div', null, name), h('div', { class: 'sub' }, sub)),
      st.loggedKcal > 0
        ? h('button', { class: 'donebtn', onclick: () => { setDone(app.state, sel, slot, true); app.commit(); } }, 'Done')
        : h('span', { class: 'muted' }, `~${fmt(remaining)}`)));
}

function addWater(app, sel, today) {
  const time = sel === today ? app.now() : '12:00';
  addLog(app.state, { date: sel, time, slot: 'other', foodId: WATER_ID, name: 'Water', sizeName: 'Glass', kcal: 0, ml: 250 });
  app.commit();
}
