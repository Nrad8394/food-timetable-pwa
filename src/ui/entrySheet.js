// Edit one logged entry (a snack, a drink or a glass of water): size, amount, time, kcal, ml.
import { h, fill, SLOT_LABEL } from './dom.js';
import { icon } from './icons.js';
import { openLayer } from './layers.js';
import { lookOf, disc } from './bits.js';
import { findFood, updateLog, deleteLog, caloriesOn } from '../state.js';
import { itemFromEntry, setQty, setSize, setTotalKcal, itemKcal, itemMl } from '../plate.js';
import { kcalText } from '../day.js';
import { qtyText, QTY_MIN, QTY_MAX } from '../qty.js';

const AMOUNTS = [0.5, 1, 2, 3];

export function openEntrySheet(app, entryId) {
  const state = app.state;
  const entry = state.log.find(e => e.id === entryId);
  if (!entry) return;
  const cal = caloriesOn(state);
  const food = entry.foodId ? findFood(state, entry.foodId) || null : null;
  const hasMl = !!entry.ml || food?.kind === 'drink';
  let it = itemFromEntry(entry, state);
  let time = entry.time;
  const sheet = h('div', { 'aria-label': `Edit ${entry.name}` });
  const close = openLayer(sheet, { kind: 'sheet' });
  const kcalLine = h('div', { class: 'muted small' });
  const showKcal = () => fill(kcalLine, cal ? `~ ${kcalText(itemKcal(it))} kcal` : '');

  function draw() {
    showKcal();
    const sizes = food && food.sizes.length > 1 ? food.sizes : null;
    fill(sheet,
      h('div', { class: 'grab' }),
      h('div', { class: 'portion-head' },
        disc(lookOf(state, entry), 60),
        h('div', { class: 'grow' }, h('div', { class: 'h2' }, entry.name), h('div', { class: 'muted' }, `${SLOT_LABEL[entry.slot] ?? 'Snack'} · ${time}`), kcalLine)),
      sizes ? h('div', { class: 'seg' }, sizes.map((s, i) => h('button', {
        class: it.sizeIdx === i && it.sizeName === s.name ? 'on' : '', onclick: () => { it = setSize(it, food, i); draw(); },
      }, s.name))) : null,
      h('div', { class: 'amounts' }, AMOUNTS.map(q => h('button', {
        class: `amount ${it.qty === q ? 'on' : ''}`, onclick: () => { it = setQty(it, q); draw(); },
      }, h('span', { class: 'bars' }, [...Array(Math.max(1, Math.ceil(q)))].map((_, i) => h('i', { class: q < 1 && i === 0 ? 'half' : '' }))),
      h('b', null, qtyText(q))))),
      h('div', { class: 'card exact' },
        h('span', { class: 'grow' }, 'Exact amount'),
        h('button', { class: 'round', 'aria-label': 'Less', disabled: it.qty <= QTY_MIN, onclick: () => { it = setQty(it, it.qty - 0.5); draw(); } }, icon('minus')),
        h('b', { class: 'qty' }, qtyText(it.qty)),
        h('button', { class: 'round', 'aria-label': 'More', disabled: it.qty >= QTY_MAX, onclick: () => { it = setQty(it, it.qty + 0.5); draw(); } }, icon('plus'))),
      h('div', { class: 'grid2', style: 'margin-top:10px' },
        h('label', { class: 'field' }, h('span', null, 'Time'),
          h('input', { class: 'input', type: 'time', value: time, onchange: e => { if (e.target.value) { time = e.target.value; } } })),
        cal ? h('label', { class: 'field' }, h('span', null, 'kcal'),
          h('input', { class: 'input', type: 'number', inputmode: 'numeric', value: itemKcal(it) ?? '', placeholder: '?',
            oninput: e => { it = setTotalKcal(it, e.target.value === '' ? null : Number(e.target.value) || 0); showKcal(); } })) : null,
        hasMl ? h('label', { class: 'field' }, h('span', null, 'ml'),
          h('input', { class: 'input', type: 'number', inputmode: 'numeric', value: itemMl(it),
            oninput: e => { it = { ...it, unitMl: (Number(e.target.value) || 0) / it.qty }; } })) : null),
      h('div', { class: 'row', style: 'margin-top:16px' },
        h('button', { class: 'btn white takeoff', onclick: () => { deleteLog(state, entry.id); close(); app.commit(); } }, icon('trash-2'), 'Delete'),
        h('button', { class: 'btn ink grow', onclick: () => {
          const e = updateLog(state, entry.id, { sizeName: it.sizeName, kcal: itemKcal(it), ml: itemMl(it), time, qty: it.qty });
          if (e.qty === 1) delete e.qty;
          close();
          app.commit();
        } }, 'Save')));
  }
  draw();
}
