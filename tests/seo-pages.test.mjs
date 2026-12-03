// Real App: titles, share tags and "keep out of search" on the real routes. Needs the dev server on 5199 and the harness .html files moved aside.
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  args: ["--no-sandbox"],
});
const pg = await (await b.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
const errs = []; pg.on("pageerror", (e) => errs.push(e.message));
const head = (sel) => pg.evaluate((s) => [...document.head.querySelectorAll(s)].map((n) => n.getAttribute("content") ?? n.getAttribute("href") ?? n.textContent), sel);
const BASE = "http://localhost:5199";

await pg.goto(BASE + "/"); await pg.waitForTimeout(2000);
assert.equal(await pg.title(), "StickBe | Handmade stationery, stickers & posters");
assert.equal((await head('meta[name="description"]')).length, 1);
assert.match((await head('meta[name="description"]'))[0], /Handmade with love/);
assert.deepEqual(await head('meta[property="og:image"]'), ["https://stickbe.store/og-image.png"]);
assert.deepEqual(await head('link[rel="canonical"]'), ["https://stickbe.store/"]);
assert.deepEqual(await head('meta[name="robots"]'), [], "the home page is open to search");
assert.match((await head('script[type="application/ld+json"]')).join(""), /"@type":"Organization"/);

for (const [path, title] of [["/cart", "Your cart | StickBe"], ["/sign-in", "Sign in | StickBe"], ["/account", "Your account | StickBe"], ["/wishlist", "Your wishlist | StickBe"], ["/admin", "Admin | StickBe"]]) {
  await pg.goto(BASE + path); await pg.waitForTimeout(1200);
  // logged-out visitors to /account or /admin are sent to the sign-in page, which is private too
  assert.ok([title, "Sign in | StickBe"].includes(await pg.title()), `${path}: ${await pg.title()}`);
  assert.deepEqual(await head('meta[name="robots"]'), ["noindex, nofollow"], `${path} is kept out of search`);
  assert.equal((await head('meta[property="og:title"]')).length, 1, `${path}: one og:title`);
}
// going from a private page back to home removes noindex
await pg.goto(BASE + "/cart"); await pg.waitForTimeout(800);
await pg.getByRole("link", { name: /StickBe/ }).first().click(); await pg.waitForTimeout(1200);
assert.equal(await pg.title(), "StickBe | Handmade stationery, stickers & posters");
assert.deepEqual(await head('meta[name="robots"]'), [], "noindex is gone after leaving the cart");
assert.deepEqual(errs, []);
await b.close();
console.log("ok: seo on real routes");
