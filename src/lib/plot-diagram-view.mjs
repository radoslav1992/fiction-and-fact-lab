// How the Plot Diagram Builder draws a diagram: the story mountain as an SVG string, with the text of each
// stage wrapped inside its box, plus a small mountain and a stacked list for narrow screens. Used by the
// pages on the server (the first screen, the example pages, the worksheet) and by the tool in the browser,
// so a diagram looks the same wherever it is drawn.
//
// SVG text does not wrap by itself, and the server has no font to measure with. So lines are broken here,
// using the measured width of every character of the site's fonts (below).
import { STAGES, EXTRAS } from './plot-diagram.mjs';

export const escapeHtml = text => String(text).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/* ------------------------------------------------------ measuring text */

// Advance widths in thousandths of an em for the characters from space (32) to ~ (126), measured in Chromium:
// Andika regular, bold and italic, and Literata extra bold (the display font).
const WIDTHS = {
  regular: [269,373,501,586,586,745,597,295,388,388,502,586,317,420,313,488,586,586,586,586,586,586,586,586,586,586,313,317,586,586,586,513,831,681,627,662,701,566,562,693,720,476,471,640,527,877,732,713,584,720,637,574,618,703,667,1016,647,645,601,386,488,386,415,622,283,562,564,498,581,535,366,549,574,276,291,505,276,823,579,557,571,552,435,471,408,579,523,757,530,518,508,488,337,488,544],
  bold: [269,381,530,606,606,764,662,305,420,420,508,586,325,437,347,527,606,606,606,606,606,606,606,606,606,606,347,347,586,586,586,532,851,725,676,676,725,592,586,719,740,510,503,698,552,906,754,732,623,754,674,607,618,728,715,1043,667,666,610,415,527,415,430,632,313,613,593,499,618,542,391,579,603,313,327,556,313,859,608,566,603,591,486,505,432,608,539,767,579,537,518,508,337,508,544],
  italic: [259,363,491,576,576,735,587,286,378,378,492,576,308,410,303,479,576,576,576,576,576,576,576,576,576,576,303,308,576,576,576,503,821,681,621,655,694,557,552,687,710,466,486,616,518,872,723,707,581,712,632,564,608,693,657,1006,637,635,591,376,491,376,405,612,273,553,559,483,644,509,369,542,579,271,294,517,281,820,584,553,579,544,444,461,398,574,460,759,493,477,472,479,327,479,535],
  display: [200,346,469,704,615,942,852,271,371,371,451,582,325,329,327,527,638,418,555,567,633,565,612,565,611,607,327,326,582,582,582,571,1002,768,710,717,786,681,654,778,842,422,587,802,656,977,841,787,684,803,756,623,752,772,770,1122,785,764,706,364,532,364,582,470,500,601,673,570,685,593,452,633,706,383,354,709,377,1013,714,647,685,666,583,526,459,702,642,926,624,634,562,365,461,365,582],
};
// Curly quotes, dashes and the ellipsis (the widest of the four fonts, so a line never runs over).
const PUNCTUATION = { '’': 378, '‘': 374, '“': 642, '”': 620, '–': 540, '—': 1000, '…': 948 };
// A little room for the fallback fonts, whose letters are not exactly as wide.
const SAFETY = 1.04;

/** The width of a piece of text in SVG units, at a font size, in one of the fonts above. */
export function textWidth(text, size, font = 'regular') {
  const table = WIDTHS[font];
  let total = 0;
  for (const char of text) {
    const code = char.codePointAt(0);
    if (code >= 32 && code < 127) total += table[code - 32];
    else if (PUNCTUATION[char]) total += PUNCTUATION[char];
    else {
      // An accented letter is as wide as its plain letter; anything else is taken to be wide.
      const base = char.normalize('NFD').codePointAt(0);
      total += base >= 32 && base < 127 ? table[base - 32] : code > 0x2e7f ? 1050 : 700;
    }
  }
  return (total * size) / 1000;
}

