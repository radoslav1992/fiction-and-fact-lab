// The drawings on the book covers: one per tool, plus small emblems for some of the spines. Everything is
// geometry worked out here from circles, straight edges and even spacing, in the site's five inks, so the
// twelve covers read as one series. Used by the home page shelf, the Tools hub and the share image.
export const INK = { orange: '#E4551B', peach: '#F9A877', rust: '#B93E0E', blue: '#1F55A5', sky: '#A9C8F2', deep: '#163E7E', navy: '#1C2150', yellow: '#FFCB2E', white: '#FFFFFF' };
const { orange, peach, rust, blue, sky, deep, navy, yellow, white } = INK;

const r = value => Math.round(value * 10) / 10;
const TAU = Math.PI * 2;
/** A point on a circle; angles run clockwise from twelve o'clock, in turns (0 to 1). */
const on = (cx, cy, radius, turn) => [r(cx + radius * Math.sin(turn * TAU)), r(cy - radius * Math.cos(turn * TAU))];
const poly = (points, fill) => `<path fill="${fill}" d="M${points.map(p => p.join(',')).join('L')}z"/>`;
const rect = (x, y, w, h, fill, extra = '') => `<rect x="${r(x)}" y="${r(y)}" width="${r(w)}" height="${r(h)}" fill="${fill}"${extra}/>`;
const circle = (cx, cy, radius, fill, extra = '') => `<circle cx="${r(cx)}" cy="${r(cy)}" r="${r(radius)}" fill="${fill}"${extra}/>`;
const line = (d, stroke, width, extra = '') => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}"${extra}/>`;
/** A pie slice from one turn to another. */
const slice = (cx, cy, radius, from, to, fill) => {
  const [x1, y1] = on(cx, cy, radius, from), [x2, y2] = on(cx, cy, radius, to);
  return `<path fill="${fill}" d="M${cx},${cy}L${x1},${y1}A${radius},${radius} 0 ${to - from > 0.5 ? 1 : 0} 1 ${x2},${y2}z"/>`;
};

