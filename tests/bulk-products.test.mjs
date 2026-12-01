import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { planBulk, validateBulk } from "../src/admin/bulkPrice.js";

// logic
const P = [
  { slug: "a", name: "A", price: 10 },
  { slug: "b", name: "B", price: 25, originalPrice: 30 },
  { slug: "c", name: "C", price: 100, variants: [{ label: "S", price: 100 }, { label: "L", price: 150 }] },
  { slug: "d", name: "D" },
];
let r = planBulk(P, { mode: "percent-up", value: "10" });
assert.deepEqual(r.changes.map((x) => [x.slug, x.after]), [["a", 11], ["b", 28], ["c", 110]]);
assert.equal(r.changes[1].patch.originalPrice, 33, "struck-through price moves the same way");
assert.deepEqual(r.changes[2].patch.variants.map((v) => v.price), [110, 165]);
assert.equal(r.skipped[0].slug, "d");
r = planBulk(P, { mode: "set", value: "20" });
assert.equal(r.changes.find((x) => x.slug === "b").patch.originalPrice, 30, "set keeps a higher original");
assert.ok(r.skipped.find((x) => x.slug === "c").skipped.match(/options/));
r = planBulk([{ slug: "b", name: "B", price: 25, originalPrice: 30 }], { mode: "set", value: "40" });
assert.equal(r.changes[0].patch.originalPrice, null, "original removed if no longer higher");
r = planBulk([{ slug: "x", name: "X", price: 3 }], { mode: "amount-down", value: "50" });
assert.equal(r.changes[0].after, 1, "never below ₹1");
r = planBulk([{ slug: "x", name: "X", price: 7 }], { mode: "set", value: "7" });
assert.equal(r.changes.length, 0, "no-op skipped");
for (const bad of ["", "0", "-5", "abc", "1.5"]) assert.ok(validateBulk({ mode: "set", value: bad }).error, bad);
assert.ok(validateBulk({ mode: "percent-down", value: "95" }).error);
assert.ok(validateBulk({ mode: "nope", value: "5" }).error);

// browser
const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium", args: ["--no-sandbox"] });
const pg = await b.newPage({ viewport: { width: 1280, height: 700 } });
const errs = []; pg.on("pageerror", (e) => errs.push(e.message));
await pg.goto("http://localhost:5199/admin.html#/admin/products"); await pg.evaluate(() => sessionStorage.clear()); await pg.reload(); await pg.waitForTimeout(700);
const rows = () => pg.locator(".sb-prodrow").count();
assert.equal(await rows(), 4);
await pg.getByLabel("Category").selectOption("stickers");
assert.equal(await rows(), 2);

await pg.getByRole("button", { name: "Change prices", exact: true }).click();
await pg.getByLabel("How").selectOption("percent-up");
await pg.getByLabel("Percent").fill("10");
let t = await pg.locator(".sb-bulk").innerText();
assert.match(t, /2 prices will change/); assert.match(t, /Panda Set: ₹70 → ₹77/); assert.match(t, /the 2 products shown/);
await pg.getByRole("button", { name: "Review and apply" }).click();
await pg.getByRole("button", { name: "Cancel" }).click();
assert.match(await pg.locator("main").innerText(), /₹70/, "cancel changes nothing");
await pg.getByRole("button", { name: "Review and apply" }).click();
await pg.getByRole("button", { name: "Yes, change them" }).click(); await pg.waitForTimeout(500);
t = await pg.locator("main").innerText();
assert.match(t, /Changed the price of 2 products/); assert.match(t, /₹77/); assert.match(t, /₹11/);
await pg.getByLabel("Category").selectOption("all");
assert.match(await pg.locator("main").innerText(), /₹20/, "other categories untouched");
await pg.screenshot({ path: "/tmp/bulk.png" });

// filters and place survive going to an edit page and back
await pg.getByLabel("Category").selectOption("memopads");
await pg.getByLabel("Status").selectOption("draft");
await pg.getByRole("link", { name: "Edit" }).first().click(); await pg.waitForTimeout(500);
assert.match(await pg.locator("main").innerText(), /Edit product/i);
await pg.getByRole("link", { name: "Back to products" }).click(); await pg.waitForTimeout(600);
assert.equal(await pg.getByLabel("Category").inputValue(), "memopads", "category kept");
assert.equal(await pg.getByLabel("Status").inputValue(), "draft", "status kept");
assert.equal(await rows(), 1);
assert.deepEqual(errs, []);
await b.close();
console.log("ok: bulk prices and list memory");
