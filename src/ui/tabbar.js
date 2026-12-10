import { h } from './dom.js';
import { icon } from './icons.js';
import { openLogSheet } from './logSheet.js';

const TABS = [['today', 'Today', 'sun'], ['week', 'Week', 'calendar-days'], null, ['foods', 'Foods', 'utensils'], ['more', 'More', 'ellipsis']];

export function tabBar(app) {
  return h('nav', { class: 'tabbar', 'aria-label': 'Main' }, TABS.map(t => {
    if (!t) {
      return h('button', { class: 'plus', 'aria-label': 'Add food', onclick: () => openLogSheet(app, { date: app.selectedDate }) },
        icon('plus', { size: 28 }));
    }
    const [view, label, ic] = t;
    return h('button', { class: app.view === view ? 'on' : '', 'aria-current': app.view === view ? 'page' : null, onclick: () => app.go(view) },
      icon(ic, { size: 24 }), label);
  }));
}
