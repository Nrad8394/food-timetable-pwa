import { h, fill, SLOT_LABEL } from './dom.js';
import { defaultSlot, previewLeft, suggestFit, daySummary, fmt, kcalText } from '../day.js';
import { addLog, updateLog, deleteLog, upsertFood, findFood, caloriesOn } from '../state.js';
import { WATER_ID } from '../foods.js';

const SLOT_KEYS = ['breakfast', 'lunch', 'supper', 'other'];
const RECENT_MAX = 8;

/**
 * Bottom sheet to log something now (or edit a logged entry).
 * Opened from a meal card (slot given), it adds foods to that meal at the meal's time and stays open.
 */
export function openLogSheet(app, { date, slot, entryId } = {}) {
  const state = app.state;
  const today = app.today();
  const entry = entryId ? state.log.find(e => e.id === entryId) : null;
  const cal = caloriesOn(state);
  const forMeal = !entry && slot && slot !== 'other' ? slot : null;
  const nowTime = date === today ? app.now() : '12:00';
  let added = null; // what the note under the heading says after adding, e.g. "Added ugali ✓"
  let timeSet = false; // the time was changed by hand

  const ui = {
    query: '',
    food: entry?.foodId ? findFood(state, entry.foodId) || null : null,
    sizeIdx: 0,
    slot: entry?.slot ?? slot ?? (date === today ? defaultSlot(state, date, app.now()) : 'other'),
    time: entry?.time ?? (forMeal ? state.settings.mealTimes[forMeal] : nowTime),
    kcal: entry?.kcal ?? null,
    ml: entry?.ml ?? null,
    quick: null, // { name, kcal, ml, drink, save }
  };
  if (entry && ui.food) ui.sizeIdx = Math.max(0, ui.food.sizes.findIndex(s => s.name === entry.sizeName));

  const overlay = document.getElementById('overlay');
  const close = () => overlay.replaceChildren();
  const sheet = h('div', { class: 'sheet', role: 'dialog', 'aria-label': entry ? 'Edit entry' : 'Log food' });
  fill(overlay, h('div', { class: 'scrim', onclick: close }), sheet);

  const finish = () => { close(); app.commit(); };
  const isWater = food => food?.id === WATER_ID;

  /** After adding to a meal, stay open for the next food; otherwise close. */
  function done(note) {
    if (!forMeal) return finish();
    app.commit();
    added = note;
    ui.food = null; ui.query = ''; ui.quick = null;
    draw();
  }

  function log(food, sizeIdx) {
    const size = food.sizes[sizeIdx];
    // Water is never part of a meal.
    const water = isWater(food);
    addLog(state, {
      date, time: water && forMeal ? nowTime : ui.time, slot: water ? 'other' : ui.slot, foodId: food.id, name: food.name,
      sizeName: size.name, kcal: size.kcal ?? null, ml: size.ml ?? 0,
    });
    done(water ? 'Water logged ✓' : `Added ${food.name.toLowerCase()} ✓`);
  }

  function pickFood(food) {
    if (food.sizes.length === 1) return log(food, 0); // one tap
    ui.food = food;
    ui.sizeIdx = Math.max(0, food.sizes.findIndex(s => s.name === 'Normal'));
    draw();
    sheet.scrollTop = 0; // keep the sizes and "After this" in view
  }

  function recentFoods() {
    const seen = new Set([WATER_ID]);
    const out = [findFood(state, WATER_ID)];
    for (let i = state.log.length - 1; i >= 0 && out.length < RECENT_MAX + 1; i--) {
      const f = findFood(state, state.log[i].foodId);
      if (f && !f.hidden && !seen.has(f.id)) { seen.add(f.id); out.push(f); }
    }
    return out.filter(Boolean);
  }

  function matches() {
    const q = ui.query.trim().toLowerCase();
    return state.foods
      .filter(f => !f.hidden && (!q || f.name.toLowerCase().includes(q)))
      .sort((a, b) => (a.kind === 'dish' ? 0 : 1) - (b.kind === 'dish' ? 0 : 1) || a.name.localeCompare(b.name));
  }

  function afterBox(kcal) {
    if (!cal) return '';
    const left = previewLeft(state, date, today, { slot: ui.slot, kcal });
    const box = h('div', { class: `after ${left >= 0 ? 'ok' : ''}` },
      'After this: ', h('b', { class: left >= 0 ? 'under' : 'over' }, left >= 0 ? `${fmt(left)} left` : `over by ${fmt(-left)}`));
    if (left < 0) {
      const pick = suggestFit(state, daySummary(state, date, today).left);
      if (pick) {
        const s = pick.food.sizes[pick.sizeIdx];
        const label = pick.food.sizes.length > 1 ? `${pick.food.name} (${s.name.toLowerCase()}, ${fmt(s.kcal)})` : `${pick.food.name} (${fmt(s.kcal)})`;
        box.append(h('div', { class: 'muted small' }, `${label} would fit.`));
      }
    }
    return box;
  }

  function slotTimeRow(food = ui.food) {
    if (isWater(food)) return null; // water always goes under "other", at the time it's drunk
    if (forMeal) {
      return h('div', { class: 'row', style: 'gap:6px;margin-top:6px' }, h('span', { class: 'muted small' }, 'at'),
        h('input', { class: 'chip', type: 'time', value: ui.time, 'aria-label': 'Time', style: 'border:0',
          onchange: e => { ui.time = e.target.value || ui.time; timeSet = true; } }));
    }
    return h('div', { class: 'row', style: 'flex-wrap:wrap;gap:0;margin-top:10px' },
      SLOT_KEYS.map(k => h('button', { class: `chip ${ui.slot === k ? 'on' : ''}`, onclick: () => {
        ui.slot = k;
        // A new food logged into a meal takes the meal's time, unless the time was set by hand.
        if (!entry && !timeSet) ui.time = k === 'other' ? nowTime : state.settings.mealTimes[k];
        draw();
      } }, SLOT_LABEL[k])),
      h('input', { class: 'chip', type: 'time', value: ui.time, 'aria-label': 'Time', style: 'border:0',
        onchange: e => { ui.time = e.target.value || ui.time; timeSet = true; } }));
  }

  let afterSlot = null;
  function drawAfter() {
    if (!afterSlot || !ui.food) return;
    const k = ui.food.sizes[ui.sizeIdx].kcal;
    fill(afterSlot, isWater(ui.food) || k == null ? '' : afterBox(k));
    sheet.querySelectorAll('.sizes button').forEach((b, i) => b.classList.toggle('on', i === ui.sizeIdx));
    const go = sheet.querySelector('.logbtn');
    const verb = forMeal && !isWater(ui.food) ? 'Add' : 'Log';
    if (go) go.textContent = cal && !isWater(ui.food) ? `${verb} ${ui.food.name.toLowerCase()} · ${kcalText(k)}` : `${verb} ${ui.food.name.toLowerCase()}`;
  }

  function sizeButtons(food, onPick, preview) {
    return h('div', { class: 'sizes' }, food.sizes.map((s, i) =>
      h('button', {
        class: i === ui.sizeIdx ? 'on' : '',
        onclick: () => onPick(i),
        onpointerenter: preview ? () => { ui.sizeIdx = i; drawAfter(); } : null,
        onfocus: preview ? () => { ui.sizeIdx = i; drawAfter(); } : null,
      }, s.name, cal ? h('b', null, kcalText(s.kcal)) : null)));
  }

  // ---------- edit mode ----------
  function drawEdit() {
    const kcalInput = h('input', { class: 'input', type: 'number', inputmode: 'numeric', value: ui.kcal ?? '', placeholder: '?',
      oninput: e => { ui.kcal = e.target.value === '' ? null : Number(e.target.value) || 0; } });
    fill(sheet, 
      h('div', { class: 'grab' }),
      h('div', { class: 'spread' }, h('b', null, entry.name), h('span', { class: 'muted small' }, entry.sizeName)),
      ui.food && ui.food.sizes.length > 1 ? sizeButtons(ui.food, i => {
        ui.sizeIdx = i; ui.kcal = ui.food.sizes[i].kcal ?? null; ui.ml = ui.food.sizes[i].ml ?? 0; draw();
      }, false) : null,
      h('div', { class: 'grid2' },
        cal ? h('label', { class: 'field' }, h('span', null, 'kcal'), kcalInput) : h('span'),
        entry.ml || ui.food?.kind === 'drink'
          ? h('label', { class: 'field' }, h('span', null, 'ml'), h('input', { class: 'input', type: 'number', value: ui.ml ?? 0, oninput: e => { ui.ml = Number(e.target.value) || 0; } }))
          : h('span')),
      slotTimeRow(ui.food ?? (entry.foodId === WATER_ID ? { id: WATER_ID } : null)),
      h('div', { class: 'row', style: 'margin-top:16px' },
        h('button', { class: 'btn danger', onclick: () => { deleteLog(state, entry.id); finish(); } }, 'Delete'),
        h('button', { class: 'btn primary grow', onclick: () => {
          const size = ui.food?.sizes[ui.sizeIdx];
          updateLog(state, entry.id, {
            kcal: ui.kcal, ml: Number(ui.ml) || 0, slot: entry.foodId === WATER_ID ? 'other' : ui.slot, time: ui.time,
            ...(size && ui.food.sizes.length > 1 ? { sizeName: size.name } : {}),
          });
          finish();
        } }, 'Save')));
  }

  // ---------- quick add ----------
  function drawQuick() {
    const q = ui.quick;
    const logBtn = h('button', { class: 'btn primary grow', onclick: () => {
      const kcal = q.kcal === '' || q.kcal == null ? null : Number(q.kcal) || 0;
      const ml = q.drink ? Number(q.ml) || 0 : 0;
      const size = q.drink ? { name: ml ? `${ml} ml` : 'Each', kcal, ml } : { name: 'Each', kcal };
      const foodId = q.save ? upsertFood(state, { name: q.name.trim(), kind: q.drink ? 'drink' : 'food', sizes: [size] }).id : null;
      addLog(state, { date, time: ui.time, slot: ui.slot, foodId, name: q.name.trim(), sizeName: q.save ? size.name : '', kcal, ml });
      done(`Added ${q.name.trim().toLowerCase()} ✓`);
    } });
    const after = h('div');
    const verb = forMeal ? 'Add' : 'Log';
    const refresh = () => {
      const hasKcal = q.kcal !== '' && q.kcal != null && Number(q.kcal) >= 0;
      // With calories on, kcal is needed; with calories off it's optional (saved as unknown).
      const ok = q.name.trim() && (hasKcal || !cal);
      logBtn.disabled = !ok;
      logBtn.textContent = ok && cal ? `${verb} · ${fmt(Number(q.kcal))}` : verb;
      fill(after, ok && hasKcal ? afterBox(Number(q.kcal)) : '');
    };
    const set = k => e => { q[k] = e.target.type === 'checkbox' ? e.target.checked : e.target.value; if (k === 'drink') draw(); else refresh(); };
    fill(sheet, 
      h('div', { class: 'grab' }),
      h('b', null, 'Quick add'),
      h('label', { class: 'field' }, h('span', null, 'What was it?'), h('input', { class: 'input', value: q.name, oninput: set('name') })),
      h('div', { class: 'grid2' },
        cal ? h('label', { class: 'field' }, h('span', null, 'kcal (rough is fine)'), h('input', { class: 'input', type: 'number', inputmode: 'numeric', value: q.kcal ?? '', oninput: set('kcal') })) : h('span'),
        q.drink ? h('label', { class: 'field' }, h('span', null, 'ml'), h('input', { class: 'input', type: 'number', inputmode: 'numeric', value: q.ml ?? '', oninput: set('ml') })) : h('span')),
      h('label', { class: 'row small' }, h('input', { type: 'checkbox', checked: q.drink, onchange: set('drink') }), "It's a drink"),
      h('label', { class: 'row small', style: 'margin-top:6px' }, h('input', { type: 'checkbox', checked: q.save, onchange: set('save') }), 'Save to my foods for next time'),
      slotTimeRow(null),
      after,
      h('div', { class: 'row', style: 'margin-top:14px' },
        h('button', { class: 'btn ghost', onclick: () => { ui.quick = null; draw(); } }, 'Back'),
        logBtn));
    refresh();
  }

  // ---------- picker ----------
  function drawPicker() {
    const results = h('div');
    const search = h('input', { class: 'search', type: 'search', placeholder: '🔍 Search food or drink…', value: ui.query,
      oninput: e => { ui.query = e.target.value; ui.food = null; drawResults(); } });

    function drawResults() {
      const found = matches();
      const q = ui.query.trim();
      afterSlot = h('div');
      fill(results, 
        !q ? h('div', null, h('div', { class: 'lbl', style: 'margin:12px 0 2px' }, 'Recent'),
          recentFoods().map(f => h('button', { class: `chip ${ui.food?.id === f.id ? 'on' : ''}`, onclick: () => pickFood(f) }, f.id === WATER_ID ? '💧 Water' : f.name))) : null,
        ui.food ? h('div', null,
          h('div', { class: 'lbl', style: 'margin:14px 0 2px' }, ui.food.name),
          sizeButtons(ui.food, i => log(ui.food, i), true),
          afterSlot,
          h('button', { class: 'btn primary block logbtn', style: 'margin-top:12px', onclick: () => log(ui.food, ui.sizeIdx) })) : null,
        h('div', { class: 'list' },
          found.slice(0, q ? 40 : 80).map(f => h('button', { class: ui.food?.id === f.id ? 'on' : '', onclick: () => pickFood(f) },
            h('span', null, f.name, f.kind === 'dish' ? h('span', { class: 'muted small' }, ' · dish') : ''),
            cal ? h('span', { class: 'muted' }, f.sizes.length > 1 ? `${kcalText(f.sizes[0].kcal)}–${kcalText(f.sizes[f.sizes.length - 1].kcal)}` : kcalText(f.sizes[0].kcal)) : null)),
          q ? h('button', { onclick: () => { ui.quick = { name: q, kcal: null, ml: null, drink: false, save: false }; draw(); } },
            h('span', { class: 'over' }, `+ Quick add “${q}”`), cal ? h('span', { class: 'muted' }, 'enter kcal') : null) : null,
          q && found.length === 0 ? h('div', { class: 'muted small', style: 'padding:8px 0' }, 'Not on your list.') : null),
      );
      drawAfter();
    }

    const heading = forMeal ? h('div', { class: 'spread', style: 'margin-bottom:8px' },
      h('div', null, h('b', null, `Add to ${SLOT_LABEL[forMeal]}`), added ? h('div', { class: 'under small' }, added) : null),
      h('button', { class: 'btn', onclick: close }, 'Done')) : null;
    fill(sheet, h('div', { class: 'grab' }), heading, search, slotTimeRow(), results);
    drawResults();
  }

  function draw() {
    if (entry) drawEdit();
    else if (ui.quick) drawQuick();
    else drawPicker();
  }
  draw();
}
