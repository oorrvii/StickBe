import { useEffect } from "react";
import { metaTags, safeJson } from "./seoLogic.js";

// Pages ask for their tags; the most specific page (highest priority, then newest) wins.
// When a page goes away its request is removed and the next one takes over.
const stack = [];
let nextId = 1;
let originalTitle = null;

function apply() {
  const top = stack.slice().sort((a, b) => b.priority - a.priority || b.id - a.id)[0];
  document.head.querySelectorAll("[data-sb-seo-live]").forEach((n) => n.remove());
  if (!top) {
    if (originalTitle !== null) document.title = originalTitle;
    return;
  }
  if (originalTitle === null) originalTitle = document.title;
  const { meta, noindex } = top;
  document.title = meta.title;
  // Build the tags with the same function the server uses, then copy them in.
  const tpl = document.createElement("template");
  tpl.innerHTML = metaTags(meta, { noindex });
  // New structured data replaces the old (once, so a page with two entries keeps both).
  if (tpl.content.querySelector("script")) document.head.querySelectorAll('script[type="application/ld+json"]').forEach((o) => o.remove());
  tpl.content.querySelectorAll("[data-sb-seo]").forEach((n) => {
    if (n.tagName !== "SCRIPT") {
      // Remove the static copy from index.html or the server so there is only one of each.
      const attr = n.hasAttribute("name") ? "name" : n.hasAttribute("property") ? "property" : "rel";
      document.head.querySelectorAll(`${n.tagName.toLowerCase()}[${attr}="${n.getAttribute(attr)}"]`).forEach((o) => o.remove());
    }
    n.setAttribute("data-sb-seo-live", "");
    document.head.appendChild(n);
  });
}

/** Set this page's title, description, share picture and address. */
export function useSeo(meta, { priority = 1, noindex = false } = {}) {
  const key = safeJson({ meta, noindex });
  useEffect(() => {
    if (!meta) return undefined;
    const entry = { id: nextId++, priority, meta, noindex };
    stack.push(entry);
    apply();
    return () => {
      stack.splice(stack.indexOf(entry), 1);
      apply();
    };
    // `key` stands for meta and noindex; priority never changes for a page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, priority]);
}
