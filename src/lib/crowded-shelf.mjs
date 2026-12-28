// A long shelf packed with books, drawn as one SVG: the backdrop for the audiobook pages. The books carry no
// titles, so nobody takes them for links. Sizes, colors and bindings come from a seeded generator, so the
// shelf is the same on every build.
import { INK } from './covers.mjs';

const CLOTH = [INK.orange, INK.blue, INK.navy, INK.white, INK.rust, INK.deep, INK.sky, '#F58B57', INK.navy, INK.blue, INK.orange, INK.white];
const DARK = new Set([INK.orange, INK.blue, INK.navy, INK.rust, INK.deep]);

/** An SVG string, `width` by `height` units, with books standing on a ledge along the bottom. */
export function crowdedShelfSvg({ width = 1920, height = 190, seed = 11, className = 'crowded-shelf' } = {}) {
  let state = seed;
  const random = () => { state = (state * 48271) % 2147483647; return state / 2147483647; };
  const between = (low, high) => Math.round(low + random() * (high - low));
  const ledge = 20, floor = height - ledge;
  const out = [];
  let x = -6, last = -1;
  const rect = (rx, y, w, h, fill) => `<path fill="${fill}" d="M${rx},${y}h${w}v${h}h${-w}z"/>`;
  while (x < width) {
    const w = between(15, 38), h = between(Math.round(floor * .56), floor - 12), y = floor - h;
    let pick; do pick = Math.floor(random() * CLOTH.length); while (CLOTH[pick] === CLOTH[last]);
    last = pick;
    const cloth = CLOTH[pick], foil = DARK.has(cloth) ? (random() < .55 ? INK.yellow : INK.white) : INK.navy;
    const inner = w - 4;
    const kind = Math.floor(random() * 5);
    let trim = '';
    if (kind === 0) trim = rect(x, y + 9, w, 4, foil) + rect(x, y + 16, w, 1.5, foil) + rect(x, floor - 16, w, 4, foil);
    if (kind === 1) trim = rect(x + 4, y + 18, w - 8, between(26, 46), INK.white) + (DARK.has(cloth) ? '' : rect(x + 4, y + 18, w - 8, 3, INK.navy));
    if (kind === 2) trim = [0, 1, 2, 3].map(i => rect(x, y + 14 + i * Math.round((h - 30) / 3), w, 3, foil)).join('');
    if (kind === 3) trim = rect(x, y + Math.round(h * .62), w, floor - y - Math.round(h * .62), foil);
    if (kind === 4) trim = `<circle cx="${x + w / 2}" cy="${y + 20}" r="${Math.min(7, inner / 2 - 2)}" fill="${foil}"/>`;
    // Every so often a book leans on its neighbor.
    const lean = random() < .07 && h < floor - 24;
    const book = rect(x, y, w, h, cloth) + trim + `<path fill="#000" fill-opacity=".16" d="M${x + w - 3},${y}h3v${h}h-3z"/>`;
    if (lean) {
      const angle = between(5, 8), shift = Math.round(h * Math.sin(angle * Math.PI / 180));
      out.push(`<g transform="translate(${shift - 0} 0) rotate(${-angle} ${x} ${floor})">${book}</g>`);
      x += w + shift + 3;
    } else {
      out.push(book);
      x += w + (random() < .04 ? between(14, 40) : 0);
    }
  }
  return `<svg class="${className}" viewBox="0 0 ${width} ${height}" preserveAspectRatio="xMinYMax slice" aria-hidden="true" focusable="false">${out.join('')}<path fill="#FFDC6B" d="M0,${floor}h${width}v${ledge}H0z"/><path fill="#E9AE10" d="M0,${height - 4}h${width}v4H0z"/></svg>`;
}
