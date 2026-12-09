import { h, fill, SLOT_LABEL } from './dom.js';
import { shareOrDownload, pickFile } from './files.js';
import { SLOTS, setCell, upsertFood } from '../state.js';
import { effectiveCell, cellKcal, cellName, copyWeek, clearWeek, weekPlannedTotal } from '../plan.js';
import { weeklyTarget } from '../target.js';
import { makePlan, readPlan, applyPlan } from '../backup.js';
import { weekStart, addDays, parseKey, weekdayIso } from '../dates.js';
import { fmt } from '../day.js';
import { WATER_ID } from '../foods.js';

const DAY_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const month = key => parseKey(key).toLocaleString('en-US', { month: 'short' });

export function weekLabel(ws) {
  const end = addDays(ws, 6);
  const a = parseKey(ws).getDate(), b = parseKey(end).getDate();
  return month(ws) === month(end) ? `${a}–${b} ${month(end)}` : `${a} ${month(ws)} – ${b} ${month(end)}`;
}

export function renderPlan(app) {
  const state = app.state;
  const ws = app.opts.weekStart || weekStart(app.selectedDate);
  const today = app.today();
  const msg = app.opts.msg;
  const setOpts = o => { app.opts = { ...app.opts, weekStart: ws, ...o }; app.render(); };
  const close = () => document.getElementById('overlay').replaceChildren();

  const total = weekPlannedTotal(state, ws);
  const target = weeklyTarget(state.profile);
  const isEmptyWeek = [...Array(7)].every((_, i) => !state.plans[addDays(ws, i)]);

  const grid = h('div', { class: 'pgrid' },
    h('span'),
    SLOTS.map(s => h('div', { class: 'hd' }, SLOT_LABEL[s], h('br'), state.settings.mealTimes[s])),
    [...Array(7)].map((_, i) => {
      const date = addDays(ws, i);
      return [
        h('div', { class: `day ${date === today ? 'today' : ''}` },
          h('div', { style: 'text-align:center;line-height:1.1' }, DAY_SHORT[i], h('br'), h('span', { class: 'muted small' }, parseKey(date).getDate()))),
        SLOTS.map(slot => cellButton(app, date, slot)),
      ];
    }));

  return h('div', null,
    h('div', { class: 'topbar' },
      h('button', { class: 'linkbtn', onclick: () => app.go('home') }, '‹ Home'),
      h('h1', null, 'Plan')),
    h('div', { class: 'weeknav' },
      h('button', { class: 'iconbtn', 'aria-label': 'Previous week', onclick: () => setOpts({ weekStart: addDays(ws, -7), msg: null }) }, '‹'),
      h('b', null, weekLabel(ws)),
      h('button', { class: 'iconbtn', 'aria-label': 'Next week', onclick: () => setOpts({ weekStart: addDays(ws, 7), msg: null }) }, '›')),
    msg ? h('div', { class: msg.error ? 'error' : 'notice' }, msg.text) : null,
    grid,
    h('div', { class: 'spread', style: 'margin-top:12px' },
      h('span', { class: 'muted' }, 'Planned'),
      h('b', { class: total <= target ? 'under' : 'over' }, `${fmt(total)} / ${fmt(target)}`)),
    h('div', { class: 'actions' },
      h('button', { class: 'btn', onclick: () => {
        if (!isEmptyWeek && !confirm('Replace this week’s plan with last week’s?')) return;
        copyWeek(state, addDays(ws, -7), ws);
        app.opts = { weekStart: ws, msg: { text: 'Copied last week’s plan.' } };
        app.commit();
      } }, 'Copy last week'),
      h('button', { class: 'btn', disabled: isEmptyWeek, onclick: () => {
        if (!confirm('Clear the whole week’s plan? Your food log stays.')) return;
        clearWeek(state, ws);
        app.opts = { weekStart: ws, msg: { text: 'Week cleared.' } };
        app.commit();
      } }, 'Clear week'),
      h('button', { class: 'btn', onclick: async () => {
        try {
          const how = await shareOrDownload(`plan-${ws}`, makePlan(state, ws));
          setOpts({ msg: { text: how === 'shared' ? 'Plan shared.' : 'Plan saved to Downloads. Send the file on WhatsApp.' } });
        } catch (e) {
          if (e?.name !== 'AbortError') setOpts({ msg: { error: true, text: 'Couldn’t share the plan.' } });
        }
      } }, 'Send plan'),
      h('button', { class: 'btn', onclick: () => importFlow(app, setOpts, close) }, 'Import plan')),
  );
}