// Every drawing fills a 240 by 240 square and may run off its edges.
const ART = {
  // The story mountain with its five stages.
  'plot-diagram': () => {
    const base = 188, peak = [128, 46], left = [44, base], right = [196, base];
    const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const stages = [[20, base], mid(left, peak), peak, mid(peak, right), [220, base]];
    return circle(52, 62, 27, yellow)
      + poly([left, peak, [128, base]], peach) + poly([[128, base], peak, right], navy)
      + rect(0, base, 240, 52, rust)
      + line(`M0,${base}H${left[0]}L${peak}L${right}H240`, white, 6, ' stroke-linejoin="round"')
      + stages.map(([x, y]) => circle(x, y, 9.5, yellow, ` stroke="${navy}" stroke-width="5"`)).join('');
  },
  // The tortoise, with the finishing line just ahead.
  fables: () => {
    const cx = 108, cy = 172, radius = 84, wedges = 6;
    const colours = [navy, yellow, white, navy, yellow, white];
    const shell = colours.slice(0, wedges).map((fill, i) => slice(cx, cy, radius, -0.25 + i / wedges / 2, -0.25 + (i + 1) / wedges / 2, fill)).join('');
    const flag = Array.from({ length: 15 }, (_, i) => (((i % 3) + Math.floor(i / 3)) % 2 ? rect(214 + (i % 3) * 13, 56 + Math.floor(i / 3) * 13, 13, 13, navy) : rect(214 + (i % 3) * 13, 56 + Math.floor(i / 3) * 13, 13, 13, white))).join('');
    return rect(0, 200, 240, 40, rust) + rect(208, 48, 6, 152, navy) + flag
      + [58, 132].map(x => `<path fill="${navy}" d="M${x},${cy}h34v14a14,14 0 0 1 -14,14h-20z"/>`).join('')
      + poly([[cx - radius + 2, cy], [cx - radius - 22, cy + 12], [cx - radius + 14, cy + 10]], navy)
      + `<path fill="${navy}" d="M${cx + radius - 14},${cy + 10}V136a20,20 0 0 1 40,0v4a16,16 0 0 1 -16,16h-6v${cy + 10 - 156}z"/>` + circle(cx + radius + 14, 134, 3.6, white)
      + shell + `<path fill="${rust}" d="M${cx - 28},${cy}a28,28 0 0 1 56,0z"/>` + rect(cx - radius, cy, radius * 2, 10, navy);
  },
  // Night sky on one half, a globe on the other: made up, or real.
  'fiction-or-nonfiction': () => {
    const c = 120, R = 92;
    const meridians = [0.36, 0.72].map(k => `<path d="M${c},${c - R}A${r(R * k)},${R} 0 0 1 ${c},${c + R}"/>`).join('');
    const parallels = [-0.62, -0.32, 0, 0.32, 0.62].map(k => `<path d="M${c},${r(c + R * k)}H${r(c + R * Math.sqrt(1 - k * k))}"/>`).join('');
    const star = (x, y, s) => poly([[x, y - s], [x + s * .28, y - s * .28], [x + s, y], [x + s * .28, y + s * .28], [x, y + s], [x - s * .28, y + s * .28], [x - s, y], [x - s * .28, y - s * .28]].map(p => p.map(r)), white);
    return `<path fill="${navy}" d="M${c},${c - R}A${R},${R} 0 0 0 ${c},${c + R}z"/><path fill="${white}" d="M${c},${c - R}A${R},${R} 0 0 1 ${c},${c + R}z"/>`
      + `<path fill="${yellow}" d="M92,84A36,36 0 1 0 104,146A29,29 0 0 1 92,84z"/>` + star(94, 58, 9) + star(103, 108, 7) + star(76, 172, 8)
      + `<g fill="none" stroke="${blue}" stroke-width="4">${meridians}${parallels}<path d="M${c},${c - R}A${R},${R} 0 0 1 ${c},${c + R}z" stroke-width="5"/></g>`;
  },
  // Time flies: an idiom, drawn as it is written.
  'figurative-language': () => {
    const cx = 120, cy = 128, feathers = 5;
    const wing = Array.from({ length: feathers }, (_, i) => {
      const length = 96 - i * 13, angle = -34 + i * 17;
      return `<rect x="26" y="-8.5" width="${length}" height="17" rx="8.5" fill="${i % 2 ? yellow : white}" transform="rotate(${angle})"/>`;
    }).join('');
    const ticks = Array.from({ length: 12 }, (_, i) => { const [x1, y1] = on(cx, cy, 40, i / 12), [x2, y2] = on(cx, cy, i % 3 ? 35 : 31, i / 12); return `M${x1},${y1}L${x2},${y2}`; }).join('');
    return `<g transform="translate(${cx} ${cy})">${wing}<g transform="scale(-1 1)">${wing}</g></g>`
      + circle(cx, cy, 54, navy) + circle(cx, cy, 45, white) + line(ticks, navy, 4) + line(`M${on(cx, cy, 22, 10 / 12)}L${cx},${cy}L${on(cx, cy, 31, 2 / 12)}`, navy, 6, ' stroke-linecap="round" stroke-linejoin="round"') + circle(cx, cy, 5, orange);
  },
  // Many details, one main idea.
  'main-idea': () => {
    const step = 30, dots = [];
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      const px = 15 + x * step, py = 15 + y * step;
      if (Math.hypot(px - 135, py - 105) > 62) dots.push(circle(px, py, 7, sky));
    }
    return dots.join('') + circle(135, 105, 52, yellow);
  },
  // A magnifying glass over the words around a word.
  'context-clues': () => {
    const rows = [[38, 74, 52, 60], [64, 40, 86, 34], [50, 90, 30, 58], [82, 36, 60, 46], [44, 70, 78, 30], [70, 52, 40, 64], [36, 88, 56, 40]];
    const bars = (fill, only) => rows.map((row, i) => { let x = -10; return row.map((w, j) => { const at = x; x += w + 12; return !only || only(i, j) ? rect(at, 24 + i * 30, w, 12, fill) : ''; }).join(''); }).join('');
    const [hx, hy] = [116 + 64 * Math.SQRT1_2, 118 + 64 * Math.SQRT1_2];
    return bars(sky) + line(`M${r(hx)},${r(hy)}L${r(hx + 66)},${r(hy + 66)}`, navy, 22)
      + `<clipPath id="cv-lens"><circle cx="116" cy="118" r="58"/></clipPath>` + circle(116, 118, 64, navy) + circle(116, 118, 54, white)
      + `<g clip-path="url(#cv-lens)">${rect(56, 80, 46, 11, sky)}${rect(112, 80, 70, 11, sky)}${rect(76, 107, 80, 22, yellow)}${rect(82, 113, 68, 10, navy)}${rect(50, 144, 58, 11, sky)}${rect(118, 144, 60, 11, sky)}</g>`;
  },
  // A row of dominoes, each one tipping the next.
  'cause-and-effect': () => {
    const H = 104, T = 17, gap = 36, base = 196, count = 6;
    // Work back from the last, upright domino: each one leans until its top edge touches the next.
    const lean = new Array(count).fill(0);
    for (let i = count - 2; i >= 0; i--) {
      const next = lean[i + 1];
      let best = 0;
      for (let a = 0; a < 1.45; a += 0.002) {
        // Top right corner of this domino, turned about its bottom right corner.
        const x = H * Math.sin(a), y = H * Math.cos(a);
        // The next domino's left face starts one gap along (less its thickness) and leans by `next`.
        const face = gap - T * Math.cos(next) + (y + T * Math.sin(next)) * Math.tan(next);
        if (x >= face) break;
        best = a;
      }
      lean[i] = best;
    }
    return rect(0, base, 240, 44, deep) + lean.map((a, i) => {
      const x = 24 + i * gap;
      const pips = Array.from({ length: 3 }, (_, k) => circle(x - T / 2, base - H + 18 + k * 17, 2.8, i ? navy : navy)).join('');
      return `<g transform="rotate(${r(a * 180 / Math.PI)} ${x} ${base})">${rect(x - T, base - H, T, H, i === 0 ? yellow : i === count - 1 ? white : sky)}${pips}</g>`;
    }).join('');
  },
  // A box to tick for a fact, a speech bubble for an opinion.
  'fact-or-opinion': () => rect(28, 34, 112, 112, white) + line('M52,92L76,116L118,62', blue, 17)
    + `<path fill="${yellow}" d="M108,120h104v72h-58l-26,26v-26h-20z"/>` + [136, 160, 184].map(x => circle(x, 156, 7, navy)).join(''),
  // The shapes teachers use for the parts of speech: triangle for a noun, circle for a verb, and so on.
  'parts-of-speech': () => poly([[20, 126], [74, 32], [128, 126]], yellow) + circle(178, 79, 47, orange)
    + poly([[20, 214], [54, 154], [88, 214]], sky) + `<path fill="${white}" d="M104,214a42,42 0 0 1 84,0h-22a20,20 0 0 0 -40,0z"/>` + rect(200, 154, 20, 60, blue),
  // Un, happi and ness, cut to fit each other.
  'word-builder': () => {
    const y = 76, h = 88, tab = 13;
    const block = (x, w, fill, left, right) => `<path fill="${fill}" d="M${x},${y}h${w}${right ? `v${h / 2 - tab}a${tab},${tab} 0 0 1 0,${tab * 2}v${h / 2 - tab}` : `v${h}`}h${-w}${left ? `v${-(h / 2 - tab)}a${tab},${tab} 0 0 0 0,${-tab * 2}v${-(h / 2 - tab)}` : ''}z"/>`;
    const word = (x, text, fill) => `<text x="${x}" y="${y + 55}" text-anchor="middle" font-family="Literata, Georgia, serif" font-weight="800" font-size="29" fill="${fill}">${text}</text>`;
    return rect(0, 0, 240, 46, blue) + rect(0, 194, 240, 46, orange)
      + block(8, 58, sky, false, true) + block(71, 92, yellow, true, true) + block(168, 80, peach, true, false)
      + word(39, 'un', navy) + word(124, 'happi', navy) + word(208, 'ness', navy);
  },
  // A stopwatch with sixty ticks.
  'reading-speed': () => {
    const cx = 120, cy = 132, R = 84;
    const ticks = every => Array.from({ length: 60 }, (_, i) => i).filter(i => (i % 5 === 0) === every).map(i => `M${on(cx, cy, R - 12, i / 60)}L${on(cx, cy, R - (every ? 26 : 19), i / 60)}`).join('');
    return rect(106, 18, 28, 14, navy) + rect(113, 30, 14, 20, navy)
      + `<rect x="106" y="22" width="28" height="13" fill="${navy}" transform="rotate(42 ${cx} ${cy})"/>`
      + circle(cx, cy, R + 7, navy) + circle(cx, cy, R - 5, white) + slice(cx, cy, 52, 0, 0.7, yellow) + line(ticks(true), navy, 5) + line(ticks(false), navy, 2.2)
      + line(`M${cx},${cy}L${on(cx, cy, 60, 0.7)}`, blue, 6, ' stroke-linecap="round"') + circle(cx, cy, 9, navy);
  },
  // Steps from grade 2 to grade 8.
  'reading-level': () => Array.from({ length: 7 }, (_, i) => {
    const w = 240 / 7, h = 44 + i * 26;
    return rect(i * w, 240 - h, w + .5, h, i === 4 ? yellow : i % 2 ? blue : navy)
      + `<text x="${r(i * w + w / 2)}" y="${r(240 - h + 25)}" text-anchor="middle" font-family="Literata, Georgia, serif" font-weight="800" font-size="19" fill="${i === 4 ? navy : white}">${i + 2}</text>`;
  }).join(''),
};

