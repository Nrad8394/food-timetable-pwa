// Local calendar dates as 'YYYY-MM-DD'. Never use toISOString() here:
// Nairobi is UTC+3, so it returns yesterday between 00:00 and 03:00.

const pad = n => String(n).padStart(2, '0');

export function dateKey(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function parseKey(key) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(key, n) {
  const d = parseKey(key);
  d.setDate(d.getDate() + n);
  return dateKey(d);
}

/** ISO weekday: Monday = 1 … Sunday = 7. */
export function weekdayIso(key) {
  return parseKey(key).getDay() || 7;
}

/** The Monday of the week containing `key`. */
export function weekStart(key) {
  return addDays(key, 1 - weekdayIso(key));
}

export function nowTime(d) {
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function timeToMin(t) {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
}

/** After the clock passes midnight: if the user was looking at "today", move to the new today. */
export function followToday(selected, lastToday, today) {
  return selected === lastToday ? today : selected;
}