/**
 * Text broken into lines no wider than maxWidth: [{ text, gap }]. A line break in the text starts a new
 * paragraph (gap is true on its first line). A word wider than the box is cut. With maxLines, extra lines are
 * dropped and the last one ends in "…".
 */
export function wrapText(text, maxWidth, size, font = 'regular', maxLines = Infinity) {
  const fits = piece => textWidth(piece, size, font) * SAFETY <= maxWidth;
  const lines = [];
  text.split('\n').forEach((paragraph, p) => {
    let line = '', first = true;
    const push = () => { lines.push({ text: line, gap: first && p > 0 }); first = false; line = ''; };
    for (const word of paragraph.split(' ').filter(Boolean)) {
      if (line && fits(`${line} ${word}`)) { line += ` ${word}`; continue; }
      if (line) push();
      let rest = Array.from(word);
      while (rest.length > 1 && !fits(rest.join(''))) {
        let take = rest.length - 1;
        while (take > 1 && !fits(rest.slice(0, take).join(''))) take--;
        line = rest.slice(0, take).join('');
        push();
        rest = rest.slice(take);
      }
      line = rest.join('');
    }
    if (line) push();
  });
  if (lines.length > maxLines) {
    lines.length = maxLines;
    let last = Array.from(lines[maxLines - 1].text);
    while (last.length > 1 && !fits(`${last.join('')}…`)) last.pop();
    lines[maxLines - 1].text = `${last.join('').replace(/[\s.,;:!?]+$/, '')}…`;
  }
  return lines;
}

/* -------------------------------------------------- the story mountain */

// The drawing is 880 units wide and as tall as its text needs. Rising action and falling action sit beside
// the slopes, the climax above the peak, and the beginning and the ending under the flat ground.
const W = 880, PAD = 14;
const SIDE = 240, TOP = 272, NOTES = 340;      // box widths: side boxes, the climax box, the story notes
const FOOT_L = 258, PEAK_X = 466, FOOT_R = 622; // where the mountain leaves the ground, peaks and lands
const BOX_PAD = 12, HEAD = 40, FONT = 15, LINE = 20, PARAGRAPH = 6;
const MARK = 13;                                // radius of the numbered markers on the line
const MAX_HILL = 430;
const TITLE_X = 448, TITLE_FONT = 19, TITLE_LINE = 24, TITLE_WIDTH = 210;
const PLATE_X = 14, PLATE_Y = 9, PLATE_UP = 14;   // the title's label: its padding, and how far above the ground it sits

const n = value => Math.round(value * 10) / 10;
const textAt = (x, y, cls, text, anchor) => `<text x="${n(x)}" y="${n(y)}" class="${cls}"${anchor ? ` text-anchor="${anchor}"` : ''}>${escapeHtml(text)}</text>`;
const boxWidth = stage => (stage.id === 'climax' ? TOP : SIDE);

// What goes inside a stage's box, and how tall that makes it.
function stageBlock(stage, text, opts) {
  const inner = boxWidth(stage) - 2 * BOX_PAD;
  if (opts.blank) {
    // A worksheet: the question, then ruled lines to write on.
    const prompt = wrapText(stage.prompt, inner, 13, 'italic');
    const rules = opts.blank.lines ?? 3, ruleGap = opts.blank.gap ?? 27;
    return { prompt, rules, ruleGap, promptLine: 16, height: HEAD - 4 + prompt.length * 16 + rules * ruleGap + 9 };
  }
  if (text) {
    const lines = wrapText(text, inner, FONT, 'regular');
    const gaps = lines.filter(line => line.gap).length * PARAGRAPH;
    return { lines, height: HEAD + lines.length * LINE + gaps + 10 };
  }
  const prompt = opts.prompts ? wrapText(stage.prompt, inner, 14, 'italic') : [];
  return { prompt, promptLine: 19, height: HEAD + Math.max(3 * LINE, prompt.length * 19) + 10 };
}

/**
 * Where everything on the mountain goes for a diagram: { width, height, peak, base, boxes, markers, title, plate, notes }.
 * opts.prompts shows each stage's question in an empty box; opts.blank ({ lines, gap }) draws a worksheet
 * with ruled lines and no text.
 */
