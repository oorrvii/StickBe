import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium", args: ["--no-sandbox"] });
const errs = [];
const pg = await b.newPage({ viewport: { width: 390, height: 800 } });
pg.on("pageerror", (e) => errs.push(e.message));
await pg.goto("http://localhost:5199/harness.html"); await pg.waitForTimeout(500);
const drawer = pg.locator(".sb-drawer");
// the closed menu must not paint over the page
assert.equal(await drawer.evaluate((el) => getComputedStyle(el).backgroundColor), "rgba(0, 0, 0, 0)", "drawer wrapper is transparent");
{
  const top = await pg.evaluate(() => { const el = document.elementFromPoint(195, 300); return !!el?.closest(".sb-drawer"); });
  assert.equal(top, false, "nothing from the closed menu sits on top of the page");
  await pg.screenshot({ path: "/tmp/home-closed-menu.png" });
}
assert.equal(await drawer.getAttribute("aria-hidden"), "true");
assert.equal(await pg.getByRole("dialog", { name: "Menu" }).count(), 0, "hidden menu is not exposed");
await pg.getByRole("button", { name: /menu/i }).first().click(); await pg.waitForTimeout(500);
const dlg = pg.getByRole("dialog", { name: "Menu" });
assert.ok(await dlg.isVisible());
assert.equal(await pg.evaluate(() => document.activeElement?.getAttribute("aria-label")), "Close menu");
assert.equal(await pg.evaluate(() => document.body.style.overflow), "hidden");
await pg.screenshot({ path: "/tmp/menu-390.png" });
// focus stays inside
for (let i = 0; i < 40; i += 1) await pg.keyboard.press("Tab");
assert.ok(await pg.evaluate(() => !!document.activeElement.closest(".sb-drawer__panel")), "focus trapped");
// escape closes and restores scroll
await pg.keyboard.press("Escape"); await pg.waitForTimeout(450);
assert.equal(await pg.evaluate(() => document.body.style.overflow), "");
assert.equal(await drawer.getAttribute("aria-hidden"), "true");
// actions
const open = async () => { await pg.getByRole("button", { name: /menu/i }).first().click(); await pg.waitForTimeout(450); };
await open(); await dlg.getByRole("button", { name: "Journal", exact: true }).click(); await pg.waitForTimeout(100);
assert.equal(await pg.evaluate(() => window.__go), "gallery");
assert.equal(await drawer.getAttribute("aria-hidden"), "true");
await open(); await dlg.getByRole("button", { name: "Contact" }).click(); assert.equal(await pg.evaluate(() => window.__go), "feedback");
await open(); await dlg.getByRole("button", { name: "Our story" }).click(); assert.equal(await pg.evaluate(() => window.__go), "story");
await open(); await dlg.getByRole("button", { name: "All products" }).click(); assert.equal(await pg.evaluate(() => window.__go), "shop");
await open(); await dlg.locator(".sb-drawer__cat").nth(1).click(); assert.ok(await pg.evaluate(() => !!window.__cat));
await open(); await dlg.getByRole("button", { name: /Cart/ }).click(); assert.equal(await pg.evaluate(() => window.__nav), "/cart");
await open(); await dlg.getByRole("button", { name: /Wishlist/ }).click(); assert.equal(await pg.evaluate(() => window.__nav), "/wishlist");
await open(); await dlg.getByRole("button", { name: /Sign in/ }).click(); assert.equal(await pg.evaluate(() => window.__nav), "/sign-in");
// scrim click closes
await open(); await pg.mouse.click(380, 400); await pg.waitForTimeout(450);
assert.equal(await drawer.getAttribute("aria-hidden"), "true");
await open();
assert.ok(await dlg.getByRole("link", { name: /WhatsApp/ }).isVisible());
assert.ok((await dlg.getByRole("link", { name: /@stickbe\.co/ }).getAttribute("href")).includes("instagram.com/stickbe.co"));
const sw = await pg.evaluate(() => document.documentElement.scrollWidth); assert.ok(sw <= 390);
// small phone, panel scrolls
await pg.setViewportSize({ width: 360, height: 560 }); await pg.waitForTimeout(300);
await pg.screenshot({ path: "/tmp/menu-360.png" });
assert.deepEqual(errs, []);
await b.close(); console.log("sidemenu ok");
