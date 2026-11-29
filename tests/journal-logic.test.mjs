import assert from "node:assert/strict";
import { BUILTIN_ENTRIES, normalizeEntry, sortEntries, visibleEntries, formatEntryDate, collageLayout, validateEntry, isVideoPath } from "../src/site/journalLogic.js";

assert.equal(BUILTIN_ENTRIES.length, 5);
assert.ok(BUILTIN_ENTRIES.every((e) => e.date === ""), "no invented dates");
assert.equal(isVideoPath("/gallery/a.MP4"), true);
assert.equal(isVideoPath("/gallery/a.png"), false);

assert.equal(normalizeEntry({ caption: "x" }, "a"), null);
assert.equal(normalizeEntry({ src: "/g/a.mp4" }, "a").kind, "video");
assert.equal(normalizeEntry({ src: "/g/a.png", date: "nope" }, "a").date, "");
assert.equal(normalizeEntry({ src: "/g/a.png", order: "x" }, "a").order, 1000);

const s = sortEntries([
  { id: "b", order: 5, date: "2026-01-01" }, { id: "a", order: 5, date: "2026-03-01" }, { id: "c", order: 1, date: "" },
]);
assert.deepEqual(s.map((e) => e.id), ["c", "a", "b"]);

assert.equal(visibleEntries([]).length, 5);
assert.equal(visibleEntries(null).length, 5);
assert.equal(visibleEntries([{ id: "x", src: "/g/x.png", published: false }]).length, 5, "all hidden → fallback");
const v = visibleEntries([{ id: "x", src: "/g/x.png", caption: "Hi", order: 2 }, { id: "y", src: "/g/y.png", order: 1 }, { id: "z", src: "/g/z.png", published: false }]);
assert.deepEqual(v.map((e) => e.id), ["y", "x"]);

assert.equal(formatEntryDate("2026-11-04"), "4 Nov 2026");
assert.equal(formatEntryDate(""), "");
assert.equal(formatEntryDate("2026-13-01"), "");

for (let n = 1; n <= 14; n += 1) {
  const l = collageLayout(Array.from({ length: n }, (_, i) => ({ kind: i % 3 === 2 ? "video" : "photo" })));
  assert.ok(l.every((x, i) => (i % 3 === 2) === (x.shape === "portrait")), "videos are portrait");
  assert.equal(l.length, n);
  assert.ok(l.every((x) => x.span >= 3 && x.span <= 12));
}

let r = validateEntry({ kind: "photo", src: "", order: "1" });
assert.ok(r.errors.src);
r = validateEntry({ kind: "photo", src: "/gallery/a.mp4", order: "1" });
assert.ok(r.errors.src);
r = validateEntry({ kind: "video", src: "/gallery/a.png", order: "1" });
assert.ok(r.errors.src);
r = validateEntry({ kind: "photo", src: "gallery/a.png", order: "1" });
assert.ok(r.errors.src);
r = validateEntry({ kind: "photo", src: "/gallery/a.png", order: "x" });
assert.ok(r.errors.order);
r = validateEntry({ kind: "photo", src: "/gallery/a.png", caption: "a".repeat(141), order: "1" });
assert.ok(r.errors.caption);
r = validateEntry({ kind: "photo", src: "/gallery/a.png", date: "11/04/2026", order: "1" });
assert.ok(r.errors.date);
r = validateEntry({ kind: "video", src: "/gallery/a.mp4", poster: "/gallery/p.png", caption: " Hi ", date: "2026-11-04", order: "7", published: true });
assert.deepEqual(r.errors, {});
assert.deepEqual(r.data, { kind: "video", src: "/gallery/a.mp4", poster: "/gallery/p.png", caption: "Hi", date: "2026-11-04", order: 7, published: true });
console.log("journal-logic ok");
