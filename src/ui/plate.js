// Build Plate: add food by tapping tiles onto a plate, then save the meal once.
import { h, fill, SLOT_LABEL, SLOT_ICON } from './dom.js';
import { icon } from './icons.js';
import { openLayer } from './layers.js';
import { openPortion } from './portion.js';
import { openNewFood } from './newFood.js';
import { lookOf, disc, shortName, withQty } from './bits.js';
import { CATS } from '../cats.js';
import { findFood, setCell, caloriesOn } from '../state.js';
import {
  loadPlate, savePlate, savePlanPlate, quickFills, usualFoods, tileFoods, addFood, itemKcal, plateModeFor,
} from '../plate.js';
import { defaultSlot, totalText } from '../day.js';
import { parseKey } from '../dates.js';
import { qtyText } from '../qty.js';

const SLOT_KEYS = ['breakfast', 'lunch', 'supper', 'other'];
const PLAN_SLOTS = ['breakfast', 'lunch', 'supper'];
const MAX_STICKERS = 6;

// Sticker centres from the plate's centre, in px, by how many foods are on it.
const HEX = [...Array(6)].map((_, i) => {
  const a = (-90 + i * 60) * (Math.PI / 180);
  return [Math.round(Math.cos(a) * 68), Math.round(Math.sin(a) * 68)];
});
const LAYOUT = {
  1: [[0, 0]],
  2: [[-50, 0], [50, 0]],
  3: [[0, -48], [-54, 30], [54, 30]],
  4: [[-48, -46], [48, -46], [-48, 46], [48, 46]],
  5: HEX.slice(0, 5),
  6: HEX,
};

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const buzz = () => { try { navigator.vibrate?.(10); } catch { /* not supported */ } };

const dayLabel = (date, today) => {
  if (date === today) return 'Today';
  const d = parseKey(date);
  return `${d.toLocaleString('en-US', { weekday: 'short' })} ${d.getDate()}`;
};

/**
 * Open Build Plate for a day and meal. Future days plan the meal; today and past days log it.
 * slot defaults to the meal nearest now (today) or Snack; Snack isn't planned, so plan mode uses Supper.
 */
