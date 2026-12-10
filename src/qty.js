// How much of a food: ½ steps from ½ to 10. Missing means 1.
export const QTY_MIN = 0.5;
export const QTY_MAX = 10;

export function clampQty(n) {
  const v = typeof n === 'string' && n.trim() !== '' ? Number(n) : n;
  if (typeof v !== 'number' || !Number.isFinite(v) || v <= 0) return 1;
  return Math.min(QTY_MAX, Math.max(QTY_MIN, Math.round(v * 2) / 2));
}

/** A one-portion value times qty, rounded. Unknown (null) stays unknown. */
export function scaled(value, qty) {
  return value == null ? null : Math.round(value * qty);
}

/** 0.5 → '½', 1.5 → '1½', 2 → '2'. */
export function qtyText(q) {
  const whole = Math.floor(q);
  const half = q - whole >= 0.5;
  return half ? `${whole || ''}½` : String(whole);
}
