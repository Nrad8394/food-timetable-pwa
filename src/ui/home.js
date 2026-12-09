import { h, ringGradient, SLOT_LABEL, SLOT_COLOR } from './dom.js';
import { openLogSheet } from './logSheet.js';
import { weekSummary } from '../week.js';
import { daySummary, slotStatus, eatAsPlanned, formatLeft, fmt, kcalText, totalText } from '../day.js';
import { cellName, cellItems } from '../plan.js';
import { SLOTS, addLog, caloriesOn } from '../state.js';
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
  const cal = caloriesOn(app.state);

  return h('div', null,
    header(app, week, ws, today, cal),
    openNote(week),
    strip(app, week, today, cal),
    cal ? plate(day, sel) : h('div', { class: 'dayname' }, dayTitle(sel, today)),
    waterBar(day),
    timeline(app, day, sel, today),
    h('button', { class: 'waterbtn', 'aria-label': 'Add a glass of water', onclick: () => addWater(app, sel, today) }, '+ 💧 glass'),
    h('button', { class: 'fab', 'aria-label': 'Log food', onclick: () => openLogSheet(app, { date: sel }) }, '+'),
  );
}

function dayTitle(sel, today) {
  const d = parseKey(sel);
  const name = d.toLocaleString('en-US', { weekday: 'long' });
  return sel === today ? `Today · ${name}` : `${name} ${d.getDate()} ${d.toLocaleString('en-US', { month: 'short' })}`;
}

function header(app, week, ws, today, cal) {
  const thisWeek = ws === weekStart(today);
  const label = thisWeek ? 'This week' : `Week of ${parseKey(ws).getDate()} ${parseKey(ws).toLocaleString('en-US', { month: 'short' })}`;
  const u = week.under;
  const move = n => () => { app.selectedDate = addDays(app.selectedDate, 7 * n); app.render(); };
  return h('div', { class: 'spread' },
    h('div', { class: 'row', style: 'gap:2px' },
      h('button', { class: 'iconbtn', 'aria-label': 'Previous week', onclick: move(-1) }, '‹'),
      h('span', { class: 'lbl' }, label),
      h('button', { class: 'iconbtn', 'aria-label': 'Next week', onclick: move(1) }, '›')),
    cal
      ? h('span', { class: u >= 0 ? 'under' : 'over', style: 'font-weight:600' }, `${fmt(Math.abs(u))} ${u >= 0 ? 'under' : 'over'} so far`)
      : h('span'),
    h('div', { class: 'row', style: 'gap:0' },
      h('button', { class: 'linkbtn', onclick: () => app.go('plan', { weekStart: ws }) }, 'Plan ›'),
      h('button', { class: 'iconbtn', 'aria-label': 'Settings', onclick: () => app.go('settings') }, '⚙')),
  );
}

function openNote(week) {
  const open = week.days.filter(d => d.kind === 'future').reduce((n, d) => n + d.openSlots, 0);
  return open > 0 ? h('div', { class: 'muted small', style: 'text-align:center' }, `${open} meal${open === 1 ? '' : 's'} not planned yet`) : null;
}

