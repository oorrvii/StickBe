// Delivery charges. The shop owner changes these in Admin → Settings;
// the server reads the same two numbers when an order is placed.
export const DEFAULT_FEES = { agra: 20, other: 50 };
export const MAX_FEE = 5000;

const clean = (v, fallback) => (Number.isInteger(v) && v >= 0 && v <= MAX_FEE ? v : fallback);

/** Fees from the settings document (or anything shaped like it). Bad or missing values fall back to the defaults. */
export function feesFromSettings(s) {
  return { agra: clean(s?.deliveryFeeAgra, DEFAULT_FEES.agra), other: clean(s?.deliveryFeeOther, DEFAULT_FEES.other) };
}

export const deliveryFeeFor = (city, fees = DEFAULT_FEES) =>
  String(city).trim().toLowerCase() === "agra" ? fees.agra : fees.other;

const rs = (n) => (n === 0 ? "free" : `₹${n}`);

/** "Flat ₹50 delivery, ₹20 within Agra." */
export function feeSentence(fees = DEFAULT_FEES) {
  if (fees.agra === fees.other) return fees.other === 0 ? "Free delivery." : `Flat ₹${fees.other} delivery.`;
  return `Flat ${rs(fees.other)} delivery, ${rs(fees.agra)} within Agra.`;
}

/** "₹50, or ₹20 within Agra" */
export function feeShort(fees = DEFAULT_FEES) {
  if (fees.agra === fees.other) return fees.other === 0 ? "Free" : `₹${fees.other}`;
  return `${rs(fees.other)}, or ${rs(fees.agra)} within Agra`;
}

/** Rewrites an old "Flat ₹40 delivery, ₹20 within Agra." line so saved text never goes stale. */
export function refreshDeliveryText(text, fees) {
  return String(text).replace(/Flat (?:₹\d+|free) delivery(?:, (?:₹\d+|free) within Agra)?\./i, feeSentence(fees));
}
