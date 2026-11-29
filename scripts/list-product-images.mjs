// Writes src/admin/productImages.json (every image in public/products) and
// src/admin/galleryMedia.json (every image and video in public/gallery).
// The admin uses them for its photo dropdowns. Runs before `npm run dev` and `npm run build`.
import { mkdirSync, readdirSync, writeFileSync, existsSync } from "node:fs";

function list(dir, urlPrefix, pattern) {
  return existsSync(dir)
    ? readdirSync(dir, { withFileTypes: true })
        .filter((e) => e.isFile() && pattern.test(e.name))
        .map((e) => `${urlPrefix}${e.name}`)
        .sort((a, b) => a.localeCompare(b))
    : [];
}

const products = list("public/products", "/products/", /\.(jpe?g|png|webp|avif|gif)$/i);
const gallery = list("public/gallery", "/gallery/", /\.(jpe?g|png|webp|avif|gif|mp4|webm|mov|m4v)$/i);
mkdirSync("src/admin", { recursive: true });
writeFileSync("src/admin/productImages.json", JSON.stringify(products, null, 2) + "\n");
writeFileSync("src/admin/galleryMedia.json", JSON.stringify(gallery, null, 2) + "\n");
console.log(`Found ${products.length} product photos and ${gallery.length} gallery files.`);