let used = 0;
/** The drawing on a tool's cover, as an SVG string. It is decoration: the title beside it says the same. */
export function coverArt(slug, className = 'cover-art') {
  // The lens needs an id of its own each time it is drawn, because one page can show the same cover twice.
  const body = ART[slug]().replaceAll('cv-lens', `cv-lens-${++used}`);
  return `<svg class="${className}" viewBox="0 0 240 240" aria-hidden="true" focusable="false">${body}</svg>`;
}
export const COVER_SLUGS = Object.keys(ART);

// Small square marks for the head of a spine, on a 48 by 48 grid.
const EMBLEM = {
  'plot-diagram': () => poly([[2, 42], [25, 6], [25, 42]], peach) + poly([[25, 42], [25, 6], [46, 42]], navy),
  'fiction-or-nonfiction': () => `<path fill="${navy}" d="M24,3a21,21 0 0 0 0,42z"/><path fill="${white}" d="M24,3a21,21 0 0 1 0,42z"/>`,
  'main-idea': () => Array.from({ length: 9 }, (_, i) => (i === 4 ? '' : circle(6 + (i % 3) * 18, 6 + Math.floor(i / 3) * 18, 4, sky))).join('') + circle(24, 24, 10.5, yellow),
  'cause-and-effect': () => [[34, 14], [17, 27], [0, 40]].map(([a, x]) => rect(x - 5, 6, 8, 36, yellow, ` transform="rotate(${a} ${x + 3} 42)"`)).join(''),
  'parts-of-speech': () => poly([[1, 44], [15, 18], [29, 44]], yellow) + circle(35, 16, 12, orange),
  'word-builder': () => rect(0, 14, 13, 20, sky) + rect(15, 14, 18, 20, yellow) + rect(35, 14, 13, 20, peach),
  'reading-level': () => [12, 24, 36].map((h, i) => rect(4 + i * 14, 44 - h, 12, h, i === 1 ? yellow : navy)).join(''),
};
export const emblem = slug => (EMBLEM[slug] ? `<svg class="sp-emblem" viewBox="0 0 48 48" aria-hidden="true" focusable="false">${EMBLEM[slug]()}</svg>` : '');
