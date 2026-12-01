// Smoke test of the real App (not the harness): wiring between header, side menu, contact form and routes.
// Needs `npm run dev` on port 5199. Firebase is unreachable here, so the catalog is empty; that is fine for wiring checks.
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium", args: ["--no-sandbox"] });
const errs = [];
const mk = async (w, h) => {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, reducedMotion: "reduce" });
  await ctx.route("**/@emailjs/browser@4/dist/email.min.js", (r) => r.fulfill({ contentType: "text/javascript", body: "window.emailjs={init(){},send(s,t,p){window.__mail=(window.__mail||[]).concat([{s,t,p}]);return Promise.resolve();}};" }));
  const pg = await ctx.newPage();
  pg.on("pageerror", (e) => errs.push(e.message));
  return pg;
};
const BASE = "http://localhost:5199";
// desktop: home renders, contact form sends through EmailJS with the same ids and fields
{
  const pg = await mk(1280, 900);
  await pg.goto(BASE + "/"); await pg.waitForTimeout(2500);
  assert.ok((await pg.locator("#main-content h1").innerText()).length > 5, "hero headline");
  await pg.locator("#feedback").scrollIntoViewIfNeeded();
  await pg.getByLabel("Your name").fill("Asha Verma");
  await pg.getByLabel("Email").fill("asha@mail.com");
  await pg.getByLabel("Your feedback or question").fill("Lovely stickers");
  await pg.getByRole("button", { name: "Send message" }).click(); await pg.waitForTimeout(500);
  assert.match(await pg.locator("#feedback").innerText(), /Thanks for reaching out/);
  const mail = await pg.evaluate(() => window.__mail);
  assert.equal(mail.length, 1);
  assert.deepEqual([mail[0].s, mail[0].t], ["service_4w4qk8t", "template_2hmzuv6"]);
  assert.deepEqual(mail[0].p, { from_name: "Asha Verma", from_email: "asha@mail.com", message: "Lovely stickers" });
  // header icons route to the real pages
  await pg.getByRole("button", { name: /^Cart/ }).click(); await pg.waitForURL("**/cart");
  await pg.goBack(); await pg.waitForTimeout(500);
  await pg.getByRole("button", { name: /^Wishlist/ }).click(); await pg.waitForURL("**/wishlist");
  await pg.close();
}
// phone: side menu opens on home and on a content page, and routes work
{
  const pg = await mk(390, 800);
  await pg.goto(BASE + "/"); await pg.waitForTimeout(2000);
  await pg.getByRole("button", { name: /menu/i }).first().click(); await pg.waitForTimeout(400);
  const dlg = pg.getByRole("dialog", { name: "Menu" });
  assert.ok(await dlg.isVisible());
  await dlg.getByRole("button", { name: /Cart/ }).click(); await pg.waitForURL("**/cart");
  await pg.goto(BASE + "/about"); await pg.waitForTimeout(1500);
  await pg.getByRole("button", { name: /menu/i }).first().click(); await pg.waitForTimeout(400);
  await dlg.getByRole("button", { name: /Wishlist/ }).click(); await pg.waitForURL("**/wishlist");
  await pg.close();
}
assert.deepEqual(errs, []);
await b.close(); console.log("real-app ok");
