// Categories come from the built-in list plus anything saved in the `categories`
// collection. A saved document with the same id overrides the built-in one, so
// nothing is lost if the collection is empty or cannot be read.
export const DEFAULT_ICON = "sticker";

const clean = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export function mergeCategories(meta, remote = []) {
  const byId = new Map(
    meta.map((m, i) => [m.id, { ...m, description: "", image: "", order: (i + 1) * 10, active: true, showOnHome: true, builtIn: true }])
  );
  for (const doc of remote) {
    if (!doc || typeof doc.id !== "string" || !doc.id) continue;
    const base = byId.get(doc.id) || { id: doc.id, label: doc.id, icon: DEFAULT_ICON, description: "", image: "", order: 1000, active: true, showOnHome: true, builtIn: false };
    byId.set(doc.id, {
      ...base,
      label: clean(doc.label, 60) || base.label,
      description: clean(doc.description, 400) || base.description,
      image: clean(doc.image, 300) || base.image,
      icon: clean(doc.icon, 30) || base.icon,
      order: Number.isFinite(Number(doc.order)) && doc.order !== "" && doc.order !== null ? Number(doc.order) : base.order,
      active: doc.active === false ? false : base.active,
      showOnHome: doc.showOnHome === false ? false : base.showOnHome,
    });
  }
  return [...byId.values()].sort((a, b) => a.order - b.order || a.label.localeCompare(b.label));
}

export const isLive = (p) => !p.status || p.status === "published";

/** A category with no live products yet. It still shows up, marked "Coming soon". */
export const isComingSoon = (cat) => !cat || !Array.isArray(cat.items) || cat.items.length === 0;

const SHAPES = ["circle", "star", "heart", "diamond", "squiggle"];
const COLORS = ["#5b2fe6", "#ff6f59", "#ffd966", "#2b1038", "#8f9a4a"];
const hash = (str) => { let h = 2166136261; for (const ch of String(str)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };

/** Placeholder cover for an empty category: always the same art for the same category id, so it never flickers. */
export function comingSoonArt(id) {
  let h = hash(id);
  const pick = (list) => { const v = list[h % list.length]; h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0; return v; };
  const bg = ["#dcd2f7", "#fff3c4", "#ffe3dc", "#e8ecd5"][hash(id + "bg") % 4];
  const used = new Set();
  const shapes = [];
  while (shapes.length < 3) {
    const shape = pick(SHAPES);
    if (used.has(shape)) { h = (h + 7) >>> 0; continue; }
    used.add(shape);
    shapes.push({ shape, color: pick(COLORS), x: 28 + (shapes.length * 32) + (h % 9) - 4, y: [34, 70, 46][shapes.length] + (h % 11) - 5, size: 16 + (h % 9), rotate: (h % 50) - 25 });
  }
  return { bg, shapes };
}
