// Today: the week strip, what's next, the day as a timeline, and water.
import { h, SLOT_LABEL, SLOT_ICON, SLOT_TINT } from './dom.js';
import { icon } from './icons.js';
import { openPlate } from './plate.js';
import { openEntrySheet } from './entrySheet.js';
import { lookOf, disc, itemsText, withQty } from './bits.js';
import { mealMarks } from '../week.js';
import { daySummary, slotStatus, eatAsPlanned, nextUp, countdownText, formatLeft, fmt, kcalText, totalText } from '../day.js';
import { cellItems } from '../plan.js';
import { SLOTS, addLog, caloriesOn } from '../state.js';
import { weekStart, addDays, parseKey, timeToMin } from '../dates.js';
import { WATER_ID } from '../foods.js';

const LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const SEGMENTS = 10;
const SWIPE_PX = 40;

const buzz = () => { try { navigator.vibrate?.(10); } catch { /* not supported */ } };

export function renderToday(app) {
  const state = app.state;
  const today = app.today();
  const sel = app.selectedDate;
  const cal = caloriesOn(state);
  const day = daySummary(state, sel, today);
  const d = parseKey(sel);
  const status = Object.fromEntries(SLOTS.map(slot => [slot, slotStatus(state, sel, slot, today)]));
  const eatenCount = SLOTS.filter(s => status[s].eaten).length;

  return h('div', { class: 'today' },
    h('div', { class: 'today-head' },
      h('div', null,
        h('div', { class: 'date-line' }, `${d.toLocaleString('en-US', { weekday: 'long' })}, ${d.getDate()} ${d.toLocaleString('en-US', { month: 'long' })}`),
        h('h1', { class: 'screen-title' }, sel === today ? 'Today' : d.toLocaleString('en-US', { weekday: 'long' }))),
      h('button', { class: 'icon-btn', 'aria-label': 'More', onclick: () => app.go('more') }, icon('sliders-horizontal'))),
    cal ? h('div', { class: `left-pill ${day.left < 0 ? 'over' : ''}` }, formatLeft(day.left)) : null,
    weekStrip(app, today),
    sel === today ? nextUpCard(app, today) : null,
    h('div', { class: 'spread day-head' }, h('div', { class: 'h2' }, 'Your day'),
      h('span', { class: 'muted' }, `${eatenCount} of ${SLOTS.length} meals eaten`)),
    timeline(app, sel, today, status, day, cal),
    waterCard(app, sel, today, day),
  );
}

function weekStrip(app, today) {
  const ws = weekStart(app.selectedDate);
  const move = n => { app.selectedDate = addDays(app.selectedDate, 7 * n); app.render(); };
  let startX = null;
  return h('div', {
    class: 'strip',
    onpointerdown: e => { startX = e.clientX; },
    onpointerup: e => {
      if (startX == null) return;
      const dx = e.clientX - startX;
      startX = null;
      if (Math.abs(dx) >= SWIPE_PX) move(dx < 0 ? 1 : -1);
    },
  }, [...Array(7)].map((_, i) => {
    const date = addDays(ws, i);
    const kind = date < today ? 'past' : date === today ? 'today' : 'future';
    const cls = ['circle', kind, date === app.selectedDate ? 'sel' : ''].join(' ');
    return h('button', { class: 'strip-day', 'aria-label': parseKey(date).toDateString(), 'aria-pressed': String(date === app.selectedDate),
      onclick: () => { app.selectedDate = date; app.render(); } },
    h('span', { class: `letter ${kind === 'today' ? 'now' : ''}` }, LETTERS[i]),
    h('span', { class: cls }, parseKey(date).getDate()),
    h('span', { class: 'marks' }, mealMarks(app.state, date, today).map(m => h('i', { class: m }))));
  }));
}

/** What a meal's plan says, as one line. */
function planText(state, cell) {
  if (!cell) return 'Nothing planned';
  if (cell.type === 'work') return 'At work';
  if (cell.type === 'none') return 'Skipped';
  return itemsText(cellItems(state, cell));
}

