// Pure helpers for the StickBe Journal. No React, no Firebase.
import { mosaicSpans } from "./categoryLayout.js";

/** The five real moments the site already had. Shown only until entries exist in Admin → Journal. No dates are invented. */
export const BUILTIN_ENTRIES = [
  { id: "builtin-1", kind: "photo", src: "/gallery/stall.png", caption: "Our First Event! 🎉", date: "", order: 10, published: true },
  { id: "builtin-2", kind: "photo", src: "/gallery/give.png", caption: "Happy Customer", date: "", order: 20, published: true },
  { id: "builtin-3", kind: "video", src: "/gallery/stall_vid.mp4", poster: "", caption: "Glimpse of the Event!", date: "", order: 30, published: true },
  { id: "builtin-4", kind: "photo", src: "/gallery/package.jpeg", caption: "Shipped!", date: "", order: 40, published: true },
  { id: "builtin-5", kind: "photo", src: "/gallery/ctf-final.png", caption: "Shipped sticker packs to HCST!", date: "", order: 50, published: true },
];

const VIDEO_RE = /\.(mp4|webm|mov|m4v)$/i;
export const isVideoPath = (p) => VIDEO_RE.test(String(p || "").split("?")[0]);
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Turns whatever Firestore returned into a safe entry. Returns null if it has no usable media. */
export function normalizeEntry(raw, id) {
  if (!raw || typeof raw !== "object") return null;
  const src = typeof raw.src === "string" ? raw.src.trim() : "";
  if (!src) return null;
  const kind = raw.kind === "video" || (raw.kind !== "photo" && isVideoPath(src)) ? "video" : "photo";
  const order = Number(raw.order);
  return {
    id: String(id ?? raw.id ?? src),
    kind,
    src,
    poster: typeof raw.poster === "string" ? raw.poster.trim() : "",
    caption: typeof raw.caption === "string" ? raw.caption.trim() : "",
    date: typeof raw.date === "string" && DATE_RE.test(raw.date) ? raw.date : "",
    order: Number.isFinite(order) ? order : 1000,
    published: raw.published !== false,
  };
}

/** Lowest order first; for equal order, newest date first; undated last. */
export function sortEntries(list) {
  return [...list].sort((a, b) => a.order - b.order || (b.date || "").localeCompare(a.date || "") || a.id.localeCompare(b.id));
}

/** Entries the public should see: published, usable, sorted. Falls back to the built-in five when there are none. */
export function visibleEntries(remote) {
  const list = sortEntries((remote || []).map((r) => normalizeEntry(r, r?.id)).filter((e) => e && e.published));
  return list.length ? list : BUILTIN_ENTRIES;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** "2026-11-04" → "4 Nov 2026". Empty string when there is no valid date. */
export function formatEntryDate(date) {
  if (!DATE_RE.test(date || "")) return "";
  const [y, m, d] = date.split("-").map(Number);
  if (m < 1 || m > 12 || d < 1 || d > 31) return "";
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

/** Layout for each entry: grid span (of 12), tilt and shape, so the collage feels hand-placed but stays tidy. */
const SHAPES = ["tall", "square", "wide", "square", "tall", "wide"];
const TILTS = [-2.2, 1.6, -1.2, 2.2, -1.8, 1.2];
export function collageLayout(entries) {
  const spans = mosaicSpans(entries.length);
  return spans.map((span, i) => ({
    span,
    shape: entries[i].kind === "video" ? "portrait" : span >= 7 ? "wide" : SHAPES[i % SHAPES.length],
    tilt: TILTS[i % TILTS.length],
  }));
}

/** Validates the admin form. Returns { errors, data }. */
export function validateEntry(f) {
  const errors = {};
  const src = String(f.src || "").trim();
  if (!src) errors.src = "Choose a photo or video.";
  else if (!src.startsWith("/") && !/^https?:\/\//i.test(src)) errors.src = "The path should start with / (for example /gallery/photo.jpg).";
  const kind = f.kind === "video" ? "video" : "photo";
  if (kind === "photo" && isVideoPath(src)) errors.src = "That file is a video. Switch the type to Video.";
  if (kind === "video" && src && !isVideoPath(src)) errors.src = "That file doesn't look like a video (.mp4, .webm or .mov).";
  const caption = String(f.caption || "").trim();
  if (caption.length > 140) errors.caption = "Keep the caption under 140 characters.";
  const date = String(f.date || "").trim();
  if (date && !DATE_RE.test(date)) errors.date = "Pick a valid date, or leave it empty.";
  if (!/^\d{1,5}$/.test(String(f.order ?? "").trim())) errors.order = "Enter a whole number.";
  const poster = String(f.poster || "").trim();
  return {
    errors,
    data: { kind, src, poster: kind === "video" ? poster : "", caption, date, order: Number(f.order), published: !!f.published },
  };
}

export const emptyEntry = () => ({ kind: "photo", src: "", poster: "", caption: "", date: "", order: "100", published: true });
export const entryToForm = (e) => ({ kind: e.kind, src: e.src, poster: e.poster || "", caption: e.caption || "", date: e.date || "", order: String(e.order ?? 100), published: e.published !== false });
