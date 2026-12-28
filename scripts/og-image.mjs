// Renders public/og-image.png (1200×630) from an HTML card with Playwright: `npm run og-image`.
// Playwright is not a project dependency. The script uses an installed copy (`npx playwright install chromium`
// or a preinstalled one); set PLAYWRIGHT_MODULE / CHROMIUM_PATH to point at a specific install.
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { books, bookBySlug } from '../src/lib/books.mjs';
import { coverArt, emblem } from '../src/lib/covers.mjs';
import { tools } from '../src/lib/labs.mjs';
import { site } from '../src/lib/site.mjs';

const require = createRequire(import.meta.url);
const candidates = [process.env.PLAYWRIGHT_MODULE, 'playwright', '/opt/node-tools/node_modules/playwright'].filter(Boolean);
let chromium;
for (const name of candidates) { try { ({ chromium } = require(name)); break; } catch {} }
if (!chromium) throw new Error('Playwright not found. Install it (npx playwright install chromium) or set PLAYWRIGHT_MODULE.');
const executablePath = process.env.CHROMIUM_PATH ?? (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);

const read = path => fs.readFileSync(new URL(`../${path}`, import.meta.url));
const face = (family, file, weight, style = 'normal') => `@font-face{font-family:'${family}';font-weight:${weight};font-style:${style};src:url(data:font/woff2;base64,${read(`public/fonts/${file}`).toString('base64')}) format('woff2')}`;
const safe = text => text.replaceAll('&', '&amp;');

// The same spines as on the home page's shelf (Spine.astro), drawn with the same stylesheet.
const spine = book => `<span class="sp stands sp-${book.bind} ${book.group}" style="--tall:${book.tall};--thick:${book.thick};--size:${book.size};--cloth:${book.cloth};--on:${book.on}">${book.mark ? emblem(book.slug) : ''}<span class="sp-title face-${book.face}">${book.lines.map(line => `<span>${line}</span>`).join('')}</span><span class="sp-grades">${tools.find(tool => tool.slug === book.slug).grades}</span></span>`;
const front = bookBySlug('plot-diagram');

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
  ${face('Literata', 'literata-latin-wght-normal.woff2', '200 900')}
  ${face('Literata', 'literata-latin-wght-italic.woff2', '200 900', 'italic')}
  ${face('Andika', 'andika-latin-400-normal.woff2', 400)}
  ${face('Andika', 'andika-latin-700-normal.woff2', 700)}
  ${face('Sofia Sans Extra Condensed', 'sofia-sans-extra-condensed-latin-wght-normal.woff2', '100 900')}
  :root{--font-display:'Literata';--font-body:'Andika';--font-spine:'Sofia Sans Extra Condensed';--u:.93px}
  *{box-sizing:border-box;margin:0}
  ${read('src/styles/books.css')}
  body{width:1200px;height:630px;overflow:hidden;background:#FFCB2E;color:#1C2150;font-family:Andika}
  .head{display:flex;align-items:center;gap:22px;padding:30px 40px 0}
  .head img{display:block;border-radius:6px}
  .name{font:800 46px/1.05 Literata;letter-spacing:-.015em}
  .what{font:400 27px/1.2 Andika;margin-top:3px}
  .shelf{position:absolute;left:0;right:0;bottom:44px;display:flex;align-items:flex-end;justify-content:center;gap:3px}
  .shelf .sp{inline-size:calc(var(--tall) * var(--u));block-size:calc(var(--thick) * var(--u));gap:8px;padding-inline:13px;border-radius:2px}
  .shelf .sp-title{font-size:calc(var(--size) * var(--u))}
  .shelf .sp-rules,.shelf .sp-ribs{padding-inline-start:30px}.shelf .sp-ribs{padding-inline-start:48px}
  .shelf .sp-rules .sp-title{margin-inline-end:16px}.shelf .sp-ribs .sp-title{margin-inline-end:34px}
  .shelf .sp-emblem{width:46px;height:46px}.shelf .sp-grades{width:42px;height:33px}
  .shelf .sp:nth-of-type(4),.shelf .sp:nth-of-type(8),.shelf .sp:nth-of-type(10){margin-right:14px}
  .shelf .cover{width:212px;margin-left:20px;box-shadow:-1px 0 0 #B93E0E}
  .shelf .cover-panel{padding:14px 16px 20px}.shelf .cover-title{font-size:26px}
  .board{position:absolute;left:0;right:0;bottom:0;height:44px;background:#FFDC6B;border-top:3px solid #E9AE10}
</style></head><body>
<div class="head"><img src="data:image/svg+xml;base64,${read('public/favicon.svg').toString('base64')}" width="84" height="84" alt=""><div><p class="name">${safe(site.name)}</p><p class="what">Free reading tools for classrooms, grades 2–8</p></div></div>
<div class="shelf">${books.map(spine).join('')}
<span class="cover" style="--cloth:${front.cloth}">${coverArt(front.slug)}<span class="cover-panel"><span class="cover-title">${front.name}</span></span></span></div>
<div class="board"></div>
</body></html>`;

const browser = await chromium.launch(executablePath ? { executablePath } : {});
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(html);
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: new URL('../public/og-image.png', import.meta.url).pathname });
await browser.close();
console.log('Wrote public/og-image.png (1200×630).');
