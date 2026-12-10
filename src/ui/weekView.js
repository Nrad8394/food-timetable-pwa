// Week: one card per day with its three meals; send, copy and import the week's plan.
import { h, fill, SLOT_LABEL } from './dom.js';
import { icon } from './icons.js';
import { openLayer } from './layers.js';
import { openPlate } from './plate.js';
import { shortName, withQty } from './bits.js';
import { shareOrDownload, pickFile } from './files.js';
import { SLOTS, caloriesOn } from '../state.js';
import { cellItems, copyWeek, clearWeek, dayPlannedKcal } from '../plan.js';
import { slotStatus, daySummary, fmt } from '../day.js';
import { makePlan, readPlan, applyPlan } from '../backup.js';
import { weekStart, addDays, parseKey } from '../dates.js';

const DAY_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const DOT = { breakfast: 'var(--dot-bkfst)', lunch: 'var(--dot-lunch)', supper: 'var(--dot-supper)' };
const month = key => parseKey(key).toLocaleString('en-US', { month: 'short' });

export function weekLabel(ws) {
  const end = addDays(ws, 6);
  const a = parseKey(ws).getDate(), b = parseKey(end).getDate();
  return month(ws) === month(end) ? `${a}–${b} ${month(end)}` : `${a} ${month(ws)} – ${b} ${month(end)}`;
}

function weekTitle(ws, today) {
  const diff = Math.round((parseKey(ws) - parseKey(weekStart(today))) / (7 * 86400000));
  if (diff === 0) return 'This week';
  if (diff === 1) return 'Next week';
  if (diff === -1) return 'Last week';
  return `Week of ${parseKey(ws).getDate()} ${month(ws)}`;
}

const names = items => items.map(i => withQty(shortName(i.name), i.qty ?? 1)).join(', ');

/** One meal line: what was eaten (today and before), else what's planned, else a dashed pill. */
function mealLine(app, date, slot, today) {
  const st = slotStatus(app.state, date, slot, today);
  const open = () => openPlate(app, { date, slot });
  let text = null;
  let dot = DOT[slot];
  if (st.eaten && date <= today) text = names(st.entries);
  else if (st.cell?.type === 'work') { text = 'Work lunch'; dot = 'var(--water)'; } else if (st.cell?.type === 'none') { text = 'Skipped'; dot = 'var(--ink-3)'; } else if (st.cell?.type === 'meal') text = names(cellItems(app.state, st.cell));
  if (!text) {
    return h('button', { class: 'plan-pill', onclick: open }, icon('plus', { size: 16 }), `${date > today ? 'Plan' : 'Add'} ${SLOT_LABEL[slot].toLowerCase()}`);
  }
  return h('button', { class: 'meal-line', onclick: open }, h('i', { class: 'dot', style: `background:${dot}` }), h('span', null, text));
}

function dayCard(app, date, i, today) {
  const state = app.state;
  const kind = date < today ? 'past' : date === today ? 'today' : 'future';
  const statuses = SLOTS.map(slot => slotStatus(state, date, slot, today));
  const allDone = statuses.every(st => st.eaten || st.cell?.type === 'none');
  let total = null;
  if (caloriesOn(state)) {
    if (kind === 'future') total = dayPlannedKcal(state, date);
    else { const d = daySummary(state, date, today); total = d.eaten + (kind === 'today' ? d.savedTotal : 0); }
  }
  return h('div', { class: `day-card ${kind}` },
    h('button', { class: 'day-date', onclick: () => { app.selectedDate = date; app.go('today'); } },
      h('span', { class: 'dname' }, DAY_SHORT[i]), h('span', { class: 'dnum' }, parseKey(date).getDate())),
    h('div', { class: 'day-meals' }, SLOTS.map(slot => mealLine(app, date, slot, today))),
    h('div', { class: 'day-side' },
      kind === 'past' && allDone ? h('span', { class: 'tick' }, icon('check', { size: 16 })) : null,
      total != null ? h('span', { class: 'day-kcal' }, fmt(total)) : null));
}