function cellButton(app, date, slot) {
  const state = app.state;
  const cell = effectiveCell(state, date, slot);
  const open = () => openCellPicker(app, date, slot);
  if (!cell) return h('button', { class: 'cell empty', 'aria-label': `Plan ${SLOT_LABEL[slot]}`, onclick: open }, '+');
  if (cell.type === 'none') return h('button', { class: 'cell none', onclick: open }, '— none');
  if (cell.type === 'work') return h('button', { class: 'cell work', onclick: open }, 'Work', h('span', { class: 'k' }, `~${fmt(cellKcal(state, cell))}`));
  return h('button', { class: 'cell', onclick: open }, cellName(state, cell), h('span', { class: 'k' }, `~${fmt(cellKcal(state, cell))}`));
}

function openCellPicker(app, date, slot) {
  const state = app.state;
  const overlay = document.getElementById('overlay');
  const close = () => overlay.replaceChildren();
  const sheet = h('div', { class: 'sheet', role: 'dialog' });
  fill(overlay, h('div', { class: 'scrim', onclick: close }), sheet);
  const ui = { query: '', food: null, newDish: null };
  const isWorkday = state.settings.workDays.includes(weekdayIso(date));
  const set = cell => { setCell(state, date, slot, cell); close(); app.commit(); };
  const pickSize = (food, i) => set({ type: 'food', foodId: food.id, sizeIdx: i, name: food.name, kcal: food.sizes[i].kcal });
  const title = `${DAY_SHORT[weekdayIso(date) - 1]} ${parseKey(date).getDate()} · ${SLOT_LABEL[slot]}`;

  function drawNewDish() {
    const d = ui.newDish;
    const save = h('button', { class: 'btn primary grow', onclick: () => {
      const food = upsertFood(state, { name: d.name.trim(), kind: 'dish', sizes: [{ name: 'Plate', kcal: Number(d.kcal) }] });
      pickSize(food, 0);
    } }, 'Save dish');
    const check = () => { save.disabled = !(d.name.trim() && Number(d.kcal) > 0); };
    fill(sheet, h('div', { class: 'grab' }), h('b', null, 'New dish'),
      h('p', { class: 'muted small' }, 'A meal you cook, like “Rice + ndengu”. Enter rough kcal for a normal plate.'),
      h('label', { class: 'field' }, h('span', null, 'Name'), h('input', { class: 'input', value: d.name, oninput: e => { d.name = e.target.value; check(); } })),
      h('label', { class: 'field' }, h('span', null, 'kcal per normal plate'), h('input', { class: 'input', type: 'number', inputmode: 'numeric', value: d.kcal, oninput: e => { d.kcal = e.target.value; check(); } })),
      h('div', { class: 'row', style: 'margin-top:12px' }, h('button', { class: 'btn ghost', onclick: () => { ui.newDish = null; draw(); } }, 'Back'), save));
    check();
  }

  function draw() {
    if (ui.newDish) return drawNewDish();
    const list = h('div', { class: 'list' });
    const drawList = () => {
      const q = ui.query.trim().toLowerCase();
      const foods = state.foods
        .filter(f => !f.hidden && f.id !== WATER_ID && (!q || f.name.toLowerCase().includes(q)))
        .sort((a, b) => (a.kind === 'dish' ? 0 : 1) - (b.kind === 'dish' ? 0 : 1) || a.name.localeCompare(b.name));
      fill(list, ...foods.slice(0, 80).map(f => h('button', {
        onclick: () => { if (f.sizes.length === 1) pickSize(f, 0); else { ui.food = f; draw(); sheet.scrollTop = 0; } },
      },
        h('span', null, f.name, f.kind === 'dish' ? h('span', { class: 'muted small' }, ' · dish') : ''),
        h('span', { class: 'muted' }, f.sizes.length > 1 ? `${fmt(f.sizes[0].kcal)}–${fmt(f.sizes.at(-1).kcal)}` : fmt(f.sizes[0].kcal)))));
    };
    drawList();
    fill(sheet, 
      h('div', { class: 'grab' }),
      h('b', null, title),
      h('div', { class: 'row', style: 'flex-wrap:wrap;gap:0;margin:8px 0' },
        h('button', { class: 'chip', onclick: () => set({ type: 'none' }) }, '— None'),
        slot === 'lunch' ? h('button', { class: 'chip', onclick: () => set({ type: 'work' }) }, `Work lunch ~${fmt(state.settings.workLunchKcal)}`) : null,
        h('button', { class: 'chip', onclick: () => set(slot === 'lunch' && isWorkday ? { type: 'empty' } : null) }, 'Clear'),
        h('button', { class: 'chip', onclick: () => { ui.newDish = { name: ui.query, kcal: '' }; draw(); } }, '+ New dish')),
      ui.food ? h('div', null, h('div', { class: 'lbl', style: 'margin:8px 0 2px' }, ui.food.name),
        h('div', { class: 'sizes' }, ui.food.sizes.map((s, i) => h('button', { onclick: () => pickSize(ui.food, i) }, s.name, h('b', null, fmt(s.kcal)))))) : null,
      h('input', { class: 'search', type: 'search', placeholder: '🔍 Search your foods and dishes…', value: ui.query, style: 'margin-top:12px',
        oninput: e => { ui.query = e.target.value; drawList(); } }),
      list);
  }
  draw();
}

