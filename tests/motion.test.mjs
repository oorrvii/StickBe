import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium", args: ["--no-sandbox"] });
const errs = [];
const URL = "http://localhost:5199/harness.html";
const op = (pg, sel) => pg.evaluate((s) => Math.min(...[...document.querySelectorAll(s)].map((e) => +getComputedStyle(e).opacity)), sel);

// 1. normal motion: below-the-fold content waits, then reveals when scrolled to
{
  const pg = await b.newPage({ viewport: { width: 1280, height: 800 } });
  pg.on("pageerror", (e) => errs.push(e.message));
  await pg.goto(URL); await pg.waitForTimeout(500);
  assert.ok(await pg.evaluate(() => document.documentElement.classList.contains("sb-motion")));
  const hidden = await pg.evaluate(() => document.querySelectorAll(".sb-rv:not(.is-in)").length);
  assert.ok(hidden > 5, `expected hidden items below the fold, got ${hidden}`);
  assert.equal(await pg.evaluate(() => document.querySelector(".sb-hero h1").classList.contains("sb-rv")), false, "hero never hidden");
  for (let y = 0; y < 6000; y += 400) { await pg.evaluate((v) => window.scrollTo(0, v), y); await pg.waitForTimeout(120); }
  await pg.waitForTimeout(1200);
  assert.equal(await pg.evaluate(() => document.querySelectorAll(".sb-rv:not(.is-in)").length), 0, "everything revealed after scrolling");
  assert.equal(await op(pg, ".sb-rv"), 1);
  // badge bump on cart increase
  await pg.evaluate(() => window.scrollTo(0, 0));
  await pg.getByRole("button", { name: /^Cart/ }).click();
  assert.ok(await pg.evaluate(() => !!document.querySelector(".sb-count.is-bump")), "badge bumps");
  await pg.waitForTimeout(700);
  assert.ok(await pg.evaluate(() => !document.querySelector(".sb-count.is-bump")), "bump class removed");
  await pg.close();
}
// 2. reduced motion: nothing hidden, nothing animated
{
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: "reduce" });
  const pg = await ctx.newPage(); pg.on("pageerror", (e) => errs.push(e.message));
  await pg.goto(URL); await pg.waitForTimeout(400);
  assert.equal(await pg.evaluate(() => document.documentElement.classList.contains("sb-motion")), false);
  assert.equal(await pg.evaluate(() => document.querySelectorAll(".sb-rv").length), 0);
  assert.equal(await op(pg, ".sb-cat, .sb-journal__item, .sb-salebanner__card"), 1);
  await pg.getByRole("button", { name: /^Cart/ }).click();
  assert.ok(await pg.evaluate(() => !document.querySelector(".sb-count.is-bump")), "no bump with reduced motion");
  await ctx.close();
}
// 3. no IntersectionObserver: everything stays visible
{
  const pg = await b.newPage({ viewport: { width: 1280, height: 800 } }); pg.on("pageerror", (e) => errs.push(e.message));
  await pg.addInitScript(() => { delete window.IntersectionObserver; });
  await pg.goto(URL); await pg.waitForTimeout(400);
  assert.equal(await pg.evaluate(() => document.querySelectorAll(".sb-rv").length), 0);
  assert.equal(await op(pg, ".sb-cat, .sb-journal__item"), 1);
  await pg.close();
}
// 4. heart pop in the shop harness
{
  const pg = await b.newPage({ viewport: { width: 1280, height: 900 } }); pg.on("pageerror", (e) => errs.push(e.message));
  await pg.goto("http://localhost:5199/shop.html"); await pg.waitForTimeout(600);
  assert.ok(await pg.evaluate(() => !document.querySelector(".sb-tile__heart.is-pop")), "no pop on load");
  await pg.locator(".sb-tile__heart").first().click();
  assert.ok(await pg.evaluate(() => !!document.querySelector(".sb-tile__heart.is-pop")), "pop on add");
  await pg.waitForTimeout(700);
  await pg.locator(".sb-tile__heart").first().click();
  assert.ok(await pg.evaluate(() => !document.querySelector(".sb-tile__heart.is-pop")), "no pop on remove");
  await pg.close();
}
assert.deepEqual(errs, []);
await b.close(); console.log("motion ok");