export function layoutDiagram(diagram, opts = {}) {
  const blocks = Object.fromEntries(STAGES.map(stage => [stage.id, stageBlock(stage, diagram.stages[stage.id], opts)]));

  // The title sits inside the mountain, so the mountain must be tall enough to hold it.
  const title = { lines: [], author: '', placeholder: '' };
  if (!opts.blank) {
    if (diagram.title) title.lines = wrapText(diagram.title, TITLE_WIDTH, TITLE_FONT, 'display', 3);
    else if (opts.prompts) title.placeholder = 'Story title';
    if (diagram.author) title.author = wrapText(`by ${diagram.author}`, TITLE_WIDTH, 13.5, 'regular', 1)[0].text;
  }
  const titleHeight = title.lines.length * TITLE_LINE + (title.author ? 20 : 0) + (title.placeholder ? 22 : 0);
  const titleWidth = Math.max(0, ...title.lines.map(line => textWidth(line.text, TITLE_FONT, 'display')), title.author ? textWidth(title.author, 13.5) : 0, title.placeholder ? 80 : 0);
  // How far up the mountain (0 at the ground, 1 at the peak) a line this wide still fits between the slopes.
  const plate = titleHeight ? { w: titleWidth + 2 * PLATE_X, h: titleHeight + 2 * PLATE_Y } : null;
  const room = plate ? Math.max(0.08, Math.min((TITLE_X - FOOT_L - plate.w / 2 - 4) / (PEAK_X - FOOT_L), (FOOT_R - TITLE_X - plate.w / 2 - 4) / (FOOT_R - PEAK_X))) : 1;
  const hill = Math.max(opts.blank ? opts.blank.hill ?? 120 : 190, plate ? (plate.h + PLATE_UP) / room : 0);

  let peak = PAD + blocks.climax.height + MARK + 11;
  const base = Math.max(peak + hill, PAD + Math.max(blocks.rising.height, blocks.falling.height) + MARK + 19);
  if (base - peak > MAX_HILL) peak = base - MAX_HILL;
  const middle = (peak + base) / 2;
  const beside = block => Math.min(Math.max(middle - block.height / 2, PAD), base - MARK - 19 - block.height);
  const ground = base + MARK + 9;

  const boxes = {
    exposition: { x: PAD, y: ground },
    rising: { x: PAD, y: beside(blocks.rising) },
    climax: { x: PEAK_X - TOP / 2, y: peak - MARK - 11 - blocks.climax.height },
    falling: { x: W - PAD - SIDE, y: beside(blocks.falling) },
    resolution: { x: W - PAD - SIDE, y: ground },
  };
  for (const stage of STAGES) Object.assign(boxes[stage.id], { w: boxWidth(stage), h: blocks[stage.id].height, ...blocks[stage.id] });

  const markers = {
    exposition: { x: (PAD + FOOT_L) / 2, y: base },
    rising: { x: (FOOT_L + PEAK_X) / 2, y: middle },
    climax: { x: PEAK_X, y: peak },
    falling: { x: (PEAK_X + FOOT_R) / 2, y: middle },
    resolution: { x: (FOOT_R + W - PAD) / 2, y: base },
  };

  // Story notes (characters, setting, problem) go under the mountain, between the beginning and the ending.
  let notes = null;
  const rows = opts.blank ? [] : EXTRAS.filter(extra => diagram[extra.id]).map(extra => ({ name: extra.name, lines: wrapText(diagram[extra.id], NOTES - 2 * BOX_PAD, 14, 'regular') }));
  if (rows.length) notes = { x: (FOOT_L + FOOT_R) / 2 - NOTES / 2, y: ground, w: NOTES, h: 10 + rows.reduce((sum, row) => sum + 18 + row.lines.length * 19 + 6, 0) + 4, rows };

  const height = Math.max(boxes.exposition.y + boxes.exposition.h, boxes.resolution.y + boxes.resolution.h, notes ? notes.y + notes.h : 0) + PAD;
  return { width: W, height: Math.ceil(height), peak, base, boxes, markers, title, plate, notes };
}

