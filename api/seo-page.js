// Share previews and search tags for the home page and product pages.
// WhatsApp, Instagram and Google's first pass read the HTML as it arrives and don't run our JavaScript,
// so this function sends the real site page with the right title, picture and price already inside it.
// Anything unexpected falls back to the plain site page, so a customer never sees an error because of SEO.
import { getDb } from "./_lib/firebaseAdmin.js";
import { discounted } from "./_lib/pricing.js";
import { activeSalePercent } from "./_lib/sale.js";
import { homeMeta, productMeta, siteJsonLd, injectMeta } from "../src/seo/seoLogic.js";

const hostOf = (req) => req.headers["x-forwarded-host"] || req.headers.host || "stickbe.store";
const protoOf = (req) => (String(hostOf(req)).startsWith("localhost") ? "http" : "https");

async function siteHtml(req) {
  const headers = { "x-sb-seo": "1" };

  if (req.headers.cookie) {
    headers.cookie = req.headers.cookie;
  }

  if (req.headers["x-vercel-protection-bypass"]) {
    headers["x-vercel-protection-bypass"] =
      req.headers["x-vercel-protection-bypass"];
  }

  const r = await fetch(
    `${protoOf(req)}://${hostOf(req)}/index.html`,
    { headers }
  );

  if (!r.ok) throw new Error(`index.html ${r.status}`);

  const html = await r.text();

  if (!html.includes('id="root"')) {
    throw new Error("index.html looks wrong");
  }

  return html;
}

export function createHandler({ getDb: db = getDb, getHtml = siteHtml } = {}) {
  return async function handler(req, res) {
    let slug = String(req.query?.slug || ""); // not trimmed: a leading "+" can arrive as a space
    let html;
    try {
      html = await getHtml(req);
    } catch (e) {
      console.error("seo-page: no index.html", e);
      res.setHeader("Cache-Control", "no-store");
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      return res.status(200).send('<!doctype html><meta http-equiv="refresh" content="0;url=/">');
    }
    try {
      const database = db();
      const settingsSnap = await database.collection("settings").doc("site").get();
      const settings = settingsSnap.exists ? settingsSnap.data() : {};
      let meta = null;
      if (slug) {
        // "+" in an address can arrive as a space, so try both.
        let snap = await database.collection("products").doc(slug).get();
        if (!snap.exists && slug.includes(" ")) snap = await database.collection("products").doc(slug.replace(/ /g, "+")).get();
        const p = snap.exists ? snap.data() : null;
        if (snap.exists) slug = snap.id;
        if (p && p.status !== "draft" && p.status !== "archived") {
          const percent = activeSalePercent(settings.sale, Date.now());
          meta = productMeta({ ...p, slug }, { price: discounted(Number(p.price), percent) });
        }
      } else {
        meta = { ...homeMeta(settings), jsonLd: siteJsonLd(settings) };
      }
      if (meta) html = injectMeta(html, meta);
    } catch (e) {
      console.error("seo-page: using the plain page", e);
    }
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Cache-Control", "public, s-maxage=300, stale-while-revalidate=86400");
    return res.status(200).send(html);
  };
}

export default createHandler();
