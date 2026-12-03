import assert from "node:assert/strict";
import { clip, absoluteUrl, homeMeta, productMeta, pageMeta, injectMeta, metaTags, sitemapXml, isNoindexPath, siteJsonLd, DEFAULT_TITLE } from "../src/seo/seoLogic.js";
import { createHandler as seoHandler } from "../api/seo-page.js";
import { createHandler as sitemapHandler } from "../api/sitemap.js";
import { settingsToForm, validateSettings } from "../src/admin/settingsForm.js";
import { mergeSettings } from "../src/site/siteSettingsLogic.js";

// ---- text helpers
assert.equal(clip("  hello   world ", 50), "hello world");
assert.ok(clip("word ".repeat(100), 60).length <= 60 && clip("word ".repeat(100), 60).endsWith("…"));
assert.equal(absoluteUrl("/products/a b.jpg"), "https://stickbe.store/products/a%20b.jpg");
assert.equal(absoluteUrl("https://x.com/a.png"), "https://x.com/a.png");
assert.equal(absoluteUrl("data:image/png;base64,AAA"), "", "inline pictures can't be shared");
assert.equal(absoluteUrl(""), "");

// ---- home
let m = homeMeta({});
assert.equal(m.title, DEFAULT_TITLE); assert.equal(m.image, "https://stickbe.store/og-image.png");
m = homeMeta({ seoTitle: "My title", seoDescription: "My text", seoImage: "/x.png" });
assert.deepEqual([m.title, m.description, m.image], ["My title", "My text", "https://stickbe.store/x.png"]);

// ---- product
const prod = { slug: "+1000-aura-sticker", name: "+1000 Aura Sticker", price: 12, image: "/products/aura.jpg", description: "A cheeky <b>sticker</b> & more", category: "stickers" };
m = productMeta(prod, { price: 11 });
assert.equal(m.title, "+1000 Aura Sticker | StickBe");
assert.equal(m.path, "/product/%2B1000-aura-sticker");
assert.equal(m.image, "https://stickbe.store/products/aura.jpg");
assert.equal(m.jsonLd.offers.price, "11"); assert.equal(m.jsonLd.offers.priceCurrency, "INR");
assert.match(m.jsonLd.offers.availability, /InStock/);
assert.match(productMeta({ ...prod, stock: 0 }).jsonLd.offers.availability, /OutOfStock/);
assert.match(productMeta({ ...prod, inStock: false }).jsonLd.offers.availability, /OutOfStock/);
assert.match(productMeta({ ...prod, description: "" }).description, /Handmade with love, from ₹12/);
assert.ok(!("aggregateRating" in m.jsonLd) && !("review" in m.jsonLd), "no made-up ratings");

// ---- injection: replaces, never doubles, and escapes
const base = '<!doctype html><html><head><meta charset="utf-8"><title>stickbe</title><meta name="description" content="old"><meta property="og:title" content="old"><link rel="canonical" href="x"><script src="https://cdn.emailjs.com/x.js"></script></head><body><div id="root"></div></body></html>';
let out = injectMeta(base, m);
assert.equal((out.match(/<title>/g) || []).length, 1);
assert.equal((out.match(/name="description"/g) || []).length, 1);
assert.equal((out.match(/og:title/g) || []).length, 1);
assert.equal((out.match(/rel="canonical"/g) || []).length, 1);
assert.match(out, /A cheeky &lt;b&gt;sticker&lt;\/b&gt; &amp; more/, "html in descriptions is escaped");
assert.match(out, /emailjs/, "other head tags are kept");
assert.match(out, /<div id="root">/);
assert.match(out, /application\/ld\+json/);
assert.ok(!/<script[^>]*ld\+json[^>]*>[^<]*<[^/]/.test(out), "json-ld cannot break out of its script tag");
const evil = injectMeta(base, { ...m, jsonLd: { name: "</script><script>alert(1)</script>" } });
assert.equal((evil.match(/<script/g) || []).length, 2, "an evil name can't add a script tag");
assert.equal(injectMeta(injectMeta(base, m), m).match(/og:title/g).length, 1, "running twice doesn't double up");
assert.match(metaTags({ title: "T", description: "D", path: "/cart" }, { noindex: true }), /noindex/);
assert.ok(!/noindex/.test(metaTags({ title: "T", description: "D", path: "/" })));
assert.ok(isNoindexPath("/cart") && isNoindexPath("/account/orders/5") && isNoindexPath("/admin/products") && !isNoindexPath("/product/x") && !isNoindexPath("/cartoon"));
assert.equal(pageMeta({ slug: "about", title: "About", body: "## Hi\n- one\nSome text" }).description, "Hi one Some text");
assert.equal(siteJsonLd({ instagramUrl: "https://instagram.com/stickbe.co" })[0].sameAs[0], "https://instagram.com/stickbe.co");
assert.ok(!("sameAs" in siteJsonLd({})[0]));