export function openPlate(app, { date, slot } = {}) {
  const state = app.state;
  const today = app.today();
  const mode = plateModeFor(date, today);
  const cal = caloriesOn(state);
  slot ??= date === today ? defaultSlot(state, date, app.now()) : 'other';
  if (mode === 'plan' && !PLAN_SLOTS.includes(slot)) slot = 'supper';

  // What was loaded, and from which meal. Until the plate is changed, switching meals loads that meal instead;
  // after a change, switching keeps the plate and saving moves it.
  let loaded = loadPlate(state, { date, slot, mode, todayKey: today });
  let startSlot = slot;
  let editing = mode === 'log' && loaded.replaceIds.length > 0;
  let dirty = false;
  const slotTime = k => (k === 'other' ? (date === today ? app.now() : '12:00') : state.settings.mealTimes[k]);
  const ui = {
    slot,
    items: loaded.items,
    time: editing ? state.log.find(e => e.id === loaded.replaceIds[0])?.time ?? slotTime(slot) : slotTime(slot),
    timeSet: false,
    tab: 'usual',
    query: '',
  };

  const root = h('div', { class: 'plate-screen' });
  const close = openLayer(root, { kind: 'screen' });

  const titleEl = h('div', { class: 'plate-title' });
  const timeInput = h('input', { type: 'time', class: 'sr-only', value: ui.time, 'aria-label': 'Time', onchange: e => {
    if (!e.target.value) return;
    ui.time = e.target.value; ui.timeSet = true; drawTitle();
  } });
  const pillsEl = h('div', { class: 'meal-pills' });
  const planRowEl = h('div', { class: 'plan-row' });
  const plateEl = h('div', { class: 'plate-disc' });
  const hintEl = h('div', { class: 'plate-hint' });
  const fillsEl = h('div', { class: 'fills' });
  const tabsEl = h('div', { class: 'cat-tabs' });
  const gridEl = h('div', { class: 'tiles' });
  const saveEl = h('div', { class: 'savebar' });
  const search = h('input', { class: 'search-input', type: 'search', placeholder: 'Search or add a food', value: '', oninput: e => {
    ui.query = e.target.value; drawTabs(); drawGrid();
  } });

  function drawTitle() {
    const label = SLOT_LABEL[ui.slot];
    fill(titleEl,
      h('div', { class: 'h2' }, mode === 'plan' ? `Plan ${label.toLowerCase()} · ${dayLabel(date, today)}` : label),
      h('div', { class: 'muted' }, mode === 'plan' ? `Planned for ${state.settings.mealTimes[ui.slot]}` : `${dayLabel(date, today)} · ${ui.time}`));
  }

  function switchSlot(k) {
    ui.slot = k;
    if (!dirty) {
      loaded = loadPlate(state, { date, slot: k, mode, todayKey: today });
      startSlot = k;
      editing = mode === 'log' && loaded.replaceIds.length > 0;
      ui.items = loaded.items;
      if (!ui.timeSet) ui.time = editing ? state.log.find(e => e.id === loaded.replaceIds[0])?.time ?? slotTime(k) : slotTime(k);
    } else if (!editing && !ui.timeSet) ui.time = slotTime(k);
    timeInput.value = ui.time;
    drawAll();
  }

  function drawPills() {
    fill(pillsEl, (mode === 'plan' ? PLAN_SLOTS : SLOT_KEYS).map(k =>
      h('button', { class: `pill ${ui.slot === k ? 'on' : ''}`, onclick: () => switchSlot(k) }, icon(SLOT_ICON[k], { size: 18 }), SLOT_LABEL[k])));
  }

  /** Plan mode: At work (lunch), Skip and Clear save straight away, as the old planner did. */
  function drawPlanRow() {
    if (mode !== 'plan') return fill(planRowEl);
    const setAndClose = cell => {
      if (startSlot !== ui.slot) savePlanPlate(state, { date, slot: startSlot, items: [] });
      if (cell) setCell(state, date, ui.slot, cell);
      else savePlanPlate(state, { date, slot: ui.slot, items: [] });
      close(); app.commit();
    };
    fill(planRowEl,
      ui.slot === 'lunch' ? h('button', { class: 'pill soft', onclick: () => setAndClose({ type: 'work' }) }, icon('briefcase', { size: 16 }), 'At work') : null,
      h('button', { class: 'pill soft', onclick: () => setAndClose({ type: 'none' }) }, icon('ban', { size: 16 }), 'Skip'),
      h('button', { class: 'pill soft', onclick: () => setAndClose(null) }, icon('x', { size: 16 }), 'Clear'));
  }

  function editItem(i) {
    const item = ui.items[i];
    openPortion(app, {
      item,
      food: item.foodId ? findFood(state, item.foodId) || null : null,
      title: mode === 'plan' ? 'How much?' : 'How much did you have?',
      onDone: next => { dirty = true; ui.items = ui.items.map((x, j) => (j === i ? next : x)); drawAll(); },
      onRemove: () => { dirty = true; ui.items = ui.items.filter((_, j) => j !== i); drawAll(); },
    });
  }

  function sticker(item, i, [x, y]) {
    return h('button', {
      class: 'sticker', style: `transform:translate(calc(-50% + ${x}px), calc(-50% + ${y}px))`,
      'aria-label': `${item.name}, ${qtyText(item.qty)}. Change how much`, onclick: () => editItem(i),
    },
    disc(lookOf(state, item), 60),
    item.qty !== 1 ? h('span', { class: 'badge accent' }, `×${qtyText(item.qty)}`) : null,
    h('span', { class: 'tag' }, shortName(item.name)));
  }

  function openAllItems() {
    const sheet = h('div', { 'aria-label': 'On the plate' });
    const closeList = openLayer(sheet, { kind: 'sheet' });
    fill(sheet, h('div', { class: 'grab' }), h('div', { class: 'h2' }, 'On the plate'),
      h('div', { class: 'card list-card' }, ui.items.map((it, i) => h('button', { class: 'list-row', onclick: () => { closeList(); editItem(i); } },
        disc(lookOf(state, it), 36), h('span', { class: 'grow' }, withQty(it.name, it.qty)),
        cal ? h('span', { class: 'muted small' }, totalText([itemKcal(it)])) : null))));
  }

  function drawPlate() {
    const n = ui.items.length;
    const shown = n > MAX_STICKERS ? ui.items.slice(0, MAX_STICKERS - 1) : ui.items;
    const spots = LAYOUT[Math.min(n, MAX_STICKERS)] || [];
    fill(plateEl, h('div', { class: 'plate-ring' }),
      n === 0 ? h('div', { class: 'plate-empty' }, 'Tap foods below to fill your plate') : null,
      shown.map((it, i) => sticker(it, i, spots[i])),
      n > MAX_STICKERS ? h('button', {
        class: 'sticker more', style: `transform:translate(calc(-50% + ${spots[5][0]}px), calc(-50% + ${spots[5][1]}px))`, onclick: openAllItems,
      }, h('span', { class: 'disc', style: '--d:60px' }, `+${n - (MAX_STICKERS - 1)}`), h('span', { class: 'tag' }, 'More')) : null);
    fill(hintEl, n ? [icon('hand', { size: 16 }), 'Tap a food on the plate to change how much'] : '');
  }

  function applyFill(f) {
    dirty = true; ui.items = [];
    drawAll();
    if (reducedMotion()) { dirty = true; ui.items = f.items.map(x => ({ ...x })); drawAll(); return; }
    f.items.forEach((x, i) => setTimeout(() => { dirty = true; ui.items = [...ui.items, { ...x }]; drawAll(); }, 80 * (i + 1)));
    buzz();
  }

  function drawFills() {
    const fills = quickFills(state, { date, slot: ui.slot, mode, todayKey: today });
    fill(fillsEl, fills.map((f, i) => h('button', { class: `fill ${i === 0 && f.id === 'planned' ? 'main' : ''}`, onclick: () => applyFill(f) },
      h('span', { class: 'fill-title' }, icon(f.id === 'planned' ? (f.items[0]?.work ? 'briefcase' : 'sparkles') : 'history', { size: 18 }), f.title),
      h('span', { class: 'fill-sub' }, f.items.map(x => withQty(shortName(x.name), x.qty)).join(', ')))));
  }

  function drawTabs() {
    if (ui.query.trim()) return fill(tabsEl);
    fill(tabsEl, [['usual', 'Usual'], ...CATS.map(c => [c.id, c.label])].map(([id, label]) =>
      h('button', { class: ui.tab === id ? 'on' : '', onclick: () => { ui.tab = id; drawTabs(); drawGrid(); } }, label)));
  }

  /** The tile's disc flies onto the plate. */
  function fly(fromEl) {
    if (reducedMotion() || !fromEl) return;
    const a = fromEl.getBoundingClientRect();
    const b = plateEl.getBoundingClientRect();
    const ghost = fromEl.cloneNode(true);
    ghost.classList.add('fly');
    Object.assign(ghost.style, { position: 'fixed', left: `${a.left}px`, top: `${a.top}px`, margin: 0, zIndex: 90, transition: 'transform .25s ease-in, opacity .25s ease-in' });
    document.body.append(ghost);
    const dx = b.left + b.width / 2 - (a.left + a.width / 2);
    const dy = b.top + b.height / 2 - (a.top + a.height / 2);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      ghost.style.transform = `translate(${dx}px, ${dy}px) scale(.7)`;
      ghost.style.opacity = '0.4';
    }));
    setTimeout(() => ghost.remove(), 280);
  }

  function tile(food) {
    const total = ui.items.filter(x => x.foodId === food.id).reduce((s, x) => s + x.qty, 0);
    const d = disc(lookOf(state, food), 48);
    const el = h('button', { class: `tile ${total ? 'on' : ''}`, onclick: () => {
      dirty = true; ui.items = addFood(ui.items, food);
      fly(d);
      buzz();
      drawAll();
      const again = gridEl.querySelector(`[data-food="${CSS.escape(food.id)}"]`);
      again?.classList.add('pop');
    }, dataset: { food: food.id } },
    d,
    h('span', { class: 'tile-name' }, shortName(food.name)),
    total ? h('span', { class: 'badge' }, total === 1 ? icon('check', { size: 14 }) : qtyText(total)) : null);
    return el;
  }

  function drawGrid() {
    const q = ui.query.trim();
    const foods = q ? tileFoods(state, { query: q }) : ui.tab === 'usual' ? usualFoods(state, ui.slot) : tileFoods(state, { cat: ui.tab });
    fill(gridEl, foods.slice(0, 60).map(tile),
      q ? h('button', { class: 'tile add', onclick: () => newFood(q) },
        h('span', { class: 'disc', style: '--d:48px;background:var(--accent-soft);color:var(--accent)' }, icon('plus', { size: 22 })),
        h('span', { class: 'tile-name' }, `Add “${q}”`)) : null,
      !q && foods.length === 0 ? h('div', { class: 'muted small tiles-empty' }, 'Nothing here yet. Use + to add a food.') : null);
  }

  function newFood(name = '') {
    openNewFood(app, { name, onAdd: item => {
      dirty = true; ui.items = [...ui.items, item];
      ui.query = ''; search.value = '';
      app.persist(); // a saved food should stay even if the plate is closed
      drawAll();
    } });
  }

  function drawSave() {
    const label = SLOT_LABEL[ui.slot].toLowerCase();
    const empty = ui.items.length === 0;
    let text;
    if (mode === 'plan') text = 'Save plan';
    else if (editing) text = empty ? `Clear ${label}` : `Save ${label}`;
    else text = ui.slot === 'other' ? 'Add snack' : `Add to ${label}`;
    if (cal && !empty) text += ` · ${totalText(ui.items.map(itemKcal))}`;
    const disabled = empty && !editing && !(mode === 'plan' && loaded.items.length);
    fill(saveEl,
      h('div', { class: 'mini-discs' }, ui.items.slice(0, 3).map(it => disc(lookOf(state, it), 36))),
      h('button', { class: 'btn primary grow save-btn', disabled, onclick: () => {
        if (mode === 'plan') savePlanPlate(state, { date, slot: ui.slot, fromSlot: startSlot, items: ui.items });
        else savePlate(state, { date, slot: ui.slot, time: ui.time, items: ui.items, replaceIds: loaded.replaceIds });
        close();
        buzz();
        app.commit();
      } }, text));
  }

  function drawAll() {
    drawTitle(); drawPills(); drawPlanRow(); drawPlate(); drawFills(); drawGrid(); drawSave();
  }

  fill(root,
    h('div', { class: 'plate-top' },
      h('button', { class: 'icon-btn', 'aria-label': 'Close', onclick: close }, icon('x')),
      titleEl,
      mode === 'log' ? h('button', { class: 'icon-btn', 'aria-label': 'Change time', onclick: () => {
        try { timeInput.showPicker(); } catch { timeInput.focus(); }
      } }, icon('clock-3')) : h('span', { style: 'width:48px' }),
      timeInput),
    pillsEl, planRowEl, plateEl, hintEl, fillsEl,
    h('div', { class: 'search-row' },
      h('label', { class: 'search-box' }, icon('search', { size: 20 }), search),
      h('button', { class: 'icon-btn square', 'aria-label': 'New food', onclick: () => newFood(ui.query.trim()) }, icon('plus'))),
    tabsEl, gridEl, saveEl);
  drawTabs();
  drawAll();
}
