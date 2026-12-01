import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { validateProduct, emptyProduct, productToForm } from "../src/admin/productForm.js";

// form logic
const ctx = { isNew: true, takenSlugs: [], categoryIds: ["wallposters"] };
const base = (variants) => ({ ...emptyProduct("wallposters"), name: "Poster", slug: "poster", price: "", image: "/products/p.jpg", status: "published", hasVariants: true, variants });
let r = validateProduct(base([{ label: "Small", price: "199", sizeChart: "/products/s.jpg" }, { label: "Large", price: "399", sizeChart: "" }]), ctx);
assert.equal(r.errors, undefined, JSON.stringify(r.errors));
const v = r.data.variants;
assert.equal(r.data.price, 199, "price is the lowest option");
assert.deepEqual(v[0], { label: "Small", price: 199, sizeChart: "/products/s.jpg" });
assert.deepEqual(v[1], { label: "Large", price: 399 }, "no empty sizeChart key saved");
r = validateProduct(base([{ label: "Small", price: "199", sizeChart: "javascript:alert(1)" }]), ctx);
assert.ok(r.errors.variants, "unsafe chart path rejected");
const f = productToForm({ ...base([]), variants: [{ label: "S", price: 5, sizeChart: "/a.jpg" }] });
assert.equal(f.variants[0].sizeChart, "/a.jpg");

// an existing product with an older slug (like "+1000-aura-sticker") must still save
r = validateProduct({ ...base([]), hasVariants: false, price: "12", slug: "+1000-aura-sticker" }, { ...ctx, isNew: false });
assert.equal(r.errors, undefined, JSON.stringify(r.errors));
assert.equal(r.data.slug, "+1000-aura-sticker");
assert.ok(validateProduct({ ...base([]), hasVariants: false, price: "12", slug: "+bad" }, ctx).errors.slug, "new slugs are still checked");

// browser
const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium", args: ["--no-sandbox"] });
const pg = await b.newPage({ viewport: { width: 1280, height: 900 } });
const errs = []; pg.on("pageerror", (e) => errs.push(e.message));
await pg.goto("http://localhost:5199/shop.html"); await pg.waitForTimeout(800);
await pg.locator("article[id^=\"product-\"][id$=\"-5\"] .sb-tile__open").first().click();
const dlg = pg.getByRole("dialog").first();
await dlg.waitFor();
assert.equal(await dlg.locator(".sb-detail__chart").count(), 0, "no chart before a size is chosen");
const photo = () => dlg.locator("img").first().getAttribute("src");
const before = await photo();
await dlg.getByLabel(/Small/).check({ force: true });
const chart = dlg.locator(".sb-detail__chart-btn img");
assert.match(await chart.getAttribute("alt"), /Size chart for Small/);
const s1 = await chart.getAttribute("src");
assert.equal(await photo(), before, "poster photo unchanged");
await dlg.getByLabel(/Medium/).check({ force: true });
const s2 = await chart.getAttribute("src");
assert.notEqual(s1, s2, "chart changes per size");
assert.equal(await photo(), before, "poster photo still unchanged");
await dlg.getByLabel(/Large/).check({ force: true });
assert.equal(await dlg.locator(".sb-detail__chart").count(), 0, "size without a chart shows none");
await dlg.getByLabel(/Small/).check({ force: true });
await dlg.locator(".sb-detail__chart-btn").click();
assert.equal(await pg.getByRole("dialog").count(), 2, "enlarged chart opens");
await pg.keyboard.press("Escape"); await pg.waitForTimeout(200);
assert.equal(await pg.getByRole("dialog").count(), 1, "Esc closes only the chart");
await pg.screenshot({ path: "/tmp/variants.png" });
assert.deepEqual(errs, []);
await b.close();
console.log("ok: size charts per option");