function strip(app, week, today, cal) {
  return h('div', { class: 'week' }, week.days.map((d, i) => {
    let ring, note;
    if (!cal) {
      // Timetable view: how many of the 3 meals are eaten (past, today) or planned (future).
      const n = d.kind === 'future' ? d.mealsPlanned : d.mealsEaten;
      ring = ringGradient([{ value: n, color: d.kind === 'future' ? 'var(--planned)' : 'var(--green)' }], SLOTS.length);
      note = h('span', { class: 'muted' }, `${n}/${SLOTS.length}`);
    } else if (d.kind === 'past' && d.noData) {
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
  const fromDrinks = day.waterMl - day.plainWaterMl;
  return h('div', null,
    h('div', { class: 'water' },
      '💧',
      h('div', { class: 'wb' },
        h('span', { style: `width:${plain}%;background:var(--water)` }),
        h('span', { style: `width:${drinks}%;background:var(--water-drinks)` })),
      `${(day.waterMl / 1000).toFixed(1)} / ${(t / 1000).toFixed(1)} L`),
    fromDrinks > 0 ? h('div', { class: 'muted small waternote' }, `${fmt(fromDrinks)} ml from drinks`) : null);
}

function timeline(app, day, sel, today) {
  const cal = caloriesOn(app.state);
  const mealTimes = app.state.settings.mealTimes;
  const items = [];
  for (const slot of SLOTS) {
    const st = slotStatus(app.state, sel, slot, today);
    if (sel < today && !st.eaten && !st.cell) continue; // nothing planned or eaten on a past day
    items.push({ time: mealTimes[slot], kind: 'meal', slot, st });
  }
  // Snacks, drinks and water between meals are their own small cards.
  for (const e of day.entries) {
    if (e.slot === 'other' || e.foodId === WATER_ID) items.push({ time: e.time, kind: 'log', e });
  }
  items.sort((a, b) => a.time.localeCompare(b.time) || (a.kind === 'meal' ? -1 : 1));

  const rows = [];
  const nowMin = timeToMin(app.now());
  let nowPlaced = sel !== today;
  for (const it of items) {
    if (!nowPlaced && timeToMin(it.time) > nowMin) { rows.push(nowMarker(app)); nowPlaced = true; }
    rows.push(it.kind === 'log' ? logRow(app, it.e, cal) : mealCard(app, it, sel, cal));
  }
  if (!nowPlaced) rows.push(nowMarker(app));
  if (items.length === 0) rows.push(h('div', { class: 'emptyday' }, 'Nothing eaten or planned.'));
  return h('div', { class: 'tl' }, rows);
}

function nowMarker(app) {
  return h('div', { class: 'now' }, `● NOW ${app.now()}`);
}

const entrySub = e => [e.sizeName, e.ml && !/ml$/.test(e.sizeName || '') ? `${fmt(e.ml)} ml` : ''].filter(Boolean).join(' · ');

function logRow(app, e, cal) {
  const sub = entrySub(e);
  return h('div', { class: 'ev', style: `--dot:${e.foodId === WATER_ID ? 'var(--water)' : 'var(--accent)'}` },
    h('span', { class: 't' }, e.time),
    h('button', { class: 'tc', onclick: () => openLogSheet(app, { date: e.date, entryId: e.id }) },
      h('div', { class: 'grow' }, h('div', null, e.name), sub && h('div', { class: 'sub' }, sub)),
      cal && e.foodId !== WATER_ID ? h('b', null, kcalText(e.kcal)) : null));
}

/** A meal's kcal total; "?" marks foods with unknown kcal. */
const mealTotalText = st => totalText(st.entries.map(e => e.kcal));
/** A planned meal's estimate, the same way. */
const plannedTotalText = (state, st) => (st.cell?.type === 'meal' ? totalText(cellItems(state, st.cell).map(it => it.kcal)) : fmt(st.plannedKcal));

/** One card per meal: its foods if eaten, its plan if not, or a row to add food. */
function mealCard(app, { slot, st, time }, sel, cal) {
  const label = SLOT_LABEL[slot];
  const add = h('button', { class: 'linkbtn addfood', onclick: () => openLogSheet(app, { date: sel, slot }) }, '+ add food');
  let card;
  if (st.eaten) {
    card = h('div', { class: 'tc meal' },
      h('div', { class: 'mhead' }, h('b', null, label), cal ? h('b', null, mealTotalText(st)) : null),
      st.entries.map(e => h('button', { class: 'mrow', onclick: () => openLogSheet(app, { date: e.date, entryId: e.id }) },
        h('span', { class: 'grow' }, e.name, entrySub(e) ? h('span', { class: 'sub' }, ` · ${entrySub(e)}`) : null),
        cal ? h('span', { class: 'k' }, kcalText(e.kcal)) : null)),
      add);
  } else if (st.cell?.type === 'none') {
    card = h('div', { class: 'tc meal planned' },
      h('div', { class: 'mhead' }, h('span', null, `${label} · skipped`)), add);
  } else if (st.cell) {
    const title = st.cell.type === 'work' ? 'Work lunch' : label;
    card = h('div', { class: 'tc meal planned' },
      h('div', { class: 'mhead' }, h('span', null, h('b', null, title), h('span', { class: 'sub' }, ' · planned')),
        cal ? h('span', { class: 'muted' }, `~${plannedTotalText(app.state, st)}`) : null),
      st.cell.type === 'meal' ? h('div', { class: 'sub' }, cellName(app.state, st.cell)) : null,
      h('div', { class: 'row', style: 'gap:6px;margin-top:6px' },
        h('button', { class: 'chip ate', onclick: () => { eatAsPlanned(app.state, sel, slot); app.commit(); } }, '✓ Ate as planned'),
        add));
  } else {
    card = h('button', { class: 'tc meal emptymeal', onclick: () => openLogSheet(app, { date: sel, slot }) },
      h('span', null, label), h('span', { class: 'addfood' }, '+ add food'));
  }
  return h('div', { class: 'ev', style: `--dot:${SLOT_COLOR[slot]}` }, h('span', { class: 't' }, time), card);
}

function addWater(app, sel, today) {
  const time = sel === today ? app.now() : '12:00';
  addLog(app.state, { date: sel, time, slot: 'other', foodId: WATER_ID, name: 'Water', sizeName: 'Glass', kcal: 0, ml: 250 });
  app.commit();
}
