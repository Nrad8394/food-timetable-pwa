// Full screens and bottom sheets stacked over the current view.
// Each open layer has one history entry, so Android Back closes only the top one.

const stack = [];
let ignorePops = 0;

/**
 * Show `node` over the app. kind 'screen' fills the window; 'sheet' slides up over a scrim
 * (tap the scrim to close). Returns close(). onClose runs however the layer closes.
 */
export function openLayer(node, { kind = 'sheet', onClose } = {}) {
  const wrap = document.createElement('div');
  wrap.className = `layer ${kind}-layer`;
  if (kind === 'sheet') {
    const scrim = document.createElement('div');
    scrim.className = 'scrim';
    scrim.addEventListener('click', () => close());
    node.classList.add('sheet');
    node.setAttribute('role', 'dialog');
    wrap.append(scrim, node);
  } else {
    node.classList.add('screen');
    wrap.append(node);
  }
  document.getElementById('overlay').append(wrap);
  const entry = { wrap, onClose };
  stack.push(entry);
  history.pushState({ ft: 'layer' }, '');
  function close() {
    if (!stack.includes(entry)) return;
    drop(entry);
    ignorePops++;
    history.back();
  }
  entry.close = close;
  return close;
}

function drop(entry) {
  stack.splice(stack.indexOf(entry), 1);
  entry.wrap.remove();
  entry.onClose?.();
}

export function closeTop() {
  stack.at(-1)?.close();
}

export function closeAll() {
  const n = stack.length;
  if (!n) return;
  while (stack.length) drop(stack.at(-1));
  ignorePops++;
  history.go(-n);
}

export const layerCount = () => stack.length;

/** For app.js's popstate handler: true if the Back press was a layer's. */
export function handleBack() {
  if (ignorePops) { ignorePops--; return true; }
  if (stack.length) { drop(stack.at(-1)); return true; }
  return false;
}
