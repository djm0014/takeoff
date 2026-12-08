/**
 * A drawing sheet as one 8½×11 page, all in SVG (Dec 2, 2026): the drawing at
 * its scale, the sheet's name, a scale bar, general notes and the title block
 * (filler for now). One SVG so it can be turned into a PDF on the phone (iPhone
 * won't open the print screen from a home-screen app; the share sheet's Print
 * works). Page units are CSS pixels, 96 to the inch; landscape sheets are laid
 * out 11 wide and turned onto the portrait page.
 */
import type { JobDoc } from '../data/model';
import { bubblesSvg, groupNotes, onSpot, withBubbles, type DrawNote } from './notes';
import { fitSheet, viewBoxOf, type Fit, type Sheet } from './sheets';

export const DPI = 96;
export const PAGE_W = 8.5 * DPI;
export const PAGE_H = 11 * DPI;

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const r = (v: number) => Math.round(v * 100) / 100;
const FONT = "Barlow, 'Helvetica Neue', Helvetica, Arial, sans-serif";

export const fitOf = (s: Sheet): Fit => {
  const [, , w, h] = viewBoxOf(s.svg);
  // The notes page is upright, its key plan sized to fit, not to scale.
  if (s.kind === 'notes') return { orientation: 'portrait', perFoot: 0, label: 'Key plan, not to scale', w: 0, h: 0 };
  return fitSheet(w, h);
};

/** A note as a line of text: its number, words, and (on the notes page) where it is. */
const noteLine = (x: DrawNote, where?: string) => `${x.n}. ${x.text || '(no words yet)'}${where ? ` · ${where}` : ''}`;

/** Words wrapped to a width, roughly (no measuring on paper): about 0.5em a character. */
function wrap(text: string, widthPx: number, sizePx: number): string[] {
  const per = Math.max(8, Math.floor(widthPx / (sizePx * 0.5)));
  const out: string[] = [];
  let line = '';
  for (const w of text.split(/\s+/)) {
    if ((line + ' ' + w).trim().length > per) {
      if (line) out.push(line);
      line = w;
    } else line = (line + ' ' + w).trim();
  }
  if (line) out.push(line);
  return out;
}

/** Plain foot and inch marks on paper: the drawing font has no ′ or ″, and the stand-in font left a gap
 * ("½″ = 1′  -0″", focus.md step 6). The plan's dimensions already use them. */
const marks = (t: string) => t.replace(/′/g, "'").replace(/″/g, '"');
const text = (x: number, y: number, t: string, size: number, opts: { weight?: number; anchor?: string; fill?: string; italic?: boolean } = {}) =>
  `<text x="${r(x)}" y="${r(y)}" font-family="${esc(FONT)}" font-size="${r(size)}" font-weight="${opts.weight ?? 400}"${opts.anchor ? ` text-anchor="${opts.anchor}"` : ''}${opts.italic ? ' font-style="italic"' : ''} fill="${opts.fill ?? '#111'}" style="fill:${opts.fill ?? '#111'}">${esc(marks(t))}</text>`;

