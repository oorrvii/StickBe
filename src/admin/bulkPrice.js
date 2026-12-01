// Change many prices at once. Pure functions: they only work out what WOULD change.
// Nothing here writes to the database.
export const BULK_MODES = [
  { id: "percent-up", label: "Increase by a percent (%)", unit: "%" },
  { id: "percent-down", label: "Decrease by a percent (%)", unit: "%" },
  { id: "amount-up", label: "Increase by an amount (₹)", unit: "₹" },
  { id: "amount-down", label: "Decrease by an amount (₹)", unit: "₹" },
  { id: "set", label: "Set every price to (₹)", unit: "₹" },
];

export function validateBulk({ mode, value }) {
  const m = BULK_MODES.find((x) => x.id === mode);
  if (!m) return { error: "Choose how to change the prices." };
  const t = String(value).trim();
  if (!/^\d{1,6}$/.test(t) || Number(t) < 1) return { error: `Enter a whole number, for example ${m.unit === "%" ? "10" : "5"}.` };
  const n = Number(t);
  if (mode === "percent-down" && n > 90) return { error: "You can decrease by at most 90%." };
  if (mode === "percent-up" && n > 500) return { error: "You can increase by at most 500%." };
  if (m.unit === "₹" && n > 100000) return { error: "That amount is too large." };
  return { mode, n };
}

function move(price, { mode, n }) {
  let v;
  if (mode === "percent-up") v = price * (1 + n / 100);
  else if (mode === "percent-down") v = price * (1 - n / 100);
  else if (mode === "amount-up") v = price + n;
  else if (mode === "amount-down") v = price - n;
  else v = n;
  return Math.max(1, Math.round(v));
}

/**
 * For each product: its new price, or why it is skipped.
 * Products with size/options change every option price (not for "set to", which is ambiguous).
 * A struck-through "original price" moves the same way, and is removed if it would no longer be higher than the price.
 */
export function planBulk(products, change) {
  const v = validateBulk(change);
  if (v.error) return { error: v.error, rows: [] };
  const rows = products.map((p) => {
    const hasOptions = Array.isArray(p.variants) && p.variants.length > 0;
    const before = Number(p.price);
    if (!Number.isFinite(before)) return { slug: p.slug, name: p.name, skipped: "No price set" };
    if (hasOptions && v.mode === "set") return { slug: p.slug, name: p.name, before, skipped: "Has options, change it in the product" };
    const variants = hasOptions ? p.variants.map((o) => ({ ...o, price: move(Number(o.price), v) })) : null;
    const after = hasOptions ? Math.min(...variants.map((o) => o.price)) : move(before, v);
    let originalPrice = p.originalPrice ?? null;
    if (originalPrice !== null && originalPrice !== undefined) {
      originalPrice = v.mode === "set" ? originalPrice : move(Number(originalPrice), v);
      if (!(originalPrice > after)) originalPrice = null;
    } else originalPrice = null;
    if (after === before && (originalPrice ?? null) === (p.originalPrice ?? null) && !hasOptions) return { slug: p.slug, name: p.name, before, after, skipped: "Already that price" };
    const patch = { price: after, originalPrice, ...(variants ? { variants } : {}) };
    return { slug: p.slug, name: p.name, before, after, patch };
  });
  return { rows, changes: rows.filter((r) => r.patch), skipped: rows.filter((r) => r.skipped) };
}