// The mountain itself, cut from paper: a sunny side, a shaded side, and snow on the peak. The ridge between the
// two sides zigzags down from the peak; each point is [how far down (0 to 1), how far right of the peak line].
const RIDGE = [[0.2, 0.045], [0.38, 0], [0.57, 0.07], [0.76, 0], [1, 0.09]];
export function hillSvg(left, peakX, peakY, right, base) {
  const height = base - peakY, wide = right - left;
  const down = (t, dx) => [peakX + dx * wide, peakY + t * height];
  const onLeft = t => [peakX - t * (peakX - left), peakY + t * height];
  const onRight = t => [peakX + t * (right - peakX), peakY + t * height];
  const path = points => `M${points.map(([x, y]) => `${n(x)},${n(y)}`).join('L')}z`;
  const ridge = RIDGE.map(([t, dx]) => down(t, dx));
  const snow = [[peakX, peakY], ridge[0], ridge[1], down(0.29, -0.045), down(0.37, -0.1), onLeft(0.3)];
  const snowShade = [[peakX, peakY], onRight(0.33), down(0.28, 0.115), down(0.4, 0.075), down(0.3, 0.045), ridge[1], ridge[0]];
  return `<path class="pd-hill" d="${path([[left, base], [peakX, peakY], [right, base]])}"/>`
    + `<path class="pd-shade" d="${path([[peakX, peakY], [right, base], ...[...ridge].reverse()])}"/>`
    + `<path class="pd-snow" d="${path(snow)}"/><path class="pd-snow-shade" d="${path(snowShade)}"/>`;
}

function boxSvg(stage, box, filled) {
  const { x, y, w, h } = box;
  const out = [`<g class="pd-stage${filled ? '' : ' is-empty'}" data-stage="${stage.id}">`];
  out.push(`<rect class="pd-box" x="${n(x)}" y="${n(y)}" width="${w}" height="${n(h)}"/>`);
  out.push(`<circle class="pd-badge" cx="${n(x + BOX_PAD + 10)}" cy="${n(y + 23)}" r="10"/>`);
  out.push(textAt(x + BOX_PAD + 10, y + 27.6, 'pd-badge-n', stage.number, 'middle'));
  const nameX = x + BOX_PAD + 27;
  out.push(textAt(nameX, y + 28, 'pd-name', stage.name));
  if (stage.also) out.push(textAt(nameX + textWidth(stage.name, 15, 'bold') + 7, y + 28, 'pd-also', stage.also));
  let at = y + HEAD;
  if (box.lines) {
    for (const line of box.lines) {
      if (line.gap) at += PARAGRAPH;
      at += LINE;
      out.push(textAt(x + BOX_PAD, at - 5, 'pd-text', line.text));
    }
  } else {
    if (box.rules) at -= 4;
    for (const line of box.prompt) {
      at += box.promptLine;
      out.push(textAt(x + BOX_PAD, at - 5, box.rules ? 'pd-prompt pd-prompt-small' : 'pd-prompt', line.text));
    }
    for (let i = 0; i < (box.rules ?? 0); i++) {
      at += box.ruleGap;
      out.push(`<path class="pd-rule" d="M${n(x + BOX_PAD)},${n(at)}h${w - 2 * BOX_PAD}"/>`);
    }
  }
  out.push('</g>');
  return out.join('');
}

/**
 * The whole diagram as an SVG string. `diagram` is { title, author, stages, characters, setting, problem }.
 * Options: prompts (show the question in an empty box), blank (a worksheet to write on), label (the
 * accessible name), className.
 */
