import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium", args: ["--no-sandbox"] });
const errs = [];
// ---- storefront
for (const [w, h] of [[360, 800], [768, 900], [1440, 900], [2200, 1000]]) {
  const pg = await b.newPage({ viewport: { width: w, height: h } });
  pg.on("pageerror", (e) => errs.push(e.message));
  await pg.goto("http://localhost:5199/harness.html"); await pg.waitForTimeout(700);
  const cards = pg.locator(".sb-journal__card");
  assert.equal(await cards.count(), 5);
  const sw = await pg.evaluate(() => document.documentElement.scrollWidth);
  assert.ok(sw <= w, `overflow at ${w}: ${sw}`);
  if (w === 1440 || w === 360) { await pg.locator("#gallery").screenshot({ path: `/tmp/journal-${w}.png` }); }
  if (w === 1440) {
    await cards.nth(0).click();
    const dlg = pg.getByRole("dialog");
    assert.ok(await dlg.isVisible());
    assert.match(await dlg.innerText(), /Our First Event/);
    assert.match(await dlg.innerText(), /12 Oct 2026/i);
    await pg.keyboard.press("ArrowRight");
    assert.match(await dlg.innerText(), /Happy Customer/);
    await pg.keyboard.press("ArrowLeft"); await pg.keyboard.press("ArrowLeft");
    assert.match(await dlg.innerText(), /Shipped sticker packs/);
    await pg.screenshot({ path: "/tmp/journal-lightbox.png" });
    await pg.keyboard.press("Escape");
    assert.equal(await dlg.count(), 0);
    assert.equal(await pg.evaluate(() => document.activeElement?.className), "sb-journal__card");
    assert.ok(await pg.getByRole("link", { name: /stickbe\.co/ }).first().getAttribute("href").then((h) => h.includes("instagram.com/stickbe.co")));
  }
  await pg.close();
}
// ---- admin
const pg = await b.newPage({ viewport: { width: 1280, height: 900 } });
pg.on("pageerror", (e) => errs.push(e.message));
const txt = () => pg.locator("main").innerText();
await pg.goto("http://localhost:5199/admin.html#/admin/journal"); await pg.reload(); await pg.waitForTimeout(700);
assert.match(await txt(), /original 5 moments/);
await pg.getByRole("button", { name: "Make these 5 editable" }).click(); await pg.waitForTimeout(500);
let t = await txt(); assert.match(t, /now editable/); assert.match(t, /Our First Event/); assert.match(t, /No date/);
await pg.screenshot({ path: "/tmp/journal-admin.png", fullPage: true });
// edit caption + date
await pg.getByRole("button", { name: "Edit" }).first().click();
await pg.getByLabel("Caption").fill("Our very first pop-up");
await pg.getByLabel("Date (optional)").fill("2026-10-12");
await pg.getByRole("button", { name: "Save changes" }).click(); await pg.waitForTimeout(400);
t = await txt(); assert.match(t, /Journal entry saved/); assert.match(t, /Our very first pop-up/); assert.match(t, /12 Oct 2026/);
// hide
await pg.getByRole("button", { name: "Hide" }).first().click(); await pg.waitForTimeout(400);
assert.match(await txt(), /Hidden/);
let saved = await pg.evaluate(async () => (await window.__csvc.listJournal()).filter((j) => j.published === false).length);
assert.equal(saved, 1);
// new entry validation
await pg.getByRole("button", { name: "New entry" }).click();
await pg.getByRole("button", { name: "Add to Journal" }).click(); await pg.waitForTimeout(200);
assert.match(await txt(), /Choose a photo/);
await pg.getByLabel("Photo file", { exact: true }).selectOption("/gallery/give.png");
await pg.getByLabel("Caption").fill("Packing day");
await pg.getByRole("button", { name: "Add to Journal" }).click(); await pg.waitForTimeout(400);
assert.match(await txt(), /Added to the Journal/);
assert.equal(await pg.evaluate(async () => (await window.__csvc.listJournal()).length), 6);
// video type flow
await pg.getByRole("button", { name: "New entry" }).click();
await pg.getByRole("radio", { name: "Video" }).check();
await pg.getByLabel("Video file").selectOption("/gallery/stall_vid.mp4");
await pg.getByRole("button", { name: "Add to Journal" }).click(); await pg.waitForTimeout(400);
assert.equal(await pg.evaluate(async () => (await window.__csvc.listJournal()).filter((j) => j.kind === "video").length), 2);
assert.deepEqual(errs, []);
await b.close();
console.log("journal ok");
