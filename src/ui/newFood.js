// "+ new food" from the plate: make a food (or a one-off item) and put it on the plate.
import { h, fill } from './dom.js';
import { openLayer } from './layers.js';
import { upsertFood, caloriesOn } from '../state.js';
import { CATS } from '../cats.js';
import { itemFromFood } from '../plate.js';

const KINDS = [['food', 'Food'], ['drink', 'Drink'], ['dish', 'Dish']];

export function openNewFood(app, { name = '', onAdd }) {
  const state = app.state;
  const cal = caloriesOn(state);
  const f = { name, kind: 'food', cat: 'starch', catSet: false, kcal: '', ml: '', save: true };
  const sheet = h('div', { 'aria-label': 'New food' });
  const close = openLayer(sheet, { kind: 'sheet' });

  function draw() {
    const add = h('button', { class: 'btn primary grow', onclick: () => {
      const kcal = f.kcal === '' ? null : Number(f.kcal) || 0;
      const ml = f.kind === 'drink' ? Number(f.ml) || 0 : 0;
      const sizeName = f.kind === 'dish' ? 'Plate' : f.kind === 'drink' ? (ml ? `${ml} ml` : 'Each') : 'Normal';
      const size = f.kind === 'drink' ? { name: sizeName, kcal, ml } : { name: sizeName, kcal };
      const clean = f.name.trim();
      let item;
      if (f.save) item = itemFromFood(upsertFood(state, { name: clean, kind: f.kind, cat: f.cat, sizes: [size] }), 0);
      else item = { foodId: null, sizeIdx: 0, sizeName: '', name: clean, unitKcal: kcal, unitMl: ml, qty: 1 };
      close();
      onAdd(item);
    } }, 'Add');
    // With calories on, kcal is needed; with calories off it's left unknown.
    const check = () => { add.disabled = !(f.name.trim() && (!cal || (f.kcal !== '' && Number(f.kcal) >= 0))); };
    const field = (label, key, attrs = {}) => h('label', { class: 'field' }, h('span', null, label),
      h('input', { class: 'input', value: f[key], ...attrs, oninput: e => { f[key] = e.target.value; check(); } }));
    fill(sheet,
      h('div', { class: 'grab' }),
      h('div', { class: 'h2' }, 'New food'),
      field('Name', 'name'),
      h('div', { class: 'seg' }, KINDS.map(([k, label]) => h('button', { class: f.kind === k ? 'on' : '', onclick: () => {
        f.kind = k;
        if (!f.catSet) f.cat = k === 'drink' ? 'drink' : 'starch';
        draw();
      } }, label))),
      h('div', { class: 'field' }, h('span', null, 'Type'),
        h('div', { class: 'pills-wrap' }, CATS.map(c => h('button', { class: `pill ${f.cat === c.id ? 'on' : 'soft'}`, onclick: () => {
          f.cat = c.id; f.catSet = true; draw();
        } }, c.label)))),
      h('div', { class: 'grid2' },
        cal ? field(f.kind === 'dish' ? 'kcal per plate' : 'kcal (rough is fine)', 'kcal', { type: 'number', inputmode: 'numeric' }) : null,
        f.kind === 'drink' ? field('ml', 'ml', { type: 'number', inputmode: 'numeric' }) : null),
      h('label', { class: 'row small', style: 'margin-top:8px' },
        h('input', { type: 'checkbox', checked: f.save, onchange: e => { f.save = e.target.checked; } }), 'Save to my foods for next time'),
      h('div', { class: 'row', style: 'margin-top:16px' }, h('button', { class: 'btn white', onclick: close }, 'Cancel'), add));
    check();
  }
  draw();
}