export function diagramSvg(diagram, opts = {}) {
  const L = layoutDiagram(diagram, opts);
  const { peak, base, boxes, markers } = L;
  const filled = id => Boolean(diagram.stages[id]) && !opts.blank;
  const label = opts.label ?? (diagram.title ? `Story mountain for ${diagram.title}` : opts.blank ? 'A blank story mountain with five boxes to fill in' : 'Story mountain');
  const out = [`<svg class="pd-svg ${opts.className ?? 'pd-wide'}" viewBox="0 0 ${L.width} ${L.height}" role="img" aria-label="${escapeHtml(label)}">`];

  // The mountain, the line of the story over it, and an arrow where the story ends.
  const end = W - PAD - 9;
  out.push(hillSvg(FOOT_L, PEAK_X, peak, FOOT_R, base));
  out.push(`<path class="pd-line" d="M${PAD},${n(base)}H${FOOT_L}L${PEAK_X},${n(peak)}L${FOOT_R},${n(base)}H${end}"/>`);
  out.push(`<path class="pd-arrow" d="M${end - 4},${n(base - 9)}L${end + 9},${n(base)}L${end - 4},${n(base + 9)}z"/>`);

  // Dashed leaders tie the side boxes to their place on the slope.
  const leader = (box, marker, side) => {
    const y = Math.min(Math.max(marker.y, box.y + 14), box.y + box.h - 14);
    const from = side === 'left' ? box.x + box.w : box.x;
    return `<path class="pd-leader" d="M${n(from)},${n(y)}L${n(marker.x + (side === 'left' ? -MARK : MARK))},${n(marker.y)}"/>`;
  };
  out.push(leader(boxes.rising, markers.rising, 'left'), leader(boxes.falling, markers.falling, 'right'));
  out.push(`<path class="pd-leader" d="M${PEAK_X},${n(boxes.climax.y + boxes.climax.h)}V${n(peak - MARK)}"/>`);

  // The title, on a label pasted on the mountain.
  const { title, plate } = L;
  if (plate) {
    const top = base - PLATE_UP - plate.h;
    out.push(`<rect class="pd-plate" x="${n(TITLE_X - plate.w / 2)}" y="${n(top)}" width="${n(plate.w)}" height="${n(plate.h)}"/>`);
    let at = top + PLATE_Y - 6;
    for (const line of title.lines) { at += TITLE_LINE; out.push(textAt(TITLE_X, at, 'pd-title', line.text, 'middle')); }
    if (title.author) out.push(textAt(TITLE_X, at + 20, 'pd-author', title.author, 'middle'));
    if (title.placeholder) out.push(textAt(TITLE_X, top + PLATE_Y + 16, 'pd-prompt', title.placeholder, 'middle'));
  }

  for (const stage of STAGES) out.push(boxSvg(stage, boxes[stage.id], filled(stage.id) || Boolean(opts.blank)));
  for (const stage of STAGES) {
    const marker = markers[stage.id];
    out.push(`<g class="pd-marker${filled(stage.id) || opts.blank ? '' : ' is-empty'}"><circle cx="${n(marker.x)}" cy="${n(marker.y)}" r="${MARK}"/>${textAt(marker.x, marker.y + 5.2, 'pd-marker-n', stage.number, 'middle')}</g>`);
  }

  if (L.notes) {
    const { x, y, w, h, rows } = L.notes;
    out.push(`<g class="pd-notes"><rect class="pd-notes-box" x="${n(x)}" y="${n(y)}" width="${w}" height="${n(h)}"/>`);
    let line = y + 10;
    for (const row of rows) {
      line += 18;
      out.push(textAt(x + BOX_PAD, line - 4, 'pd-notes-name', row.name));
      for (const piece of row.lines) { line += 19; out.push(textAt(x + BOX_PAD, line - 5, 'pd-notes-text', piece.text)); }
      line += 6;
    }
    out.push('</g>');
  }
  out.push('</svg>');
  return out.join('');
}

/* ----------------------------------------------- small screens, icons */

// The small mountain shown above the stacked list on a narrow screen: the line, five numbers and their names.
const MINI = { exposition: [48, 112], rising: [128, 71], climax: [169, 30], falling: [201, 71], resolution: [277, 112] };
const MINI_LABEL = { exposition: [48, 139, 'middle'], rising: [111, 62, 'end'], climax: [169, 13, 'middle'], falling: [218, 62, 'start'], resolution: [277, 139, 'middle'] };