function nextUpCard(app, today) {
  const state = app.state;
  const nu = nextUp(state, today, app.now());
  if (!nu) return null;
  const work = nu.cell?.type === 'work';
  const planned = nu.cell && nu.cell.type !== 'none';
  return h('div', { class: 'dark-card next-up' },
    h('div', { class: 'spread' },
      h('div', { class: 'row', style: 'gap:10px' },
        h('span', { class: 'disc', style: `--d:30px;background:${SLOT_TINT[nu.slot]};color:var(--ink)` }, icon(work ? 'briefcase' : SLOT_ICON[nu.slot], { size: 16 })),
        h('span', { class: 'next-label' }, `Next up · ${SLOT_LABEL[nu.slot]}`)),
      h('span', { class: 'time-pill' }, nu.time)),
    h('div', { class: 'countdown' }, countdownText(nu)),
    h('div', { class: 'next-foods' }, planText(state, nu.cell)),
    h('div', { class: 'row next-actions' },
      planned
        ? h('button', { class: 'btn primary grow', onclick: () => { eatAsPlanned(state, today, nu.slot); buzz(); app.commit(); } }, icon('check'), 'Ate as planned')
        : h('button', { class: 'btn primary grow', onclick: () => openPlate(app, { date: today, slot: nu.slot }) }, icon('plus'), 'Add food'),
      h('button', { class: 'btn dark-ghost', onclick: () => openPlate(app, { date: today, slot: nu.slot }) }, icon('pencil'), 'Change')));
}

function timeline(app, sel, today, status, day, cal) {
  const state = app.state;
  const items = [];
  for (const slot of SLOTS) {
    const st = status[slot];
    if (sel < today && !st.eaten && !st.cell) continue; // nothing planned or eaten on a past day
    items.push({ time: st.eaten ? st.entries[0].time : state.settings.mealTimes[slot], kind: 'meal', slot, st });
  }
  // Snacks, drinks and water get their own small rows.
  for (const e of day.entries) if (e.slot === 'other' || e.foodId === WATER_ID) items.push({ time: e.time, kind: 'log', e });
  items.sort((a, b) => a.time.localeCompare(b.time) || (a.kind === 'meal' ? -1 : 1));

  const rows = [];
  const nowMin = timeToMin(app.now());
  let nowPlaced = sel !== today;
  for (const it of items) {
    if (!nowPlaced && timeToMin(it.time) > nowMin) { rows.push(nowRow(app)); nowPlaced = true; }
    rows.push(it.kind === 'log' ? smallRow(app, it.e, cal) : mealRow(app, it, sel, cal));
  }
  if (!nowPlaced) rows.push(nowRow(app));
  if (items.length === 0) rows.push(h('div', { class: 'muted tl-empty' }, 'Nothing logged this day.'));
  return h('div', { class: 'timeline' }, rows);
}

function nowRow(app) {
  return h('div', { class: 'tl-row now-row' }, h('span', { class: 'tl-time' }, app.now()), h('span', { class: 'tl-rail' }, h('i', { class: 'now-dot' })), h('span', { class: 'now-line' }));
}

