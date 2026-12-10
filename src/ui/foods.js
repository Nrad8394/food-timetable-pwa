// Foods: everything you can put on a plate. Edit, hide or delete, and add your own.
import { h, fill } from './dom.js';
import { icon } from './icons.js';
import { openLayer } from './layers.js';
import { lookOf, disc } from './bits.js';
import { upsertFood, setFoodHidden, deleteFood, findFood, caloriesOn } from '../state.js';
import { CATS, foodCat } from '../cats.js';
import { kcalText } from '../day.js';
import { WATER_ID } from '../foods.js';

const KINDS = [['food', 'Food'], ['drink', 'Drink'], ['dish', 'Dish']];
const blank = kind => ({
  name: '', kind, cat: kind === 'drink' ? 'drink' : 'starch',
  sizes: [kind === 'drink' ? { name: '250 ml', kcal: null, ml: 250 } : { name: kind === 'dish' ? 'Plate' : 'Normal', kcal: null }],
});

export function renderFoods(app) {
  const state = app.state;
  const tab = app.opts.tab || 'all';
  const ui = { query: app.opts.query || '' };
  const list = h('div', { class: 'card food-list' });
  const cal = caloriesOn(state);

  const drawList = () => {
    const q = ui.query.trim().toLowerCase();
    const foods = state.foods
      .filter(f => f.id !== WATER_ID && (tab === 'all' || foodCat(f) === tab) && (!q || f.name.toLowerCase().includes(q)))
      .sort((a, b) => (a.kind === 'dish' ? 0 : 1) - (b.kind === 'dish' ? 0 : 1) || a.name.localeCompare(b.name));
    fill(list, ...foods.map(f => h('div', { class: `food-row ${f.hidden ? 'hidden' : ''}` },
      disc(lookOf(state, f), 40),
      h('div', { class: 'grow' },
        h('div', { class: 'name' }, f.name, f.kind === 'dish' ? h('span', { class: 'muted small' }, ' · dish') : ''),
        h('div', { class: 'muted small' }, f.sizes.map(s => (cal ? `${s.name} ${kcalText(s.kcal)}` : s.name)).join(' · '))),
      h('button', { class: 'icon-btn sm', 'aria-label': `Edit ${f.name}`, onclick: () => openEditor(app, f) }, icon('pencil', { size: 18 })),
      f.builtin
        ? h('button', { class: 'icon-btn sm', 'aria-label': f.hidden ? `Show ${f.name}` : `Hide ${f.name}`, onclick: () => {
            setFoodHidden(state, f.id, !f.hidden); app.persist(); drawList();
          } }, icon(f.hidden ? 'eye-off' : 'eye', { size: 18 }))
        : h('button', { class: 'icon-btn sm', 'aria-label': `Delete ${f.name}`, onclick: () => {
            if (!confirm(`Delete “${f.name}”? Meals you already logged stay as they are.`)) return;
            deleteFood(state, f.id); app.persist(); drawList();
          } }, icon('trash-2', { size: 18 })))));
    if (!foods.length) list.append(h('div', { class: 'muted', style: 'padding:14px 4px' }, 'Nothing here yet.'));
  };
  drawList();

  return h('div', null,
    h('div', { class: 'today-head' },
      h('h1', { class: 'screen-title' }, 'Foods'),
      h('button', { class: 'btn primary', onclick: () => openEditor(app, blank('food')) }, icon('plus', { size: 18 }), 'New food')),
    h('label', { class: 'search-box', style: 'margin-top:18px' }, icon('search', { size: 20 }),
      h('input', { class: 'search-input', type: 'search', placeholder: 'Search foods', value: ui.query,
        oninput: e => { ui.query = e.target.value; app.opts.query = ui.query; drawList(); } })),
    h('div', { class: 'cat-tabs' }, [['all', 'All'], ...CATS.map(c => [c.id, c.label])].map(([k, label]) =>
      h('button', { class: tab === k ? 'on' : '', onclick: () => { app.opts = { ...app.opts, tab: k }; app.render(); } }, label))),
    list);
}

