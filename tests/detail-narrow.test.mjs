// The product card must never be wider than its frame (it used to slide sideways on phones for products with sizes).
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium", args: ["--no-sandbox"] });
for (const w of [320, 360, 375, 390, 412, 768, 1280]) {
  const pg = await b.newPage({ viewport: { width: w, height: 800 }, hasTouch: w < 700, isMobile: w < 700 });
  await pg.goto("http://localhost:5199/shop.html"); await pg.waitForTimeout(600);
  for (const [id, label] of [["-5", "with sizes"], ["-2", "plain"]]) {
    await pg.locator(`article[id$="${id}"] .sb-tile__open`).first().click(); await pg.waitForTimeout(350);
    const measure = () => pg.evaluate(() => {
      const d = document.querySelector('[role="dialog"]'); const box = d.getBoundingClientRect();
      const out = [...d.querySelectorAll("*")].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.right > box.right + 1 || r.left < box.left - 1); }).map((e) => String(e.className).split(" ")[0] || e.tagName);
      return { scroll: d.scrollWidth - d.clientWidth, out, page: document.documentElement.scrollWidth - innerWidth };
    });
    let m = await measure();
    assert.deepEqual([m.scroll, m.out, m.page], [0, [], 0], `${w}px ${label}: ${JSON.stringify(m)}`);
    if (id === "-5") { // after choosing a size, the chart and the buy row still fit
      await pg.getByLabel(/Small/).check({ force: true }); await pg.waitForTimeout(250);
      m = await measure();
      assert.deepEqual([m.scroll, m.out, m.page], [0, [], 0], `${w}px after choosing a size: ${JSON.stringify(m)}`);
      if (w === 360) await pg.screenshot({ path: "/tmp/narrow360.png" });
    }
    await pg.keyboard.press("Escape"); await pg.waitForTimeout(250);
  }
  await pg.close();
}
await b.close();
console.log("ok: product card fits at every width");
