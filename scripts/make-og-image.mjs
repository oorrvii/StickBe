// Makes public/og-image.png (1200 × 630), the picture shown when the homepage link is shared.
// Run:  node scripts/make-og-image.mjs   (needs Playwright; the finished picture is already in the project)
import { writeFileSync, mkdirSync, readFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const font = (p) => pathToFileURL(path.join(root, "node_modules", p)).href;
const logo = `data:image/png;base64,${readFileSync(path.join(root, "public/logo.png")).toString("base64")}`;

const html = `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:B;src:url(${font("@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-latin-wght-normal.woff2")});font-weight:200 800}
@font-face{font-family:D;src:url(${font("@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2")});font-weight:100 1000}
@font-face{font-family:I;src:url(${font("@fontsource/instrument-serif/files/instrument-serif-latin-400-italic.woff2")});font-style:italic}
*{box-sizing:border-box;margin:0}
body{width:1200px;height:630px;background:#f7f1e3;position:relative;overflow:hidden;font-family:D}
.panel{position:absolute;right:0;top:0;bottom:0;width:420px;background:#2b1038}
.dot{position:absolute;border-radius:50%}
.d1{width:210px;height:210px;background:#ffd966;right:150px;top:70px}
.d2{width:130px;height:130px;background:#ff6f59;right:60px;top:330px}
.d3{width:170px;height:170px;background:#dcd2f7;right:230px;top:380px}
.d4{width:70px;height:70px;background:#5b2fe6;right:40px;top:90px}
.wrap{position:absolute;left:80px;top:0;bottom:0;width:640px;display:flex;flex-direction:column;justify-content:center;gap:26px}
.brand{display:flex;align-items:center;gap:18px}
.brand img{width:84px;height:84px;border-radius:50%}
.brand b{font:800 56px B;color:#2b1038;letter-spacing:-1px}
h1{font:800 70px/1.02 B;color:#2b1038;letter-spacing:-2px}
h1 i{font:italic 400 82px I;color:#5b2fe6;letter-spacing:0}
p{font:500 28px/1.35 D;color:#43205a}
</style>
<div class="panel"></div><div class="dot d3"></div><div class="dot d1"></div><div class="dot d4"></div><div class="dot d2"></div>
<div class="wrap"><div class="brand"><img src="${logo}"><b>StickBe</b></div>
<h1>Bringing little <i>joys</i> to your everyday.</h1>
<p>Handmade stickers, washi tapes, memo pads, bookmarks and stationery.</p></div>`;

const { chromium } = await import("playwright").catch(() => import("playwright-core"));
const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM, args: ["--no-sandbox"] } : {});
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
const tmp = path.join(root, "node_modules", ".og.html");
mkdirSync(path.dirname(tmp), { recursive: true });
writeFileSync(tmp, html);
await page.goto(pathToFileURL(tmp).href);
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: path.join(root, "public/og-image.png") });
await browser.close();
console.log("wrote public/og-image.png");
