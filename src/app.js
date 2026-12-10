import { load, save, defaultState } from './state.js';
import { dateKey, nowTime, followToday } from './dates.js';
import { renderToday } from './ui/today.js';
import { renderWeek } from './ui/weekView.js';
import { renderSettings } from './ui/settings.js';
import { renderFoods } from './ui/foods.js';
import { tabBar } from './ui/tabbar.js';
import { closeAll, handleBack } from './ui/layers.js';

const VIEWS = { today: renderToday, week: renderWeek, foods: renderFoods, more: renderSettings };

// ?today=YYYY-MM-DD&now=HH:MM pins the clock, for checking the app on a set day.
const params = new URLSearchParams(location.search);
const pinnedToday = /^\d{4}-\d{2}-\d{2}$/.test(params.get('today') || '') ? params.get('today') : null;
const pinnedNow = /^\d{2}:\d{2}$/.test(params.get('now') || '') ? params.get('now') : null;

let storage;
try { storage = window.localStorage; } catch { storage = null; }
const memory = { getItem: () => null, setItem: () => { throw new Error('no storage'); } };

const app = {
  state: storage ? load(storage) : defaultState(),
  view: 'today',
  opts: {},
  selectedDate: null,
  today: () => pinnedToday || dateKey(new Date()),
  now: () => pinnedNow || nowTime(new Date()),
  commit() {
    const ok = save(app.state, storage || memory);
    showBanner(ok ? null : "Couldn't save on this phone. Export a backup from Settings.");
    render();
  },
  /** Save without re-rendering (keeps focus while typing in forms). */
  persist() {
    const ok = save(app.state, storage || memory);
    showBanner(ok ? null : "Couldn't save on this phone. Export a backup from Settings.");
    return ok;
  },
  go(view, opts = {}) {
    app.view = view;
    app.opts = opts;
    closeOverlay();
    render();
    window.scrollTo(0, 0);
  },
  render,
};
app.selectedDate = app.today();

function showBanner(text) {
  const b = document.getElementById('banner');
  b.hidden = !text;
  b.textContent = text || '';
}

export function closeOverlay() {
  closeAll();
  // Older sheets that put themselves straight into #overlay.
  for (const c of [...document.getElementById('overlay').children]) if (!c.classList.contains('layer')) c.remove();
}

function render() {
  checkRollover();
  const main = document.getElementById('app');
  main.replaceChildren((VIEWS[app.view] || VIEWS.today)(app), tabBar(app));
}

// Midnight rollover: if the app stays open past midnight, move to the new day,
// so food logged after 00:00 lands on the new day.
let lastToday = app.today();
function checkRollover() {
  const today = app.today();
  if (today === lastToday) return false;
  app.selectedDate = followToday(app.selectedDate, lastToday, today);
  lastToday = today;
  return true;
}
const rerenderIfNewDay = () => { if (checkRollover() && !document.getElementById('overlay').hasChildNodes()) render(); };
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') rerenderIfNewDay(); });
setInterval(rerenderIfNewDay, 30_000);

// Android back button: close the top layer or sheet, or go back to Today, instead of leaving the app.
// History entries are added when a layer, sheet or tab opens (always after a tap; Chrome
// skips entries added without one) and consumed again when it closes by other means.
// Layers (src/ui/layers.js) keep their own entries; older sheets that fill #overlay directly use 'sheet'.
let ignorePop = false;
const overlayEl = document.getElementById('overlay');
const legacyOpen = () => [...overlayEl.children].some(c => !c.classList.contains('layer'));
new MutationObserver(() => {
  const open = legacyOpen();
  if (open && history.state?.ft !== 'sheet') history.pushState({ ft: 'sheet' }, '');
  if (!open && history.state?.ft === 'sheet') { ignorePop = true; history.back(); }
}).observe(overlayEl, { childList: true });

const goInner = app.go;
app.go = (view, opts) => {
  const from = app.view;
  goInner(view, opts);
  if (view !== 'today' && from === 'today') history.pushState({ ft: 'view' }, '');
  if (view === 'today' && history.state?.ft === 'view') { ignorePop = true; history.back(); }
};

window.addEventListener('popstate', () => {
  if (ignorePop) { ignorePop = false; return; }
  if (handleBack()) return;
  if (legacyOpen()) { for (const c of [...overlayEl.children]) if (!c.classList.contains('layer')) c.remove(); return; }
  if (app.view !== 'today') { app.view = 'today'; app.opts = {}; render(); }
});

render();
navigator.storage?.persist?.().catch(() => {});
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