/** The page's SVG text. `cls` on the root carries the light paper colors. */
export function pageSvg(doc: JobDoc, s: Sheet, i: number, n: number, roomLine = '', date = new Date(), notes: DrawNote[] = [], whereOf: (x: DrawNote) => string = () => ''): string {
  const f = fitOf(s);
  const open = groupNotes(notes).open;
  const mine = s.kind === 'notes' ? open : open.filter((x) => onSpot(x.anchor, s.frame.spot));
  const land = f.orientation === 'landscape';
  // The sheet laid out upright: 11 × 8.5 for landscape, 8.5 × 11 for portrait.
  const W = land ? PAGE_H : PAGE_W;
  const H = land ? PAGE_W : PAGE_H;
  const m = 0.4 * DPI;
  const tbW = 2.4 * DPI; // title block column (landscape)
  const tbH = 1.55 * DPI; // title block band (portrait)
  const fx = m;
  const fy = m;
  const fw = W - 2 * m;
  const fh = H - 2 * m;
  const L = 1.5;
  let g = `<rect x="${fx}" y="${fy}" width="${r(fw)}" height="${r(fh)}" fill="#fff" stroke="#111" stroke-width="${L}" style="fill:#fff;stroke:#111;stroke-width:${L}px"/>`;
  // Drawing area and title block.
  const dx = fx;
  const dy = fy;
  const dw = land ? fw - tbW : fw;
  const dh = land ? fh : fh - tbH;
  g += land
    ? `<path d="M${r(fx + dw)} ${fy}V${r(fy + fh)}" stroke="#111" stroke-width="${L}" style="stroke:#111;stroke-width:${L}px;fill:none"/>`
    : `<path d="M${fx} ${r(fy + dh)}H${r(fx + fw)}" stroke="#111" stroke-width="${L}" style="stroke:#111;stroke-width:${L}px;fill:none"/>`;

  // Sheet name.
  g += text(dx + 16, dy + 26, `${s.code}  ${s.title.toUpperCase()}`, 17, { weight: 600 });

  // The drawing at its scale, centered in what's left.
  const artTop = dy + 40;
  const artBot = dy + dh - 44;
  const [vx, vy, vw, vh] = viewBoxOf(s.svg);
  const isNotes = s.kind === 'notes';
  // The notes page: the key plan in the top 45%, the list under it.
  const keyH = (artBot - artTop) * 0.45;
  const keyK = Math.min((dw - 32) / vw, keyH / vh);
  const pw = isNotes ? vw * keyK : f.w * DPI;
  const ph = isNotes ? vh * keyK : f.h * DPI;
  const ax = dx + (dw - pw) / 2;
  const ay = isNotes ? artTop : artTop + Math.max(0, (artBot - artTop - ph) / 2);
  const drawn = withBubbles(s.svg, bubblesSvg(isNotes ? open.filter((x) => x.anchor.on === 'plan') : mine, s.frame, Math.max(vw, vh), { print: true }));
  const inner = drawn.replace(/^<svg\b[^>]*>/, '').replace(/<\/svg>\s*$/, '');
  const svgCls = /^<svg\b[^>]*class="([^"]*)"/.exec(s.svg)?.[1] ?? '';
  g += `<g class="${esc(s.wrap)}"><svg class="${esc(svgCls)}" x="${r(ax)}" y="${r(ay)}" width="${r(pw)}" height="${r(ph)}" style="width:${r(pw)}px;height:${r(ph)}px;overflow:visible" viewBox="${vx} ${vy} ${vw} ${vh}">${inner}</svg></g>`;

  // Notes page: every open note, with the sheet it's on.
  if (isNotes) {
    let yy = artTop + keyH + 34;
    g += text(dx + 16, yy - 10, 'OPEN NOTES', 12, { weight: 600 });
    for (const x of open) {
      for (const line of wrap(noteLine(x, whereOf(x)), dw - 40, 12)) {
        if (yy > artBot) break;
        g += text(dx + 20, yy + 8, line, 12);
        yy += 17;
      }
      yy += 3;
    }
    g += text(dx + 16, dy + dh - 24, 'Key plan, not to scale. Notes on a wall are on that wall’s elevation.', 10.5, { fill: '#333' });
  }
  // Scale bar: 0, 1', 2', 4'.
  const ft = f.perFoot * DPI;
  const by = dy + dh - 30;
  const bx = dx + 16;
  if (!isNotes) g += `<rect x="${bx}" y="${by}" width="${r(ft)}" height="5" style="fill:#111;stroke:none"/><rect x="${r(bx + ft)}" y="${by}" width="${r(ft)}" height="5" style="fill:#fff;stroke:#111;stroke-width:0.8px"/><rect x="${r(bx + 2 * ft)}" y="${by}" width="${r(2 * ft)}" height="5" style="fill:#111;stroke:none"/>`;
  if (!isNotes) [['0', 0], ["1'", 1], ["2'", 2], ["4'", 4]].forEach(([t, k]) => (g += text(bx + ft * (k as number), by + 17, t as string, 9, { anchor: 'middle' })));
  if (!isNotes) g += text(bx + 4 * ft + 14, by + 6, `${f.label} on 8½×11 · print at Actual size (100%)`, 10.5, { fill: '#333' });

  // Title block: general notes, then the job.
  const gen = 'Positions along a wall are from its left corner, as faced from inside the room. Heights are above the finished floor (AFF). Written dimensions govern: don’t scale a reprint.';
  const id = [
    [doc.job.name.toUpperCase(), 15, 600, '#111', false],
    [[doc.job.address, doc.job.client].filter(Boolean).join(' · ') || 'Address · Client', 10.5, 400, '#111', false],
    [roomLine, 10.5, 400, '#111', false],
    [doc.job.contractor || 'Company name · phone · license', 10.5, 400, '#888', !doc.job.contractor],
    [date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }), 10.5, 400, '#111', false],
  ].filter((x) => x[0]) as [string, number, number, string, boolean][];
  const block = (x: number, y: number, w: number, hh: number) => {
    let t = text(x + 12, y + 20, 'GENERAL', 10.5, { weight: 600 });
    let yy = y + 36;
    for (const line of wrap(gen, w - 24, 10.5)) {
      t += text(x + 12, yy, line, 10.5);
      yy += 14;
    }
    return { t, end: yy, hh };
  };
  /** This sheet's open notes, as many lines as fit between y and yEnd. */
  const notesBlock = (x: number, y: number, w: number, yEnd: number) => {
    if (!mine.length || isNotes) return '';
    let t = text(x + 12, y + 20, 'NOTES', 10.5, { weight: 600 });
    let yy = y + 36;
    const lines = mine.flatMap((nt) => wrap(noteLine(nt), w - 24, 10.5));
    const room = Math.max(1, Math.floor((yEnd - yy) / 14));
    const shown = lines.length > room ? lines.slice(0, room - 1) : lines;
    for (const line of shown) {
      t += text(x + 12, yy, line, 10.5);
      yy += 14;
    }
    if (shown.length < lines.length) t += text(x + 12, yy, 'More on the notes page (N-1).', 10.5, { italic: true, fill: '#555' });
    return t;
  };
  if (land) {
    const x = fx + dw;
    const idTop = fy + fh - 150;
    // Notes at the top of the column, the general notes just above the job.
    const genLines = wrap(gen, tbW - 24, 10.5).length;
    const genTop = idTop - 44 - genLines * 14;
    g += notesBlock(x, fy, tbW, genTop - 6);
    const gb = block(x, mine.length && !isNotes ? genTop : fy, tbW, 0);
    g += gb.t;
    g += `<path d="M${r(x)} ${r(idTop)}H${r(fx + fw)}" style="stroke:#111;stroke-width:${L}px;fill:none"/>`;
    let yy = idTop + 24;
    for (const [t, size, w, fill, it] of id) {
      for (const line of wrap(t, tbW - 24, size)) {
        g += text(x + 12, yy, line, size, { weight: w, fill, italic: it });
        yy += size + 5;
      }
    }
    g += text(x + 12, fy + fh - 12, `${s.code} · sheet ${i + 1} of ${n}`, 11, { weight: 600 });
  } else {
    const y = fy + dh;
    const idW = 2.6 * DPI;
    const leftW = fw - idW;
    if (mine.length && !isNotes) {
      // Notes on the left of the band, the general notes beside them.
      const nW = leftW * 0.58;
      g += notesBlock(fx, y, nW, fy + fh - 8);
      g += `<path d="M${r(fx + nW)} ${r(y)}V${r(fy + fh)}" style="stroke:#111;stroke-width:${L}px;fill:none"/>`;
      g += block(fx + nW, y, leftW - nW, tbH).t;
    } else g += block(fx, y, leftW, tbH).t;
    const x = fx + fw - idW;
    g += `<path d="M${r(x)} ${r(y)}V${r(fy + fh)}" style="stroke:#111;stroke-width:${L}px;fill:none"/>`;
    let yy = y + 22;
    for (const [t, size, w, fill, it] of id) {
      for (const line of wrap(t, idW - 24, size)) {
        g += text(x + 12, yy, line, size, { weight: w, fill, italic: it });
        yy += size + 4;
      }
    }
    g += text(x + 12, fy + fh - 10, `${s.code} · sheet ${i + 1} of ${n}`, 11, { weight: 600 });
  }

  const body = land ? `<g transform="translate(${PAGE_W} 0) rotate(90)">${g}</g>` : g;
  return `<svg class="ppage" xmlns="http://www.w3.org/2000/svg" width="${PAGE_W}" height="${PAGE_H}" viewBox="0 0 ${PAGE_W} ${PAGE_H}"><rect width="${PAGE_W}" height="${PAGE_H}" style="fill:#fff;stroke:none"/>${body}</svg>`;
}

/** The page drawn the way it reads (landscape sheets not turned), for looking at on the phone. */
export function previewSvg(doc: JobDoc, s: Sheet, i: number, n: number, roomLine = '', notes: DrawNote[] = [], whereOf?: (x: DrawNote) => string): { svg: string; landscape: boolean } {
  const svg = pageSvg(doc, s, i, n, roomLine, new Date(), notes, whereOf);
  if (fitOf(s).orientation !== 'landscape') return { svg, landscape: false };
  // Undo the turn and swap the page around.
  return {
    svg: svg
      .replace(`<g transform="translate(${PAGE_W} 0) rotate(90)">`, '<g>')
      .replace(`width="${PAGE_W}" height="${PAGE_H}" viewBox="0 0 ${PAGE_W} ${PAGE_H}"><rect width="${PAGE_W}" height="${PAGE_H}"`, `width="${PAGE_H}" height="${PAGE_W}" viewBox="0 0 ${PAGE_H} ${PAGE_W}"><rect width="${PAGE_H}" height="${PAGE_W}"`),
    landscape: true,
  };
}
