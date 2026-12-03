import { getDb } from "./_lib/firebaseAdmin.js";
import { sitemapXml } from "../src/seo/seoLogic.js";

export function createHandler({ getDb: db = getDb } = {}) {
  return async function handler(req, res) {
    try {
      const database = db();
      const [products, pages] = await Promise.all([database.collection("products").get(), database.collection("pages").get()]);
      console.log("Sitemap Firestore counts:", {
      products: products.size,
      pages: pages.size,
      liveProducts: products.docs.filter((d) => {
      const p = d.data();
      return !p.status || p.status === "published";
  }).length,
  publishedPages: pages.docs.filter((d) => d.data().published === true).length,
});
      const entries = [{ path: "/" }];
      for (const d of pages.docs) if (d.data().published === true) entries.push({ path: `/${d.id}`, lastmod: d.data().updatedAt });
      for (const d of products.docs) {
        const p = d.data();
        if (!p.status || p.status === "published") {
          entries.push({
           path: `/product/${encodeURIComponent(p.slug || d.id)}`,
           lastmod: p.updatedAt,
          });
        }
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