/** A small mountain with the five numbered stages. `filled` says which stage ids have text (all, if left out). */
export function miniMountainSvg(filled) {
  const out = ['<svg class="pd-svg pd-mini" viewBox="0 0 328 148" aria-hidden="true">'];
  out.push(hillSvg(87, 169, 30, 233, 112) + '<path class="pd-line" d="M8,112H87L169,30L233,112H312"/><path class="pd-arrow" d="M309,105L320,112L309,119z"/>');
  for (const stage of STAGES) {
    const [x, y] = MINI[stage.id], [lx, ly, anchor] = MINI_LABEL[stage.id];
    const empty = filled && !filled.includes(stage.id);
    out.push(`<g class="pd-marker${empty ? ' is-empty' : ''}"><circle cx="${x}" cy="${y}" r="11"/>${textAt(x, y + 4.6, 'pd-marker-n', stage.number, 'middle')}</g>`);
    out.push(textAt(lx, ly, 'pd-mini-name', stage.name, anchor));
  }
  out.push('</svg>');
  return out.join('');
}

const ICON_PARTS = {
  exposition: 'M3,25H17',
  rising: 'M17,25L29,8',
  climax: 'M26,12L31,5L36,12',
  falling: 'M33,8L45,25',
  resolution: 'M45,25H59',
};
/** A tiny mountain with one stage picked out, to show where that stage is. */
export const stageIconSvg = stageId =>
  `<svg class="pd-icon" viewBox="0 0 62 30" width="62" height="30" aria-hidden="true"><path class="pd-icon-line" d="M3,25H17L31,5L45,25H59"/><path class="pd-icon-part" d="${ICON_PARTS[stageId]}"/></svg>`;

const mark = body => `<svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
export const ICON = {
  right: mark('<circle cx="10" cy="10" r="7.5"/><path d="M6.5 10.3l2.4 2.4 4.6-5"/>'),
  wrong: mark('<circle cx="10" cy="10" r="7.5"/><path d="M7 7l6 6M13 7l-6 6"/>'),
};

const withBreaks = text => escapeHtml(text).replace(/\n/g, '<br>');

/** The diagram as a stacked list: shown under the small mountain on a narrow screen, and read by screen readers. */
export function stackHtml(diagram, opts = {}) {
  const head = diagram.title ? `<p class="pd-stack-title"><strong>${escapeHtml(diagram.title)}</strong>${diagram.author ? ` by ${escapeHtml(diagram.author)}` : ''}</p>` : '';
  const items = STAGES.map(stage => {
    const text = diagram.stages[stage.id];
    const body = text ? withBreaks(text) : opts.prompts ? `<em>${escapeHtml(stage.prompt)}</em>` : '';
    return `<li class="pd-stack-item${text ? '' : ' is-empty'}" data-stage="${stage.id}"><span class="pd-num" aria-hidden="true">${stage.number}</span><div><p class="pd-stack-name"><strong>${stage.name}</strong>${stage.also ? ` <span>(${stage.also})</span>` : ''}</p><p class="pd-stack-text">${body}</p></div></li>`;
  }).join('');
  const notes = EXTRAS.filter(extra => diagram[extra.id]).map(extra => `<div><dt>${extra.name}</dt><dd>${withBreaks(diagram[extra.id])}</dd></div>`).join('');
  return `<div class="pd-stack">${head}<ol class="pd-stack-list">${items}</ol>${notes ? `<dl class="pd-stack-notes">${notes}</dl>` : ''}</div>`;
}

/** Everything inside a diagram's <figure>: the wide mountain, and the small mountain with the stacked list. */
export function diagramHtml(diagram, opts = {}) {
  const filled = STAGES.filter(stage => diagram.stages[stage.id]).map(stage => stage.id);
  return diagramSvg(diagram, opts) + miniMountainSvg(opts.prompts ? filled : undefined) + stackHtml(diagram, opts);
}