function mealRow(app, { slot, st, time }, sel, cal) {
  const state = app.state;
  const label = SLOT_LABEL[slot];
  const open = () => openPlate(app, { date: sel, slot });
  if (st.cell?.type === 'none' && !st.eaten) {
    return h('button', { class: 'tl-row skipped', onclick: open },
      h('span', { class: 'tl-time' }, time),
      h('span', { class: 'tl-rail' }, h('span', { class: 'bubble', style: `--d:40px;background:${SLOT_TINT[slot]}` }, icon(SLOT_ICON[slot], { size: 20 }))),
      h('span', { class: 'tl-body' }, h('span', { class: 'tl-title' }, `${label} · skipped`)));
  }
  const work = st.cell?.type === 'work' || st.entries.some(e => !e.foodId && e.name === 'Work lunch');
  const planned = !st.eaten;
  const sub = st.eaten ? itemsText(st.entries) : planText(state, st.cell);
  let right = null;
  if (st.eaten) right = h('span', { class: 'tick' }, icon('check', { size: 16 }));
  else if (st.cell) right = h('span', { class: 'planned-label' }, 'Planned');
  let kcal = null;
  if (cal && st.eaten) kcal = totalText(st.entries.map(e => e.kcal));
  else if (cal && st.cell) kcal = `~${st.cell.type === 'meal' ? totalText(cellItems(state, st.cell).map(i => i.kcal)) : fmt(st.plannedKcal)}`;
  return h('div', { class: `tl-row meal ${planned ? 'is-planned' : ''}` },
    h('span', { class: 'tl-time' }, time),
    h('span', { class: 'tl-rail' }, h('span', { class: `bubble ${planned ? 'dashed' : ''}`, style: `--d:44px;background:${planned ? 'var(--bg)' : SLOT_TINT[slot]}` },
      icon(work ? 'briefcase' : SLOT_ICON[slot], { size: 22 }))),
    h('span', { class: 'tl-body' },
      h('button', { class: 'tl-main', onclick: open },
        h('span', { class: 'tl-title' }, label, work ? h('span', { class: 'tag-work' }, 'At work') : null),
        h('span', { class: `tl-sub ${st.cell || st.eaten ? '' : 'faint'}` }, sub)),
      st.eaten ? h('button', { class: 'add-link', onclick: open }, icon('plus', { size: 16 }), 'Add food') : null),
    h('span', { class: 'tl-right' }, right, kcal ? h('span', { class: 'tl-kcal' }, kcal) : null));
}

function smallRow(app, e, cal) {
  const water = e.foodId === WATER_ID;
  const sizeBit = e.sizeName && !['Each', 'Normal'].includes(e.sizeName) ? ` · ${e.sizeName}` : '';
  const text = water ? withQty(`${e.sizeName || 'Glass'} of water`, e.qty ?? 1) : `${withQty(e.name, e.qty ?? 1)}${sizeBit}`;
  return h('button', { class: 'tl-row mini', onclick: () => openEntrySheet(app, e.id) },
    h('span', { class: 'tl-time' }, e.time),
    h('span', { class: 'tl-rail' }, disc(lookOf(app.state, e), 28)),
    h('span', { class: 'tl-body' }, h('span', { class: 'tl-line' }, text)),
    cal && !water ? h('span', { class: 'tl-kcal' }, kcalText(e.kcal)) : null);
}

function waterCard(app, sel, today, day) {
  const t = day.waterTargetMl || 2500;
  const total = Math.min(SEGMENTS, Math.round((day.waterMl / t) * SEGMENTS));
  const plain = Math.min(total, Math.round((day.plainWaterMl / t) * SEGMENTS));
  const addGlass = () => {
    addLog(app.state, { date: sel, time: sel === today ? app.now() : '12:00', slot: 'other', foodId: WATER_ID, name: 'Water', sizeName: 'Glass', kcal: 0, ml: 250 });
    buzz();
    app.commit();
  };
  return h('div', { class: 'card water-card' },
    h('div', { class: 'spread' },
      h('div', { class: 'row', style: 'gap:8px' }, h('span', { style: 'color:var(--water)' }, icon('droplet')), h('b', { class: 'water-title' }, 'Water'),
        h('span', { class: 'muted' }, `${(day.waterMl / 1000).toFixed(1)} of ${(t / 1000).toFixed(1)} L`)),
      h('button', { class: 'pill glass-btn', onclick: addGlass }, icon('plus', { size: 16 }), 'Glass')),
    h('div', { class: 'segments' }, [...Array(SEGMENTS)].map((_, i) => h('i', { class: i < plain ? 'full' : i < total ? 'drinks' : '' }))));
}
