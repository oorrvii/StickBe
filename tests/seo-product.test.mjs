// Shop harness: opening a product sets its title, picture and price; closing it puts the home tags back.
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  args: ["--no-sandbox"],
});
const pg = await b.newPage({ viewport: { width: 1280, height: 900 } });
const errs = []; pg.on("pageerror", (e) => errs.push(e.message));
const head = (sel) => pg.evaluate((s) => [...document.head.querySelectorAll(s)].map((n) => n.getAttribute("content") ?? n.getAttribute("href") ?? n.textContent), sel);
await pg.goto("http://localhost:5199/"); await pg.waitForTimeout(2500);
const before = await pg.title();
await pg.locator('article[id^="product-"] .sb-tile__open').first().click(); await pg.waitForTimeout(400);
const t = await pg.title();
assert.match(t, / \| StickBe$/); assert.notEqual(t, before);
assert.equal((await head('meta[property="og:title"]')).length, 1);
assert.match((await head('link[rel="canonical"]'))[0], /^https:\/\/stickbe\.store\/product\//);
assert.match((await head('script[type="application/ld+json"]')).join(""), /"@type":"Product"/);
assert.match((await head('script[type="application/ld+json"]')).join(""), /"priceCurrency":"INR"/);
await pg.keyboard.press("Escape"); await pg.waitForTimeout(400);
assert.equal(await pg.title(), before, "title goes back when the product closes");
assert.equal((await head('script[type="application/ld+json"]')).join("").includes('"Product"'), false, "product data is removed");
assert.deepEqual(errs, []);
await b.close();
console.log("ok: seo on product open/close");
