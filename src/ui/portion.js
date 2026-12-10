// Portion Picker: how much of one food on the plate (size, amount, kcal).
import { h, fill } from './dom.js';
import { icon } from './icons.js';
import { openLayer } from './layers.js';
import { lookOf, disc } from './bits.js';
import { caloriesOn } from '../state.js';
import { setQty, setSize, setTotalKcal, itemKcal } from '../plate.js';
import { kcalText } from '../day.js';
import { qtyText, QTY_MIN, QTY_MAX } from '../qty.js';

const AMOUNTS = [0.5, 1, 2, 3];

/** Little bars on an amount card: ½ → a half bar, 2 → two bars. */
function bars(q) {
  const n = Math.max(1, Math.ceil(q));
  return h('span', { class: 'bars' }, [...Array(n)].map((_, i) => h('i', { class: q < 1 && i === 0 ? 'half' : '' })));
}

/**
 * Sheet over the plate for one item. Changes stay on a copy until Done.
 * food: the item's food (null for foodless items); title: question under the name.
 */
export function openPortion(app, { item, food, title = 'How much did you have?', onDone, onRemove }) {
  const cal = caloriesOn(app.state);
  let it = { ...item };
  const sheet = h('div', { 'aria-label': item.name });
  const close = openLayer(sheet, { kind: 'sheet' });

  const kcalLine = h('div', { class: 'muted small' });
  const showKcal = () => fill(kcalLine, cal ? `~ ${kcalText(itemKcal(it))} kcal` : '');

  function draw() {
    const sizes = food && food.sizes.length > 1 ? food.sizes : null;
    const kcalInput = cal ? h('label', { class: 'kcal-field' }, h('span', null, 'kcal'),
      h('input', { class: 'input', type: 'number', inputmode: 'numeric', value: itemKcal(it) ?? '', placeholder: '?',
        oninput: e => { it = setTotalKcal(it, e.target.value === '' ? null : Number(e.target.value) || 0); showKcal(); } })) : null;
    showKcal();
    fill(sheet,
      h('div', { class: 'grab' }),
      h('div', { class: 'portion-head' },
        disc(lookOf(app.state, it), 60),
        h('div', { class: 'grow' }, h('div', { class: 'h2' }, it.name), h('div', { class: 'muted' }, title), kcalLine)),
      sizes ? h('div', { class: 'seg' }, sizes.map((s, i) => h('button', {
        class: it.sizeIdx === i ? 'on' : '', onclick: () => { it = setSize(it, food, i); draw(); },
      }, s.name))) : null,
      h('div', { class: 'amounts' }, AMOUNTS.map(q => h('button', {
        class: `amount ${it.qty === q ? 'on' : ''}`, onclick: () => { it = setQty(it, q); draw(); },
      }, bars(q), h('b', null, qtyText(q))))),
      h('div', { class: 'card exact' },
        h('span', { class: 'grow' }, 'Exact amount'),
        h('button', { class: 'round', 'aria-label': 'Less', disabled: it.qty <= QTY_MIN, onclick: () => { it = setQty(it, it.qty - 0.5); draw(); } }, icon('minus')),
        h('b', { class: 'qty' }, qtyText(it.qty)),
        h('button', { class: 'round', 'aria-label': 'More', disabled: it.qty >= QTY_MAX, onclick: () => { it = setQty(it, it.qty + 0.5); draw(); } }, icon('plus'))),
      kcalInput,
      h('div', { class: 'row', style: 'margin-top:16px' },
        h('button', { class: 'btn white takeoff', onclick: () => { close(); onRemove(); } }, icon('trash-2'), 'Take off'),
        h('button', { class: 'btn ink grow', onclick: () => { close(); onDone(it); } }, 'Done')));
  }
  draw();
}