async function importFlow(app, setOpts, close) {
  let plan;
  try {
    plan = readPlan(await pickFile());
  } catch (e) {
    if (e?.message !== 'No file chosen.') setOpts({ msg: { error: true, text: e.message } });
    return;
  }
  const chosen = new Set(['supper']);
  const overlay = document.getElementById('overlay');
  const sheet = h('div', { class: 'sheet', role: 'dialog' });
  fill(overlay, h('div', { class: 'scrim', onclick: close }), sheet);
  const label = c => !c ? '' : c.type === 'none' ? '— none' : c.type === 'work' ? 'Work' : `${c.name} ~${fmt(c.kcal)}`;
  fill(sheet, 
    h('div', { class: 'grab' }),
    h('b', null, `Plan for ${weekLabel(plan.weekStart)}`),
    h('div', { class: 'pgrid', style: 'margin-top:10px' },
      h('span'), SLOTS.map(s => h('div', { class: 'hd' }, SLOT_LABEL[s])),
      plan.days.map((d, i) => [h('div', { class: 'day' }, DAY_SHORT[i]),
        SLOTS.map(s => h('div', { class: `cell ${d?.[s] ? '' : 'empty'}`, style: 'min-height:36px;font-size:11px' }, label(d?.[s])))])),
    h('div', { class: 'lbl', style: 'margin:14px 0 6px' }, 'Which meals to take'),
    h('div', { class: 'row' }, SLOTS.map(s => h('label', { class: 'row small' },
      h('input', { type: 'checkbox', checked: chosen.has(s), onchange: e => { if (e.target.checked) chosen.add(s); else chosen.delete(s); } }), SLOT_LABEL[s]))),
    h('p', { class: 'muted small' }, 'Only the ticked meals are replaced. Calories come from your own dish list where you have the same dish.'),
    h('div', { class: 'row', style: 'margin-top:10px' },
      h('button', { class: 'btn ghost', onclick: close }, 'Cancel'),
      h('button', { class: 'btn primary grow', onclick: () => {
        const { added } = applyPlan(app.state, plan, [...chosen]);
        close();
        app.opts = { weekStart: plan.weekStart, msg: { text: `Imported. ${added} new dish${added === 1 ? '' : 'es'} added.` } };
        app.commit();
      } }, 'Import')));
}
