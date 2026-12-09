import { h, fill } from './dom.js';
import { upsertFood, setFoodHidden, deleteFood, findFood } from '../state.js';
import { fmt } from '../day.js';
import { WATER_ID } from '../foods.js';

const TABS = [['all', 'All'], ['dish', 'Dishes'], ['drink', 'Drinks'], ['food', 'Foods']];

export function renderFoods(app) {
  const state = app.state;
  const tab = app.opts.tab || 'all';
  const ui = { query: app.opts.query || '' };
  const list = h('div');

  const drawList = () => {
    const q = ui.query.trim().toLowerCase();
    const foods = state.foods
      .filter(f => f.id !== WATER_ID && (tab === 'all' || f.kind === tab) && (!q || f.name.toLowerCase().includes(q)))
      .sort((a, b) => (a.kind === 'dish' ? 0 : 1) - (b.kind === 'dish' ? 0 : 1) || a.name.localeCompare(b.name));
    fill(list, ...foods.map(f => h('div', { class: `foodrow ${f.hidden ? 'hidden' : ''}` },
      h('div', { class: 'grow' },
        h('div', { class: 'name' }, f.name, f.kind !== 'food' ? h('span', { class: 'muted small' }, ` · ${f.kind}`) : ''),
        h('div', { class: 'muted small' }, f.sizes.map(s => `${s.name} ${fmt(s.kcal)}`).join(' · '))),
      h('button', { class: 'linkbtn', onclick: () => openEditor(app, f) }, 'Edit'),
      f.builtin
        ? h('button', { class: 'linkbtn', style: 'color:var(--muted)', onclick: () => { setFoodHidden(state, f.id, !f.hidden); app.persist(); drawList(); } }, f.hidden ? 'Show' : 'Hide')
        : h('button', { class: 'linkbtn', style: 'color:var(--muted)', onclick: () => {
            if (!confirm(`Delete “${f.name}”? Meals you already logged keep their calories.`)) return;
            deleteFood(state, f.id); app.persist(); drawList();
          } }, 'Delete'))));
    if (!foods.length) list.append(h('div', { class: 'muted', style: 'padding:12px 0' }, 'Nothing here yet.'));
  };
  drawList();

  return h('div', null,
    h('div', { class: 'topbar' },
      h('button', { class: 'linkbtn', onclick: () => app.go('settings') }, '‹ Settings'),
      h('h1', null, 'Foods')),
    h('input', { class: 'search', type: 'search', placeholder: '🔍 Search…', value: ui.query, oninput: e => { ui.query = e.target.value; app.opts.query = ui.query; drawList(); } }),
    h('div', { class: 'tabs' }, TABS.map(([k, label]) =>
      h('button', { class: `chip ${tab === k ? 'on' : ''}`, onclick: () => { app.opts = { ...app.opts, tab: k }; app.render(); } }, label))),
    h('div', { class: 'row', style: 'gap:6px;margin:6px 0' },
      h('button', { class: 'btn', onclick: () => openEditor(app, { name: '', kind: 'food', sizes: [{ name: 'Normal', kcal: 0 }] }) }, '+ Food'),
      h('button', { class: 'btn', onclick: () => openEditor(app, { name: '', kind: 'drink', sizes: [{ name: '250 ml', kcal: 0, ml: 250 }] }) }, '+ Drink'),
      h('button', { class: 'btn', onclick: () => openEditor(app, { name: '', kind: 'dish', sizes: [{ name: 'Plate', kcal: 0 }] }) }, '+ Dish')),
    list);
}

function openEditor(app, food) {
  const state = app.state;
  const overlay = document.getElementById('overlay');
  const close = () => overlay.replaceChildren();
  const sheet = h('div', { class: 'sheet', role: 'dialog' });
  fill(overlay, h('div', { class: 'scrim', onclick: close }), sheet);
  const f = JSON.parse(JSON.stringify(food));
  const isDrink = () => f.kind === 'drink';

  function draw() {
    const valid = () => f.name.trim() && f.sizes.length > 0 && f.sizes.every(s => s.name.trim() && s.kcal >= 0);
    const save = h('button', { class: 'btn primary grow', onclick: () => {
      f.name = f.name.trim();
      f.sizes = f.sizes.map(s => isDrink() ? { name: s.name.trim(), kcal: Number(s.kcal) || 0, ml: Number(s.ml) || 0 } : { name: s.name.trim(), kcal: Number(s.kcal) || 0 });
      upsertFood(state, f);
      close();
      app.commit();
    } }, 'Save');
    const check = () => { save.disabled = !valid(); };
    fill(sheet, 
      h('div', { class: 'grab' }),
      h('b', null, food.id ? `Edit ${findFood(state, food.id)?.name ?? food.name}` : `New ${f.kind}`),
      h('label', { class: 'field' }, h('span', null, 'Name'), h('input', { class: 'input', value: f.name, oninput: e => { f.name = e.target.value; check(); } })),
      h('div', { class: 'sizeedit lbl' }, h('span', null, 'Size'), h('span', null, 'kcal'), h('span', null, isDrink() ? 'ml' : ''), h('span')),
      f.sizes.map((s, i) => h('div', { class: 'sizeedit' },
        h('input', { class: 'input', value: s.name, oninput: e => { s.name = e.target.value; check(); } }),
        h('input', { class: 'input', type: 'number', inputmode: 'numeric', value: s.kcal, oninput: e => { s.kcal = Number(e.target.value); check(); } }),
        isDrink() ? h('input', { class: 'input', type: 'number', inputmode: 'numeric', value: s.ml ?? '', oninput: e => { s.ml = Number(e.target.value); } }) : h('span'),
        f.sizes.length > 1 ? h('button', { class: 'iconbtn', 'aria-label': 'Remove size', onclick: () => { f.sizes.splice(i, 1); draw(); } }, '×') : h('span'))),
      f.sizes.length < 4 ? h('button', { class: 'linkbtn', onclick: () => { f.sizes.push(isDrink() ? { name: '', kcal: 0, ml: 0 } : { name: '', kcal: 0 }); draw(); } }, '+ Add a size') : null,
      food.builtin ? h('p', { class: 'muted small' }, 'Changing calories affects plans and new logs. Meals you already logged keep their calories.') : null,
      h('div', { class: 'row', style: 'margin-top:12px' }, h('button', { class: 'btn ghost', onclick: close }, 'Cancel'), save));
    check();
  }
  draw();
}
