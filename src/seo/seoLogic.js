// Search and share-preview text. Pure functions, no browser or database code,
// so the browser, the Vercel functions and the tests can all use the same file.
export const SITE_URL = "https://stickbe.store";
export const SITE_NAME = "StickBe";
export const DEFAULT_IMAGE = "/og-image.png";
export const DEFAULT_TITLE = "StickBe | Handmade stationery, stickers & posters";
export const DEFAULT_DESCRIPTION =
  "Cute homegrown stickers, washi tapes, memo pads, bookmarks and stationery from StickBe. Handmade with love, prepaid orders, bulk orders welcome.";

export const escapeHtml = (s) =>
  String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** One tidy line, cut at a word, never longer than `max`. */
export function clip(text, max) {
  const t = String(text ?? "").replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  const sp = cut.lastIndexOf(" ");
  return `${(sp > max * 0.6 ? cut.slice(0, sp) : cut).replace(/[\s,.;:-]+$/, "")}…`;
}

/** Turns "/products/a b.jpg" into a full web address. Pictures stored inline (data:) can't be shared, so they give "". */
export function absoluteUrl(path, base = SITE_URL) {
  const p = String(path ?? "").trim();
  if (!p || p.startsWith("data:")) return "";
  if (/^https?:\/\//i.test(p)) return p;
  // Only spaces and non-English letters need escaping; anything already written as %XX stays exactly as it is.
  const safe = p.replace(/[^\x21-\x7e]/g, (c) => encodeURIComponent(c));
  return `${base}${p.startsWith("/") ? "" : "/"}${safe}`;
}

const rupees = (n) => `₹${n}`;

export function homeMeta(settings = {}) {
  return {
    title: clip(settings.seoTitle, 70) || DEFAULT_TITLE,
    description: clip(settings.seoDescription, 160) || DEFAULT_DESCRIPTION,
    image: absoluteUrl(settings.seoImage) || absoluteUrl(DEFAULT_IMAGE),
    jsonLd: siteJsonLd(settings),
    path: "/",
    type: "website",
  };
}

export function productMeta(product, { price, categoryLabel = "" } = {}) {
  const name = clip(product.name, 70);
  const shown = price ?? product.price;
  const fallback = `${name}${categoryLabel ? `, ${categoryLabel.toLowerCase()}` : ""} from ${SITE_NAME}. Handmade with love, from ${rupees(shown)}.`;
  const images = [product.image, ...(Array.isArray(product.images) ? product.images : [])].map((i) => absoluteUrl(i)).filter(Boolean);
  return {
    title: `${name} | ${SITE_NAME}`,
    description: clip(product.description, 160) || fallback,
    image: images[0] || absoluteUrl(DEFAULT_IMAGE),
    path: `/product/${encodeURIComponent(product.slug)}`,
    type: "product",
    jsonLd: productJsonLd(product, { price: shown, images }),
  };
}

export function pageMeta(page) {
  const body = String(page.body || "").replace(/^#+\s*/gm, "").replace(/^[-*]\s+/gm, "");
  return {
    title: `${clip(page.title, 60)} | ${SITE_NAME}`,
    description: clip(body, 160) || DEFAULT_DESCRIPTION,
    image: absoluteUrl(DEFAULT_IMAGE),
    path: `/${page.slug}`,
    type: "article",
  };
}

export function isInStock(p) {
  if (p.inStock === false) return false;
  return typeof p.stock !== "number" || p.stock > 0;
}

export function productJsonLd(product, { price, images = [] }) {
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    ...(images.length ? { image: images } : {}),
    ...(product.description ? { description: clip(product.description, 500) } : {}),
    sku: product.slug,
    brand: { "@type": "Brand", name: SITE_NAME },
    offers: {
      "@type": "Offer",
      url: absoluteUrl(`/product/${encodeURIComponent(product.slug)}`),
      priceCurrency: "INR",
      price: String(price ?? product.price),
      itemCondition: "https://schema.org/NewCondition",
      availability: isInStock(product) ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    },
  };
}

export function siteJsonLd(settings = {}) {
  const sameAs = [settings.instagramUrl].filter((u) => /^https?:\/\//.test(u || ""));
  return [
    { "@context": "https://schema.org", "@type": "Organization", name: SITE_NAME, url: SITE_URL, logo: absoluteUrl("/logo.png"), ...(sameAs.length ? { sameAs } : {}) },
    { "@context": "https://schema.org", "@type": "WebSite", name: SITE_NAME, url: SITE_URL },
  ];
}

/** JSON that is safe inside a <script> tag. */
export const safeJson = (o) => JSON.stringify(o).replace(/</g, "\\u003c").replace(/[\u2028\u2029]/g, "");

/** The head tags for one page, as HTML text. */
export function metaTags(meta, { noindex = false } = {}) {
  const url = absoluteUrl(meta.path || "/");
  const t = escapeHtml(meta.title), d = escapeHtml(meta.description), i = escapeHtml(meta.image || "");
  const out = [
    `<title>${t}</title>`,
    `<meta name="description" content="${d}" data-sb-seo>`,
    `<link rel="canonical" href="${escapeHtml(url)}" data-sb-seo>`,
    `<meta property="og:site_name" content="${SITE_NAME}" data-sb-seo>`,
    `<meta property="og:type" content="${meta.type === "product" ? "product" : "website"}" data-sb-seo>`,
    `<meta property="og:title" content="${t}" data-sb-seo>`,
    `<meta property="og:description" content="${d}" data-sb-seo>`,
    `<meta property="og:url" content="${escapeHtml(url)}" data-sb-seo>`,
    ...(i ? [`<meta property="og:image" content="${i}" data-sb-seo>`] : []),
    `<meta name="twitter:card" content="${i ? "summary_large_image" : "summary"}" data-sb-seo>`,
    `<meta name="twitter:title" content="${t}" data-sb-seo>`,
    `<meta name="twitter:description" content="${d}" data-sb-seo>`,
    ...(i ? [`<meta name="twitter:image" content="${i}" data-sb-seo>`] : []),
    ...(noindex ? [`<meta name="robots" content="noindex, nofollow" data-sb-seo>`] : []),
  ];
  for (const ld of [meta.jsonLd].flat().filter(Boolean)) out.push(`<script type="application/ld+json" data-sb-seo>${safeJson(ld)}</script>`);
  return out.join("\n");
}

/** Puts a page's tags into the site's index.html, replacing any it already has (never doubling up). */
export function injectMeta(html, meta, opts) {
  const strip = [
    /<title>[\s\S]*?<\/title>/gi,
    /<meta\s+name=["'](?:description|robots|twitter:[a-z:]+)["'][^>]*>/gi,
    /<meta\s+property=["']og:[a-z:_]+["'][^>]*>/gi,
    /<link\s+rel=["']canonical["'][^>]*>/gi,
    /<script[^>]*data-sb-seo[^>]*>[\s\S]*?<\/script>/gi,
  ];
  let out = String(html);
  for (const re of strip) out = out.replace(re, "");
  const block = metaTags(meta, opts);
  return /<\/head>/i.test(out) ? out.replace(/<\/head>/i, `${block}\n</head>`) : `${block}\n${out}`;
}

/** sitemap.xml text. `entries` are { path, lastmod? }. */
export function sitemapXml(entries) {
  const urls = entries.map((e) => `  <url><loc>${escapeHtml(absoluteUrl(e.path))}</loc>${e.lastmod ? `<lastmod>${new Date(e.lastmod).toISOString().slice(0, 10)}</lastmod>` : ""}</url>`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`;
}

/** Paths that should never appear in search. */
export const NOINDEX_PREFIXES = ["/cart", "/checkout", "/account", "/sign-in", "/wishlist", "/order-confirmation", "/admin"];
export const isNoindexPath = (p) => NOINDEX_PREFIXES.some((x) => p === x || p.startsWith(`${x}/`));
