/**
 * A drawing sheet as one page (8½×11 to start; 11×17, 18×24, 24×36 from Settings › Paper and scale, Dec 11), all in SVG (Dec 2, 2026): the drawing at
 * its scale, the sheet's name, a scale bar, general notes and the title block
 * (set up in Settings › Title block, Dec 11: None, Simple, Strip or Band). One SVG so it can be turned into a PDF on the phone (iPhone
 * won't open the print screen from a home-screen app; the share sheet's Print
 * works). Page units are CSS pixels, 96 to the inch; landscape sheets are laid
 * out 11 wide and turned onto the portrait page.
 */
import type { JobDoc } from '../data/model';
import { bubblesSvg, groupNotes, onSpot, withBubbles, type DrawNote } from './notes';
import { fitSheet, viewBoxOf, type Fit, type Sheet } from './sheets';
import { loadPaper, paperOf, type PaperSettings } from '../settings/paper';
import { loadWeights, weightVars, type LineWeights } from '../settings/lineWeights';
import { LINE_INFO, lineOn, loadTitleBlock, tbTexts, type TbStyle, type TbText, type TitleBlock } from '../settings/titleBlock';

export const DPI = 96;
export const PAGE_W = 8.5 * DPI;
export const PAGE_H = 11 * DPI;

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const r = (v: number) => Math.round(v * 100) / 100;
const FONT = "Barlow, 'Helvetica Neue', Helvetica, Arial, sans-serif";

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

export interface PageOpts {
  /** The title block; the one kept on this phone when left out. */
  tb?: TitleBlock;
  /** Gray stand-ins for lines not typed yet (the setup screen's preview). */
  standIns?: boolean;
  /** Paper size and scale; the ones kept on this phone when left out. */
  paper?: PaperSettings;
  /** Line weights on paper; the ones kept on this phone when left out. */
  weights?: LineWeights;
}

/** The paper's size in page units (portrait). */
const sheetOf = (paper: PaperSettings) => {
  const p = paperOf(paper.paper);
  return { pw: p.w * DPI, ph: p.h * DPI, label: p.label };
};

/** Where things go on the sheet, laid out upright, for a title block style. */
function layOut(style: TbStyle, land: boolean, hasNotes: boolean, paper: PaperSettings) {
  const { pw, ph } = sheetOf(paper);
  const W = land ? ph : pw;
  const H = land ? pw : ph;
  const m = 0.4 * DPI;
  const fw = W - 2 * m;
  const fh = H - 2 * m;
  const colW = style === 'strip' ? (land ? 2.4 : 2.0) * DPI : 0;
  const bandH = style === 'band' ? 1.55 * DPI : 0;
  const footH = style === 'simple' ? 0.5 * DPI : 0;
  // None and Simple have no box for this sheet's notes: they go under the drawing.
  const notesH = (style === 'none' || style === 'simple') && hasNotes ? 1.0 * DPI : 0;
  return { W, H, fx: m, fy: m, fw, fh, colW, bandH, footH, notesH, dw: fw - colW, dh: fh - bandH - footH };
}

/** The sheet's fit (scale, page turn) for the room the title block leaves. */
export const fitOf = (s: Sheet, tb: TitleBlock = loadTitleBlock(), hasNotes = false, paper: PaperSettings = loadPaper()): Fit => {
  const [, , w, h] = viewBoxOf(s.svg);
  // The notes page is upright, its key plan sized to fit, not to scale.
  if (s.kind === 'notes') return { orientation: 'portrait', perFoot: 0, label: 'Key plan, not to scale', w: 0, h: 0 };
  const area = (land: boolean) => {
    const l = layOut(tb.style, land, hasNotes, paper);
    return { w: l.dw / DPI - 0.2, h: (l.dh - l.notesH) / DPI - 0.85 };
  };
  return fitSheet(w, h, { landscape: area(true), portrait: area(false) }, paper.mode);
};

/** How a title block line prints: the job name biggest, the company next. */
const styleOf = (t: TbText): { size: number; weight: number; fill: string; italic: boolean; upper: boolean } => {
  const big = t.key === 'job' ? 14 : t.key === 'company' ? 12.5 : 10.5;
  const bold = t.key === 'job' || t.key === 'company' || t.key === 'status';
  return { size: big, weight: bold ? 600 : 400, fill: t.stand ? '#999' : '#111', italic: !!t.stand, upper: t.key === 'job' || t.key === 'company' };
};

