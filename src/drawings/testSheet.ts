/**
 * A test sheet for line weights (owner, Dec 11): the three pens drawn at their
 * thickness with their names, then a sample bath's floor plan and vanity wall,
 * all with the weights being tried. Print it at Actual size and look at it on
 * paper: a screen can't show a 0.13 mm line.
 */
import { createJob, type JobDoc } from '../data/model';
import { newPlanItem } from '../plan/items';
import { ensureRoom, makeRectangle, roomWalls } from '../plan/room';
import { fmtMm, mmToPx, WEIGHTS, type LineWeights } from '../settings/lineWeights';
import { DPI, pageSvg } from './page';
import { jobSheets } from './sheets';

/** A 5' × 8' bath with a door, a toilet and a 30″ vanity. */
export function sampleBath(): JobDoc {
  const doc = createJob({ name: 'Line weight test' });
  const room = ensureRoom(doc);
  makeRectangle(doc, room.id, 60, 96);
  const w = roomWalls(doc, room.id);
  const vanity = newPlanItem('vanity', w[0]!.id, 'new');
  vanity.position = 33;
  const toilet = newPlanItem('toilet', w[1]!.id, 'new');
  const door = newPlanItem('door', w[2]!.id, 'new');
  door.position = 20;
  doc.items.push(vanity, toilet, door);
  return doc;
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const FONT = "Barlow, 'Helvetica Neue', Helvetica, Arial, sans-serif";

/** The first page: each pen as a 4″ line with its name and size. */
export function pensPage(lw: LineWeights): string {
  const W = 8.5 * DPI;
  const H = 11 * DPI;
  const t = (x: number, y: number, s: string, size: number, weight = 400) => `<text x="${x}" y="${y}" font-family="${esc(FONT)}" font-size="${size}" font-weight="${weight}" style="fill:#111">${esc(s)}</text>`;
  let g = t(DPI, DPI, 'LINE WEIGHTS TEST', 20, 600);
  g += t(DPI, DPI + 24, 'Print at Actual size (100%). Each line is 4" long.', 12);
  WEIGHTS.forEach((w, i) => {
    const y = 2 * DPI + i * 1.2 * DPI;
    g += t(DPI, y, `${w.label.toUpperCase()} · ${fmtMm(lw[w.key])}`, 14, 600);
    g += `<path d="M${DPI} ${y + 24}H${5 * DPI}" style="stroke:#111;stroke-width:${mmToPx(lw[w.key])}px;fill:none"/>`;
    g += t(DPI, y + 50, w.what, 11);
  });
  // The three side by side, as they meet on a drawing.
  const y0 = 6 * DPI;
  g += t(DPI, y0 - 12, 'Together:', 12, 600);
  g += `<rect x="${DPI}" y="${y0}" width="${3 * DPI}" height="${1.5 * DPI}" style="fill:none;stroke:#111;stroke-width:${mmToPx(lw.heavy)}px"/>`;
  g += `<rect x="${1.5 * DPI}" y="${y0 + 0.3 * DPI}" width="${1.2 * DPI}" height="${0.9 * DPI}" style="fill:none;stroke:#111;stroke-width:${mmToPx(lw.medium)}px"/>`;
  g += `<path d="M${DPI} ${y0 + 1.9 * DPI}H${4 * DPI}M${DPI} ${y0 + 1.8 * DPI}V${y0 + 2 * DPI}M${4 * DPI} ${y0 + 1.8 * DPI}V${y0 + 2 * DPI}" style="stroke:#111;stroke-width:${mmToPx(lw.light)}px;fill:none"/>`;
  return `<svg class="ppage" xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" style="fill:#fff;stroke:none"/>${g}</svg>`;
}

/** The test sheet's pages: the pens, the sample plan, the sample vanity wall, all on 8½×11 at a standard scale. */
export function testPages(lw: LineWeights): string[] {
  const doc = sampleBath();
  const sheets = jobSheets(doc);
  const pick = sheets.filter((s) => s.kind === 'plan' || s.kind === 'vanity');
  return [pensPage(lw), ...pick.map((s) => pageSvg(doc, s, sheets.indexOf(s), sheets.length, '', new Date(), [], () => '', { weights: lw, paper: { paper: 'letter', mode: 'scale' } }))];
}
