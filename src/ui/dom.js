/** Tiny element builder: h('div', {class:'x', onclick: fn}, 'text', child, [more]) */
export function h(tag, props, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'class') el.className = v;
    else if (k === 'style') el.setAttribute('style', v);
    else if (k === 'dataset') Object.assign(el.dataset, v);
    else if (k in el && typeof v !== 'string') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  append(el, children);
  return el;
}

/** Replace an element's children. Unlike el.replaceChildren, flattens arrays and skips null/false. */
export function fill(el, ...children) {
  el.replaceChildren();
  append(el, children);
  return el;
}

function append(el, children) {
  for (const c of children) {
    if (c == null || c === false) continue;
    if (Array.isArray(c)) append(el, c);
    else el.append(c instanceof Node ? c : String(c));
  }
}

/** Conic-gradient for a plate ring from [{value, color}] parts out of `total`. Never passes 100%. */
export function ringGradient(parts, total, rest = 'var(--empty)') {
  let at = 0;
  const stops = [];
  for (const { value, color } of parts) {
    if (value <= 0 || total <= 0) continue;
    const end = Math.min(100, at + (value / total) * 100);
    if (end > at) stops.push(`${color} ${at.toFixed(2)}% ${end.toFixed(2)}%`);
    at = end;
  }
  if (at < 100) stops.push(`${rest} ${at.toFixed(2)}% 100%`);
  return `conic-gradient(${stops.join(', ')})`;
}

export const SLOT_LABEL = { breakfast: 'Breakfast', lunch: 'Lunch', supper: 'Supper', other: 'Snack' };
export const SLOT_ICON = { breakfast: 'coffee', lunch: 'sandwich', supper: 'soup', other: 'cookie' };
export const SLOT_TINT = { breakfast: 'var(--bkfst)', lunch: 'var(--lunch)', supper: 'var(--supper)', other: 'var(--surface)' };
export const SLOT_COLOR = { breakfast: 'var(--bkfst)', lunch: 'var(--lunch)', supper: 'var(--supper)' };
