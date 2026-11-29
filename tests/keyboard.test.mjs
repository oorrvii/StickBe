import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium", args: ["--no-sandbox"] });
const errs = [];
for (const page of ["harness.html", "shop.html", "cart.html"]) {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: "reduce" });
  const pg = await ctx.newPage(); pg.on("pageerror", (e) => errs.push(e.message));
  await pg.goto("http://localhost:5199/" + page); await pg.waitForTimeout(600);
  const stops = new Set(); const bad = [];
  for (let i = 0; i < 70; i += 1) {
    await pg.keyboard.press("Tab");
    const r = await pg.evaluate(() => {
      const el = document.activeElement; if (!el || el === document.body) return null;
      const cs = getComputedStyle(el); const rect = el.getBoundingClientRect();
      const ring = (cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0) || (cs.boxShadow && cs.boxShadow !== "none");
      return { id: el.tagName + "." + (el.className || el.getAttribute("aria-label") || el.textContent || "").toString().slice(0, 40), ring, tiny: rect.width < 24 || rect.height < 24, hidden: rect.width === 0 };
    });
    if (!r) continue;
    stops.add(r.id);
    if (!r.ring) bad.push("no focus ring: " + r.id);
    if (r.hidden) bad.push("focus on zero-size element: " + r.id);
  }
  console.log(`${page}: ${stops.size} focus stops, problems: ${bad.length}`); bad.slice(0, 6).forEach((x) => console.log("  " + x));
  assert.ok(stops.size > 5, "tab order reaches content");
  assert.equal(bad.length, 0, page);
  await ctx.close();
}
// skip link works on the home harness only if target exists; check target element rule in real markup
assert.deepEqual(errs, []);
await b.close(); console.log("keyboard ok");
