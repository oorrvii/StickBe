import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { comingSoonArt, isComingSoon } from "../src/shop/categoryLogic.js";

// logic
assert.equal(isComingSoon({ items: [] }), true);
assert.equal(isComingSoon({ items: [{}] }), false);
assert.equal(isComingSoon(null), true);
assert.deepEqual(comingSoonArt("washi"), comingSoonArt("washi"), "same art every time for the same category");
assert.notDeepEqual(comingSoonArt("washi"), comingSoonArt("stationery-kits"), "different categories look different");
for (const id of ["washi", "a", "colouringbooks", "x".repeat(40)]) {
  const art = comingSoonArt(id);
  assert.equal(art.shapes.length, 3);
  assert.equal(new Set(art.shapes.map((s) => s.shape)).size, 3, "three different shapes");
  assert.ok(art.shapes.every((s) => s.x > 0 && s.x < 120 && s.y > 0 && s.y < 120 && s.size >= 16));
}

// browser: needs `npm run dev` on 5199
const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium", args: ["--no-sandbox"] });
const errs = [];
{
  const pg = await b.newPage({ viewport: { width: 1280, height: 900 } });
  pg.on("pageerror", (e) => errs.push(e.message));
  await pg.goto("http://localhost:5199/harness.html"); await pg.waitForTimeout(800);
  const tile = pg.locator(".sb-cat", { hasText: "Coming soon" });
  assert.equal(await tile.count(), 1, "the empty category shows as a tile");
  assert.ok(await tile.locator("svg.sb-cat__art").isVisible(), "placeholder art instead of a photo");
  assert.equal(await pg.locator(".sb-cat:not(.sb-cat--soon) svg.sb-cat__art").count(), 0, "real categories keep their photos");
  assert.ok((await tile.innerText()).match(/Coming soon/i));
  await tile.scrollIntoViewIfNeeded();
  await tile.screenshot({ path: "/tmp/cat-soon-tile.png" });
  await pg.locator("#categories").screenshot({ path: "/tmp/cat-soon-grid.png" });
  await pg.close();
}
{
  const pg = await b.newPage({ viewport: { width: 1280, height: 900 } });
  pg.on("pageerror", (e) => errs.push(e.message));
  await pg.goto("http://localhost:5199/shop.html"); await pg.waitForTimeout(800);
  await pg.getByRole("tab", { name: "Washi Tapes" }).or(pg.getByRole("button", { name: "Washi Tapes" })).first().click();
  await pg.waitForTimeout(200);
  const t = await pg.locator("body").innerText();
  assert.match(t, /Washi Tapes: coming soon/);
  assert.equal(await pg.locator(".sb-tile").count(), 0);
  await pg.getByRole("button", { name: "See everything we have" }).click(); await pg.waitForTimeout(200);
  assert.ok((await pg.locator(".sb-tile").count()) > 5, "back to all products");
  await pg.screenshot({ path: "/tmp/cat-soon-shop.png" });
  await pg.close();
}
assert.deepEqual(errs, []);
await b.close(); console.log("coming-soon ok");