const logoSvg = (tb: TitleBlock, standIns: boolean, x: number, y: number, w: number, hh: number) => {
  if (tb.logo) return `<image href="${esc(tb.logo)}" x="${r(x)}" y="${r(y)}" width="${r(w)}" height="${r(hh)}" preserveAspectRatio="xMinYMid meet"/>`;
  if (!standIns) return '';
  const bw = Math.min(w, hh * 2);
  return `<rect x="${r(x)}" y="${r(y)}" width="${r(bw)}" height="${r(hh)}" style="fill:none;stroke:#bbb;stroke-width:1px;stroke-dasharray:4 3"/>${text(x + bw / 2, y + hh / 2 + 4, 'Logo', 10.5, { anchor: 'middle', fill: '#999', italic: true })}`;
};

/** The page's SVG text. `cls` on the root carries the light paper colors. */
export function pageSvg(doc: JobDoc, s: Sheet, i: number, n: number, roomLine = '', date = new Date(), notes: DrawNote[] = [], whereOf: (x: DrawNote) => string = () => '', opts: PageOpts = {}): string {
  const tb = opts.tb ?? loadTitleBlock();
  const paper = opts.paper ?? loadPaper();
  const { pw: PW, ph: PH, label: paperLabel } = sheetOf(paper);
  const standIns = !!opts.standIns;
  const open = groupNotes(notes).open;
  const isNotes = s.kind === 'notes';
  const mine = isNotes ? open : open.filter((x) => onSpot(x.anchor, s.frame.spot));
  const f = fitOf(s, tb, !isNotes && mine.length > 0, paper);
  const toFit = paper.mode === 'fit';
  const land = f.orientation === 'landscape';
  const lay = layOut(tb.style, land, !isNotes && mine.length > 0, paper);
  const { fx, fy, fw, fh, dw, dh } = lay;
  const L = 1.5;
  const line = (d: string) => `<path d="${d}" stroke="#111" stroke-width="${L}" style="stroke:#111;stroke-width:${L}px;fill:none"/>`;
  let g = `<rect x="${fx}" y="${fy}" width="${r(fw)}" height="${r(fh)}" fill="#fff" stroke="#111" stroke-width="${L}" style="fill:#fff;stroke:#111;stroke-width:${L}px"/>`;
  const dx = fx;
  const dy = fy;
  if (lay.colW) g += line(`M${r(fx + dw)} ${fy}V${r(fy + fh)}`);
  if (lay.bandH || lay.footH) g += line(`M${fx} ${r(fy + dh)}H${r(fx + fw)}`);

  // Sheet name.
  g += text(dx + 16, dy + 26, `${s.code}  ${s.title.toUpperCase()}`, 17, { weight: 600 });

  // The drawing at its scale, centered in what's left.
  const artTop = dy + 40;
  const artBot = dy + dh - 44 - lay.notesH;
  const [vx, vy, vw, vh] = viewBoxOf(s.svg);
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
      for (const ln of wrap(noteLine(x, whereOf(x)), dw - 40, 12)) {
        if (yy > artBot) break;
        g += text(dx + 20, yy + 8, ln, 12);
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
  if (!isNotes && toFit) g += text(bx, by + 6, `Not to scale: written dimensions govern · ${paperLabel}`, 10.5, { fill: '#333' });
  if (!isNotes && !toFit) g += `<rect x="${bx}" y="${by}" width="${r(ft)}" height="5" style="fill:#111;stroke:none"/><rect x="${r(bx + ft)}" y="${by}" width="${r(ft)}" height="5" style="fill:#fff;stroke:#111;stroke-width:0.8px"/><rect x="${r(bx + 2 * ft)}" y="${by}" width="${r(2 * ft)}" height="5" style="fill:#111;stroke:none"/>`;
  if (!isNotes && !toFit) [['0', 0], ["1'", 1], ["2'", 2], ["4'", 4]].forEach(([t, k]) => (g += text(bx + ft * (k as number), by + 17, t as string, 9, { anchor: 'middle' })));
  if (!isNotes && !toFit) g += text(bx + 4 * ft + 14, by + 6, `${f.label} on ${paperLabel} · print at Actual size (100%)`, 10.5, { fill: '#333' });

  // The title block.
  const gen = 'Positions along a wall are from its left corner, as faced from inside the room. Heights are above the finished floor (AFF). Written dimensions govern: don’t scale a reprint.';
  const texts = tbTexts(tb, { name: doc.job.name, client: doc.job.client, address: doc.job.address, contractor: doc.job.contractor, roomLine }, standIns);
  const showLogo = lineOn(tb, 'logo') && (!!tb.logo || standIns);
  const showGen = lineOn(tb, 'general');
  const dateText = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const sheetNo = `${s.code} · sheet ${i + 1} of ${n}`;
  const genBlock = (x: number, y: number, w: number, yEnd: number) => {
    let t = text(x + 12, y + 20, 'GENERAL', 10.5, { weight: 600 });
    let yy = y + 36;
    for (const ln of wrap(gen, w - 24, 10.5)) {
      if (yy > yEnd) break;
      t += text(x + 12, yy, ln, 10.5);
      yy += 14;
    }
    return { t, end: yy };
  };
  /** This sheet's open notes, as many lines as fit between y and yEnd. */
  const notesBlock = (x: number, y: number, w: number, yEnd: number) => {
    if (!mine.length || isNotes) return '';
    let t = text(x + 12, y + 20, 'NOTES', 10.5, { weight: 600 });
    let yy = y + 36;
    const lines = mine.flatMap((nt) => wrap(noteLine(nt), w - 24, 10.5));
    const room = Math.max(1, Math.floor((yEnd - yy) / 14));
    const shown = lines.length > room ? lines.slice(0, room - 1) : lines;
    for (const ln of shown) {
      t += text(x + 12, yy, ln, 10.5);
      yy += 14;
    }
    if (shown.length < lines.length) t += text(x + 12, yy, 'More on the notes page (N-1).', 10.5, { italic: true, fill: '#555' });
    return t;
  };
  /** Lines down a column from y, a little gap where the group changes; stops at yEnd. */
  const column = (list: TbText[], x: number, y: number, w: number, yEnd: number) => {
    let t = '';
    let yy = y;
    let last = '';
    for (const it of list) {
      const st = styleOf(it);
      const grp = it.key in LINE_INFO ? LINE_INFO[it.key]!.group : 'sheet';
      if (last && grp !== last) yy += 6;
      last = grp;
      for (const ln of wrap(st.upper ? it.text.toUpperCase() : it.text, w - 24, st.size)) {
        if (yy + st.size > yEnd) return { t, end: yy };
        yy += st.size + 4;
        t += text(x + 12, yy, ln, st.size, { weight: st.weight, fill: st.fill, italic: st.italic });
      }
    }
    return { t, end: yy };
  };

  if (tb.style === 'none' || tb.style === 'simple') {
    // This sheet's notes under the drawing, above the scale bar.
    if (lay.notesH) g += notesBlock(dx + 4, artBot, dw - 8, artBot + lay.notesH - 4);
    if (tb.style === 'none') g += text(fx + fw - 14, fy + fh - 14, sheetNo, 11, { weight: 600, anchor: 'end' });
    else {
      const y = fy + dh;
      const fh2 = lay.footH;
      let x = fx + 12;
      if (showLogo) {
        g += logoSvg(tb, standIns, x, y + 7, 1.1 * DPI, fh2 - 14);
        x += 1.1 * DPI + 10;
      }
      const rightW = 1.7 * DPI;
      const one = texts.map((t) => t.text).join(' · ');
      const rows = wrap(one, fx + fw - rightW - x, 10.5);
      const shown = rows.length > 2 ? [rows[0]!, `${rows[1]!.replace(/\s*\S*$/, '')} …`] : rows;
      const allStand = texts.length > 0 && texts.every((t) => t.stand);
      shown.forEach((ln, k) => (g += text(x, y + (shown.length === 1 ? fh2 / 2 + 4 : 19 + k * 15), ln, 10.5, { fill: allStand ? '#999' : '#111' })));
      g += text(fx + fw - 12, y + 19, sheetNo, 11, { weight: 600, anchor: 'end' });
      g += text(fx + fw - 12, y + 35, dateText, 10.5, { anchor: 'end' });
    }
  } else if (tb.style === 'strip') {
    const x = fx + dw;
    const w = lay.colW;
    const footTop = fy + fh - 46;
    let yy = fy + 4;
    if (showLogo) {
      g += logoSvg(tb, standIns, x + 12, yy + 8, w - 24, 0.65 * DPI);
      yy += 0.65 * DPI + 12;
    }
    const col = column(texts, x, yy, w, footTop - 10);
    g += col.t;
    yy = col.end + 12;
    if (showGen || (mine.length && !isNotes)) {
      g += line(`M${r(x)} ${r(yy)}H${r(fx + fw)}`);
      if (showGen) {
        const gb = genBlock(x, yy, w, footTop - 10);
        g += gb.t;
        yy = gb.end;
      }
      g += notesBlock(x, yy, w, footTop - 8);
    }
    g += line(`M${r(x)} ${r(footTop)}H${r(fx + fw)}`);
    g += text(x + 12, footTop + 17, dateText, 10.5);
    g += text(x + 12, fy + fh - 10, sheetNo, 11, { weight: 600 });
  } else {
    // Band: notes and general notes on the left, the company, then the job and sheet on the right.
    const y = fy + dh;
    const yEnd = fy + fh - 8;
    const idW = 2.6 * DPI;
    const company = texts.filter((t) => LINE_INFO[t.key]?.group === 'company');
    const rest = texts.filter((t) => LINE_INFO[t.key]?.group !== 'company');
    const coW = company.length || showLogo ? 2.2 * DPI : 0;
    const leftW = fw - idW - coW;
    const hasMine = mine.length > 0 && !isNotes;
    if (hasMine && showGen) {
      const nW = leftW * 0.58;
      g += notesBlock(fx, y, nW, yEnd);
      g += line(`M${r(fx + nW)} ${r(y)}V${r(fy + fh)}`);
      g += genBlock(fx + nW, y, leftW - nW, yEnd).t;
    } else if (hasMine) g += notesBlock(fx, y, leftW, yEnd);
    else if (showGen) g += genBlock(fx, y, leftW, yEnd).t;
    if (coW) {
      const x = fx + leftW;
      g += line(`M${r(x)} ${r(y)}V${r(fy + fh)}`);
      let yy = y + 4;
      if (showLogo) {
        g += logoSvg(tb, standIns, x + 12, yy + 8, coW - 24, 0.5 * DPI);
        yy += 0.5 * DPI + 8;
      }
      g += column(company, x, yy, coW, yEnd).t;
    }
    const x = fx + fw - idW;
    g += line(`M${r(x)} ${r(y)}V${r(fy + fh)}`);
    g += column([...rest, { key: 'date', text: dateText }], x, y + 4, idW, fy + fh - 24).t;
    g += text(x + 12, fy + fh - 10, sheetNo, 11, { weight: 600 });
  }

  const body = land ? `<g transform="translate(${PW} 0) rotate(90)">${g}</g>` : g;
  return `<svg class="ppage" style="${weightVars(opts.weights ?? loadWeights())}" xmlns="http://www.w3.org/2000/svg" width="${PW}" height="${PH}" viewBox="0 0 ${PW} ${PH}"><rect width="${PW}" height="${PH}" style="fill:#fff;stroke:none"/>${body}</svg>`;
}

/** The page drawn the way it reads (landscape sheets not turned), for looking at on the phone. */
export function previewSvg(doc: JobDoc, s: Sheet, i: number, n: number, roomLine = '', notes: DrawNote[] = [], whereOf?: (x: DrawNote) => string, opts: PageOpts = {}): { svg: string; landscape: boolean } {
  const svg = pageSvg(doc, s, i, n, roomLine, new Date(), notes, whereOf, opts);
  const { pw: PW, ph: PH } = sheetOf(opts.paper ?? loadPaper());
  if (!svg.includes(`<g transform="translate(${PW} 0) rotate(90)">`)) return { svg, landscape: false };
  // Undo the turn and swap the page around.
  return {
    svg: svg
      .replace(`<g transform="translate(${PW} 0) rotate(90)">`, '<g>')
      .replace(`width="${PW}" height="${PH}" viewBox="0 0 ${PW} ${PH}"><rect width="${PW}" height="${PH}"`, `width="${PH}" height="${PW}" viewBox="0 0 ${PH} ${PW}"><rect width="${PH}" height="${PW}"`),
    landscape: true,
  };
}