function openEditor(app, food) {
  const state = app.state;
  const sheet = h('div', { 'aria-label': 'Edit food' });
  const close = openLayer(sheet, { kind: 'sheet' });
  const f = JSON.parse(JSON.stringify(food));
  f.cat = foodCat(f);
  const isDrink = () => f.kind === 'drink';
  const cal = caloriesOn(state);
  const kcalVal = v => (v === '' || v == null ? null : Number(v));

  function draw() {
    // kcal is needed with calories on; with calories off it's left as it was (or unknown).
    const valid = () => f.name.trim() && f.sizes.length > 0 && f.sizes.every(s => s.name.trim() && (!cal || (s.kcal != null && s.kcal >= 0)));
    const save = h('button', { class: 'btn primary grow', onclick: () => {
      f.name = f.name.trim();
      f.sizes = f.sizes.map(s => (isDrink() ? { name: s.name.trim(), kcal: kcalVal(s.kcal), ml: Number(s.ml) || 0 } : { name: s.name.trim(), kcal: kcalVal(s.kcal) }));
      upsertFood(state, f);
      close();
      app.commit();
    } }, 'Save');
    const check = () => { save.disabled = !valid(); };
    fill(sheet,
      h('div', { class: 'grab' }),
      h('div', { class: 'h2' }, food.id ? `Edit ${findFood(state, food.id)?.name ?? food.name}` : 'New food'),
      h('label', { class: 'field' }, h('span', null, 'Name'), h('input', { class: 'input', value: f.name, oninput: e => { f.name = e.target.value; check(); } })),
      food.id ? null : h('div', { class: 'seg' }, KINDS.map(([k, label]) => h('button', { class: f.kind === k ? 'on' : '', onclick: () => {
        if (f.kind === k) return;
        f.kind = k;
        f.sizes = blank(k).sizes;
        f.cat = blank(k).cat;
        draw();
      } }, label))),
      h('div', { class: 'field' }, h('span', null, 'Type'),
        h('div', { class: 'pills-wrap' }, CATS.map(c => h('button', { class: `pill ${f.cat === c.id ? 'on' : 'soft'}`, onclick: () => { f.cat = c.id; draw(); } }, c.label)))),
      h('div', { class: 'sizeedit lbl' }, h('span', null, 'Size'), h('span', null, cal ? 'kcal' : ''), h('span', null, isDrink() ? 'ml' : ''), h('span')),
      f.sizes.map((s, i) => h('div', { class: 'sizeedit' },
        h('input', { class: 'input', value: s.name, oninput: e => { s.name = e.target.value; check(); } }),
        cal ? h('input', { class: 'input', type: 'number', inputmode: 'numeric', value: s.kcal ?? '', placeholder: '?', oninput: e => { s.kcal = kcalVal(e.target.value); check(); } }) : h('span'),
        isDrink() ? h('input', { class: 'input', type: 'number', inputmode: 'numeric', value: s.ml ?? '', oninput: e => { s.ml = Number(e.target.value); } }) : h('span'),
        f.sizes.length > 1 ? h('button', { class: 'round', 'aria-label': 'Remove size', onclick: () => { f.sizes.splice(i, 1); draw(); } }, icon('x', { size: 16 })) : h('span'))),
      f.sizes.length < 4 ? h('button', { class: 'add-link', onclick: () => { f.sizes.push(isDrink() ? { name: '', kcal: null, ml: 0 } : { name: '', kcal: null }); draw(); } }, icon('plus', { size: 16 }), 'Add a size') : null,
      food.builtin && cal ? h('p', { class: 'muted small' }, 'Changing calories affects plans and new logs. Meals you already logged keep their calories.') : null,
      h('div', { class: 'row', style: 'margin-top:16px' }, h('button', { class: 'btn white', onclick: close }, 'Cancel'), save));
    check();
  }
  draw();
}
