// /sitemap.xml: the home page, every published page and every product that is not a draft or archived.
import { getDb } from "./_lib/firebaseAdmin.js";
import { sitemapXml } from "../src/seo/seoLogic.js";

export function createHandler({ getDb: db = getDb } = {}) {
  return async function handler(req, res) {
    try {
      const database = db();
      const [products, pages] = await Promise.all([database.collection("products").get(), database.collection("pages").get()]);
      const entries = [{ path: "/" }];
      for (const d of pages.docs) if (d.data().published === true) entries.push({ path: `/${d.id}`, lastmod: d.data().updatedAt });
      for (const d of products.docs) {
        const p = d.data();
        if (p.status !== "draft" && p.status !== "archived") entries.push({ path: `/product/${encodeURIComponent(d.id)}`, lastmod: p.updatedAt });
      }
      res.setHeader("Content-Type", "application/xml; charset=utf-8");
      res.setHeader("Cache-Control", "public, s-maxage=3600, stale-while-revalidate=86400");
      return res.status(200).send(sitemapXml(entries));
    } catch (e) {
      console.error("sitemap failed", e);
      res.setHeader("Cache-Control", "no-store");
      return res.status(500).send("Sitemap is not available right now.");
    }
  };
}

export default createHandler();