// ---- sitemap xml
const xml = sitemapXml([{ path: "/" }, { path: "/product/a%26b", lastmod: Date.UTC(2026, 11, 1) }]);
assert.match(xml, /<loc>https:\/\/stickbe\.store\/<\/loc>/); assert.match(xml, /a%26b<\/loc><lastmod>2026-12-01/);

// ---- functions with a pretend database
const docs = {
  "settings/site": { sale: { active: true, percent: 50, startsAt: "", endsAt: "" }, seoTitle: "Custom home title" },
  "products/+1000-aura-sticker": { ...prod, status: "published" },
  "products/secret": { name: "Secret", price: 5, status: "draft" },
  "products/old": { name: "Old", price: 5, status: "archived" },
  "products/plain": { name: "Plain", price: 100, image: "/p.jpg" },
  "pages/about": { published: true, title: "About", updatedAt: 1 },
  "pages/hidden": { published: false, title: "Hidden" },
};
const fakeDb = () => ({
  collection: (c) => ({
    doc: (id) => ({ get: async () => ({ exists: `${c}/${id}` in docs, id, data: () => docs[`${c}/${id}`] }) }),
    get: async () => ({ docs: Object.entries(docs).filter(([k]) => k.startsWith(`${c}/`)).map(([k, v]) => ({ id: k.slice(c.length + 1), data: () => v })) }),
  }),
});
const mkRes = () => { const r = { headers: {}, setHeader: (k, v) => (r.headers[k] = v), status: (n) => ((r.code = n), r), send: (b) => ((r.body = b), r) }; return r; };
const run = async (h, query = {}) => { const res = mkRes(); await h({ query, headers: { host: "stickbe.store" } }, res); return res; };
const seo = seoHandler({ getDb: fakeDb, getHtml: async () => base });

let r = await run(seo, { slug: "+1000-aura-sticker" });
assert.equal(r.code, 200); assert.match(r.body, /<title>\+1000 Aura Sticker \| StickBe<\/title>/);
assert.match(r.body, /"price":"6"/, "the sale price is what's shown (50% off ₹12)");
assert.match(r.headers["Cache-Control"], /s-maxage=300/);
r = await run(seo, { slug: " 1000-aura-sticker".replace(" ", " ") });
assert.match(r.body, /Aura Sticker/, "a + that arrived as a space still finds the product");
for (const s of ["secret", "old", "nope"]) { r = await run(seo, { slug: s }); assert.equal(r.code, 200); assert.ok(!/ld\+json/.test(r.body) && /<title>stickbe<\/title>/.test(r.body), `${s}: plain page, nothing leaked`); }
r = await run(seo, {}); assert.match(r.body, /<title>Custom home title<\/title>/); assert.match(r.body, /"@type":"Organization"/);
// failures never break the page
const broken = seoHandler({ getDb: () => { throw new Error("db down"); }, getHtml: async () => base });
r = await run(broken, { slug: "plain" }); assert.equal(r.code, 200); assert.match(r.body, /id="root"/);
const noHtml = seoHandler({ getDb: fakeDb, getHtml: async () => { throw new Error("x"); } });
r = await run(noHtml, { slug: "plain" }); assert.equal(r.code, 200); assert.match(r.body, /refresh/);

const sm = sitemapHandler({ getDb: fakeDb });
r = await run(sm);
assert.equal(r.code, 200); assert.match(r.headers["Content-Type"], /xml/);
assert.match(r.body, /product\/%2B1000-aura-sticker/); assert.match(r.body, /product\/plain/); assert.match(r.body, /stickbe\.store\/about/);
assert.ok(!/secret|old<|hidden/.test(r.body), "drafts, archived and unpublished pages stay out");
r = await run(sitemapHandler({ getDb: () => { throw new Error("x"); } })); assert.equal(r.code, 500);

// ---- admin settings fields
const f = settingsToForm(mergeSettings({ seoTitle: "A", seoDescription: "B", seoImage: "/x.png" }));
assert.deepEqual([f.seoTitle, f.seoDescription, f.seoImage], ["A", "B", "/x.png"]);
let v = validateSettings({ ...f, seoTitle: " New ", seoImage: "" });
assert.equal(v.errors, undefined, JSON.stringify(v.errors)); assert.equal(v.data.seoTitle, "New"); assert.equal(v.data.seoImage, "");
assert.ok(validateSettings({ ...f, seoTitle: "x".repeat(71) }).errors.seoTitle);
assert.ok(validateSettings({ ...f, seoDescription: "x".repeat(161) }).errors.seoDescription);
assert.ok(validateSettings({ ...f, seoImage: "javascript:alert(1)" }).errors.seoImage);
console.log("ok: seo");