export function renderWeek(app) {
  const state = app.state;
  const today = app.today();
  const ws = app.opts.weekStart || weekStart(app.selectedDate);
  const msg = app.opts.msg;
  const setOpts = o => { app.opts = { ...app.opts, weekStart: ws, ...o }; app.render(); };
  const isEmptyWeek = [...Array(7)].every((_, i) => !state.plans[addDays(ws, i)]);

  const moreMenu = () => {
    const sheet = h('div', { 'aria-label': 'Week options' });
    const close = openLayer(sheet, { kind: 'sheet' });
    fill(sheet, h('div', { class: 'grab' }), h('div', { class: 'h2' }, weekLabel(ws)),
      h('button', { class: 'btn white block', style: 'margin-top:14px;color:var(--accent)', disabled: isEmptyWeek, onclick: () => {
        if (!confirm('Clear the whole week’s plan? Your food log stays.')) return;
        clearWeek(state, ws);
        close();
        app.opts = { weekStart: ws, msg: { text: 'Week cleared.' } };
        app.commit();
      } }, icon('trash-2'), 'Clear week'));
  };

  return h('div', { class: 'week-view' },
    h('div', { class: 'today-head' },
      h('div', null, h('div', { class: 'date-line' }, weekLabel(ws)), h('h1', { class: 'screen-title' }, weekTitle(ws, today))),
      h('div', { class: 'row', style: 'gap:8px' },
        h('button', { class: 'icon-btn', 'aria-label': 'Previous week', onclick: () => setOpts({ weekStart: addDays(ws, -7), msg: null }) }, icon('chevron-left')),
        h('button', { class: 'icon-btn', 'aria-label': 'Next week', onclick: () => setOpts({ weekStart: addDays(ws, 7), msg: null }) }, icon('chevron-right')),
        h('button', { class: 'icon-btn', 'aria-label': 'Week options', onclick: moreMenu }, icon('ellipsis')))),
    msg ? h('div', { class: msg.error ? 'error' : 'notice' }, msg.text) : null,
    h('div', { class: 'day-cards' }, [...Array(7)].map((_, i) => dayCard(app, addDays(ws, i), i, today))),
    h('button', { class: 'btn primary block big', onclick: async () => {
      try {
        const how = await shareOrDownload(`plan-${ws}`, makePlan(state, ws));
        setOpts({ msg: { text: how === 'shared' ? 'Plan shared.' : 'Plan saved to Downloads. Send the file on WhatsApp.' } });
      } catch (e) {
        if (e?.name !== 'AbortError') setOpts({ msg: { error: true, text: 'Couldn’t share the plan.' } });
      }
    } }, icon('send'), 'Send this week'),
    h('div', { class: 'grid2 week-actions' },
      h('button', { class: 'btn white', onclick: () => {
        if (!isEmptyWeek && !confirm('Replace this week’s plan with last week’s?')) return;
        copyWeek(state, addDays(ws, -7), ws);
        app.opts = { weekStart: ws, msg: { text: 'Copied last week’s plan.' } };
        app.commit();
      } }, icon('copy'), 'Copy last week'),
      h('button', { class: 'btn white', onclick: () => importFlow(app, setOpts) }, icon('download'), 'Import')));
}

async function importFlow(app, setOpts) {
  let plan;
  try {
    plan = readPlan(await pickFile());
  } catch (e) {
    if (e?.message !== 'No file chosen.') setOpts({ msg: { error: true, text: e.message } });
    return;
  }
  const chosen = new Set(['supper']);
  const sheet = h('div', { 'aria-label': 'Import plan' });
  const close = openLayer(sheet, { kind: 'sheet' });
  const label = c => (!c ? '—' : c.type === 'none' ? 'Skipped' : c.type === 'work' ? 'Work lunch' : c.items.map(it => shortName(it.name)).join(', '));
  fill(sheet,
    h('div', { class: 'grab' }),
    h('div', { class: 'h2' }, `Plan for ${weekLabel(plan.weekStart)}`),
    h('div', { class: 'card import-days' }, plan.days.map((d, i) => h('div', { class: 'import-day' },
      h('b', null, DAY_SHORT[i]),
      h('div', null, SLOTS.map(s => h('div', { class: 'meal-line static' }, h('i', { class: 'dot', style: `background:${DOT[s]}` }), h('span', null, label(d?.[s])))))))),
    h('div', { class: 'field' }, h('span', null, 'Which meals to take'),
      h('div', { class: 'pills-wrap' }, SLOTS.map(s => {
        const b = h('button', { class: `pill ${chosen.has(s) ? 'on' : 'soft'}`, onclick: () => {
          if (chosen.has(s)) chosen.delete(s); else chosen.add(s);
          b.className = `pill ${chosen.has(s) ? 'on' : 'soft'}`;
        } }, SLOT_LABEL[s]);
        return b;
      }))),
    h('p', { class: 'muted small' }, caloriesOn(app.state)
      ? 'Only the chosen meals are replaced. Calories come from your own dish list where you have the same dish.'
      : 'Only the chosen meals are replaced.'),
    h('div', { class: 'row', style: 'margin-top:10px' },
      h('button', { class: 'btn white', onclick: close }, 'Cancel'),
      h('button', { class: 'btn primary grow', onclick: () => {
        const { added } = applyPlan(app.state, plan, [...chosen]);
        close();
        app.opts = { weekStart: plan.weekStart, msg: { text: `Imported. ${added} new dish${added === 1 ? '' : 'es'} added.` } };
        app.commit();
      } }, 'Import')));
}
