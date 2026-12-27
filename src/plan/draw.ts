/**
 * Floor plan drawing (SVG markup). Fixture and opening symbols are drawn in
 * each wall's local frame, as in the old tool, so they work on walls at any
 * angle.
 */
import { fanBox } from './pointDetail';
import type { Item, SectionCut, Wall } from '../data/model';
import { isPoint, kindOf, mepHas, mepTrades, pointInfo, type MepOn } from './points';
import { controlsOf, isSwitch, legChain, legPath } from './switchLegs';
import { formatInches } from '../lib/inches';
import { headingVector, headings, toPlan, wallMatrix, type Pt, type RoomGeom, type WallGeom } from './geometry';
import type { Zone } from './checks';
import { DRYWALL, type Framing } from './framing';
import { bulkheadPoly, labelSpot, shapeOf } from './bulkheads';
import { sectionMarks } from './sections';
import { nearestRef, planXY } from './mepPlan';
import { PONY_GLASS, ponyShower, ponyTop } from './ponyCap';
import { libraryOf, restyle } from './library';
import { CASING_THICK, casingShown, doorSize, isFixture, isOpening, isWallHung, itemName, span, toiletCenter } from './items';

export type PlanView = 'existing' | 'demo' | 'design' | 'framing';

export interface DrawInput {
  room: RoomGeom;
  walls: Wall[];
  items: Item[];
  view: PlanView;
  zones: Zone[];
  /** Item being dragged, drawn heavier. */
  activeId?: string | null;
  /** Needed for the framing view. */
  framing?: Framing;
  /** Wall being edited, drawn in the accent color. */
  highlightWall?: number | null;
  /** Draw dimension strings (default true). Off, the room fills the window. */
  showDims?: boolean;
  /** Demo view: the floor comes up. */
  demoFloor?: boolean;
  /** Design view: plumbing moves (existing point → where it goes) and new points, plan coordinates. */
  moves?: { from?: Pt; to?: Pt; kind: 'move' | 'new' }[];
  /** Which plumbing and electrical points to draw (default all): the plumbing and electrical plans, and the floor plan's Points button (owner, Dec 2). */
  points?: MepOn;
  /** The "Wall N →" arrow for the next wall of an open room (default true); off once a room has been drawn (Dec 3). */
  nextWall?: boolean;
  /** Item names on the drawing (default true). Off on printed sheets: the sheet's name says what it shows (owner, Dec 2). */
  labels?: boolean;
  /** Wall numbers in their circles (owner, Dec 16: hide them on the phone; the sheets keep them). Default on. */
  wallNumbers?: boolean;
  /** Extra touch area around each item, in plan inches (so small items are easy to tap). */
  hitPad?: number;
  /** Bulkhead labels: with the fixture labels on screen (owner, Dec 18); the sheets keep them. */
  bulkheadLabels?: boolean;
  /** Section cuts (owner, Dec 17): the line, a letter each end, arrows the way it looks. */
  sections?: SectionCut[];
  activeSection?: string | null;
}

const r2 = (v: number) => Math.round(v * 1000) / 1000;
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const pts = (list: Pt[]) => list.map((p) => `${r2(p.x)},${r2(p.y)}`).join(' ');
const dimText = (v: number) => formatInches(v, { mark: false, feet: v >= 24 });

export function visibleIn(view: PlanView, it: Item): boolean {
  // Design shows the finished room: what comes out (marked in Demo) is hidden, so a new fixture can sit where the old one was.
  return view === 'existing' || view === 'demo' ? it.status !== 'new' : it.status !== 'remove';
}

function fixtureSymbol(it: Item, pad: number, wallLength = Infinity): string {
  const [u0, u1, , d] = span(it);
  const w = u1 - u0;
  let s = `<rect class="hit" x="${r2(u0 - pad)}" y="${r2(-pad)}" width="${r2(w + 2 * pad)}" height="${r2(d + 2 * pad)}"/>`;
  // From the object library (owner, Dec 18): the same shapes every view and sheet draws.
  const e = libraryOf(it.type);
  if (e) s += restyle(e.top(it, wallLength), { lb: 'fx', lb2: 'fx2', dash: 'fx2 cab' });
  return s;
}

function openingSymbol(it: Item, t: number, removed: boolean, pad: number): string {
  const [u0, u1] = span(it);
  if (removed) return `<rect class="infill" x="${u0}" y="${-t}" width="${u1 - u0}" height="${t}"/>`;
  let s =
    `<rect class="cut" x="${u0}" y="${-t - 0.05}" width="${u1 - u0}" height="${t + 0.1}"/>` +
    `<rect class="hit" x="${r2(u0 - pad)}" y="${r2(-t - pad)}" width="${r2(u1 - u0 + 2 * pad)}" height="${r2(t + 2 * pad)}"/>` +
    `<path class="ln" d="M${u0} ${-t}V0M${u1} ${-t}V0"/>`;
  if (it.type === 'window') return s + `<path class="ln" d="M${u0} ${-t}H${u1}M${u0} ${-t / 2}H${u1}M${u0} 0H${u1}"/>`;
  // Casing (owner, Dec 15): on both faces of the wall, each side of the opening.
  const c = casingShown(it);
  if (c > 0) {
    const T = CASING_THICK;
    const r = (x: number, y: number) => `<rect class="casing" x="${r2(x)}" y="${r2(y)}" width="${r2(c)}" height="${T}"/>`;
    s += r(u0 - c, 0) + r(u1, 0) + r(u0 - c, -t - T) + r(u1, -t - T);
  }
  const sz = doorSize(it);
  const left = it.props.hinge !== 'right';
  const hu = left ? u0 + 0.75 : u1 - 0.75;
  const tip = left ? hu + sz : hu - sz;
  if (it.props.swing === 'out') {
    const b = -t;
    return s + `<path class="leaf" d="M${hu} ${b}V${b - sz}"/><path class="arc" d="M${tip} ${b}A${sz} ${sz} 0 0 ${left ? 0 : 1} ${hu} ${b - sz}"/>`;
  }
  return s + `<path class="leaf" d="M${hu} 0V${sz}"/><path class="arc" d="M${tip} 0A${sz} ${sz} 0 0 ${left ? 1 : 0} ${hu} ${sz}"/>`;
}

interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}
/** Label boxes drawn so far, so dimension strings can keep clear of each other. */
let boxes: Box[] = [];
const hits = (a: Box, b: Box) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;

function textAngle(w: WallGeom): number {
  let ang = (Math.atan2(w.dirU.y, w.dirU.x) * 180) / Math.PI;
  if (ang > 90.01) ang -= 180;
  if (ang <= -90.01) ang += 180;
  return ang;
}

/** Rough on-plan box of a label, for overlap tests. */
function textBox(w: WallGeom, u: number, v: number, text: string, size: number): Box {
  const p = toPlan(w, u, v);
  const a = (textAngle(w) * Math.PI) / 180;
  const L = text.length * size * 0.55;
  const H = size;
  const bw = Math.abs(L * Math.cos(a)) + Math.abs(H * Math.sin(a));
  const bh = Math.abs(L * Math.sin(a)) + Math.abs(H * Math.cos(a));
  return { x0: p.x - bw / 2, y0: p.y - bh / 2, x1: p.x + bw / 2, y1: p.y + bh / 2 };
}

/** Text rotated to run along a wall, kept upright. */
function alongText(w: WallGeom, u: number, v: number, text: string, size: number, cls = 'dt'): string {
  const p = toPlan(w, u, v);
  const ang = textAngle(w);
  const rot = Math.abs(ang) > 0.01 ? ` transform="rotate(${r2(ang)} ${r2(p.x)} ${r2(p.y)})"` : '';
  return `<text class="${cls}" font-size="${r2(size)}" text-anchor="middle" dominant-baseline="central" x="${r2(p.x)}" y="${r2(p.y)}"${rot}>${esc(text)}</text>`;
}

/** A dimension string along a wall, outside it at distance `d` from the finished face. */
function chain(w: WallGeom, us: number[], d: number, fs: number, ext: number, out?: Box[]): string {
  const list = [...new Set(us.map(r2))].sort((a, b) => a - b);
  if (list.length < 2) return '';
  const P = (u: number, v: number) => {
    const p = toPlan(w, u, v);
    return `${r2(p.x)} ${r2(p.y)}`;
  };
  const tk = fs * 0.32;
  let s = `<path class="dim" d="M${P(list[0]!, -d)}L${P(list[list.length - 1]!, -d)}`;
  for (const u of list) s += `M${P(u, -ext)}L${P(u, -d - tk)}M${P(u - tk, -d + tk)}L${P(u + tk, -d - tk)}`;
  s += '"/>';
  let alt = false;
  for (let i = 0; i < list.length - 1; i++) {
    const a = list[i]!;
    const b = list[i + 1]!;
    if (b - a < 0.05) continue;
    const small = b - a < fs * 2.6;
    alt = small ? !alt : false;
    const tv = -d - fs * 0.55 - (small && alt ? fs * 1.15 : 0);
    out?.push(textBox(w, (a + b) / 2, tv, dimText(b - a), fs * 0.82));
    s += alongText(w, (a + b) / 2, tv, dimText(b - a), fs * 0.82);
  }
  return s;
}

export function drawPlan(input: DrawInput): string {
  const { room, walls, items, view, zones } = input;
  const b = room.bounds;
  const span0 = Math.max(b.maxX - b.minX, b.maxY - b.minY, 48);
  const fs = span0 / 24;
  const hitPad = input.hitPad ?? fs * 0.6;
  const dims = input.showDims !== false;
  const maxT = Math.max(0, ...room.walls.map((w) => w.thickness));
  const wallIdx = new Map(walls.map((w, i) => [w.id, i]));
  const vis = items.filter((it) => wallIdx.has(it.wallId) && visibleIn(view, it));
  const geomOf = (it: Item) => room.walls[wallIdx.get(it.wallId)!]!;
  const grp = (w: WallGeom, inner: string, cls = '', id?: string) =>
    `<g${cls ? ` class="${cls}"` : ''}${id ? ` data-id="${esc(id)}"` : ''} transform="matrix(${wallMatrix(w)})">${inner}</g>`;

  const F = view === 'framing' ? input.framing : undefined;
  let s = '';
  if (room.closed) s += `<polygon class="floor${view === 'demo' && input.demoFloor ? ' demo-floor' : ''}" points="${pts(room.inner)}"/>`;
  for (const w of room.walls) {
    if (w.length > 0) {
      // Demo marks: gutted to the studs, or the wall comes out (shown in Demo, and dashed in Design).
      const dm = walls[w.index]?.demo;
      const demoCls = dm === 'remove' && (view === 'demo' || view === 'design') ? ' demo-wall' : dm === 'gut' && view === 'demo' ? ' gut' : '';
      // A pony wall (owner, Dec 25: "in some views the app can recognize a pony wall but in others it doesn't"):
      // lighter, so it reads as a short wall.
      const pony = (walls[w.index]?.height ?? 0) > 0 ? ' pony' : '';
      s += `<polygon class="${F ? 'face' : 'wall'}${pony}${demoCls}${input.highlightWall === w.index ? ' hl' : ''}" data-wall-index="${w.index}" points="${pts(w.body)}"/>`;
    }
  }
  const extra: Box[] = [];
  // Its height past its end: "Pony 48″".
  for (const w of room.walls) {
    const h = walls[w.index]?.height ?? 0;
    if (!(h > 0) || !(w.length < 8)) continue;
    const top = ponyTop(walls[w.index]!, ponyShower(room, walls, items, w.index));
    // Its cap and glass (owner, Dec 27): the pony's axis from the back wall to its tip, off the sides beside the end.
    const n = room.walls.length;
    const sa = room.walls[(w.index - 1 + n) % n];
    const sb = room.walls[(w.index + 1) % n];
    if (top && sa && sb) {
      const t0 = toPlan(w, 0, 0);
      const t1 = toPlan(w, w.length, 0);
      const b0 = toPlan(sa, 0, 0);
      const b1 = toPlan(sb, sb.length, 0);
      const tip = { x: (t0.x + t1.x) / 2, y: (t0.y + t1.y) / 2 };
      const back = { x: (b0.x + b1.x) / 2, y: (b0.y + b1.y) / 2 };
      const len = Math.hypot(tip.x - back.x, tip.y - back.y) || 1;
      const u = { x: (tip.x - back.x) / len, y: (tip.y - back.y) / len };
      const nv = { x: -u.y, y: u.x };
      const at = (p: Pt, along: number, off: number) => `${r2(p.x + u.x * along + nv.x * off)},${r2(p.y + u.y * along + nv.y * off)}`;
      if (top.cap && top.cap.over > 0) {
        const half = w.length / 2 + top.cap.over;
        s += `<polygon class="pony-cap" points="${at(back, 0, -half)} ${at(tip, top.cap.over, -half)} ${at(tip, top.cap.over, half)} ${at(back, 0, half)}"/>`;
      }
      if (top.glassTop) {
        const g = PONY_GLASS / 2;
        s += `<polygon class="pony-glass" points="${at(back, 0, -g)} ${at(tip, 0, -g)} ${at(tip, 0, g)} ${at(back, 0, g)}"/>`;
      }
    }
    // The end faces into the room past the tip: the label there.
    const c = toPlan(w, w.length / 2, fs * 1.1);
    const more = top ? [top.cap ? `${top.cap.name.toLowerCase()} cap` : '', top.glassTop ? `glass to ${formatInches(top.glassTop)}` : ''].filter(Boolean).join(', ') : '';
    s += `<text class="lbl pony-lbl" font-size="${r2(fs * 0.55)}" text-anchor="middle" dominant-baseline="central" x="${r2(c.x)}" y="${r2(c.y)}">Pony ${esc(formatInches(h))}</text>`;
    if (more) {
      // Under the first line, as read.
      const c2 = { x: c.x, y: c.y + fs * 0.6 };
      s += `<text class="lbl pony-lbl" font-size="${r2(fs * 0.45)}" text-anchor="middle" dominant-baseline="central" x="${r2(c2.x)}" y="${r2(c2.y)}">${esc(more)}</text>`;
      extra.push({ x0: c2.x - fs * 3, y0: c2.y - fs * 0.4, x1: c2.x + fs * 3, y1: c2.y + fs * 0.4 });
    }
    extra.push({ x0: c.x - fs * 2, y0: c.y - fs * 0.4, x1: c.x + fs * 2, y1: c.y + fs * 0.4 });
  }
  // The walls' two faces as lines, drawn only on paper (heavy line weight, Dec 11).
  if (room.closed && room.walls.length) s += `<path class="wall-edge" d="M${pts(room.inner).replace(/ /g, 'L')}ZM${room.walls.map((w) => `${r2(w.body[3]!.x)},${r2(w.body[3]!.y)}`).join('L')}Z"/>`;
  if (F) {
    for (const f of F.walls) {
      const w = room.walls[f.wall]!;
      const D = f.depth;
      const y = -DRYWALL - D;
      let g = `<rect class="plate" x="${f.u0}" y="${y}" width="${f.u1 - f.u0}" height="${D}"/>`;
      for (const r of f.openings) {
        if (r.item.type === 'door') g += `<rect class="cut" x="${r.a}" y="${y - 0.1}" width="${r.b - r.a}" height="${D + 0.2}"/>`;
        g += `<rect class="hdr" x="${r.a - 1.5}" y="${y}" width="${r.b - r.a + 3}" height="${D}"/>`;
      }
      for (const [a, b2] of f.studs) g += `<rect class="stud" x="${a}" y="${y}" width="${b2 - a}" height="${D}"/>`;
      for (const bk of F.blocking) if (bk.wall === f.wall) g += `<path class="blk" d="M${bk.a} ${y + D / 2}H${bk.b}"/>`;
      s += grp(w, g);
    }
  }
  if (!room.closed && room.walls.length) {
    const last = room.walls[room.walls.length - 1]!;
    s += `<path class="gapline" d="M${r2(last.end.x)} ${r2(last.end.y)}L0 0"/><circle class="startpt" cx="0" cy="0" r="${r2(fs * 0.3)}"/>`;
    if (input.nextWall !== false) {
    // Arrow showing which way the next wall goes: from the first wall without a length,
    // or from the end of the last wall, in the direction of the turn after it.
    const hs = headings(walls);
    const blank = walls.findIndex((w) => !(w.length > 0));
    const n = walls.length;
    const at = blank >= 0 ? room.walls[blank]!.start : last.end;
    const heading = blank >= 0 ? hs[blank]! : hs[n - 1]! + walls[n - 1]!.turn;
    const label = `Wall ${blank >= 0 ? blank + 1 : n + 1}`;
    const d = headingVector(heading);
    const len = fs * 3;
    const tip = { x: at.x + d.x * len, y: at.y + d.y * len };
    const hw = fs * 0.55;
    const back = { x: tip.x - d.x * hw * 1.6, y: tip.y - d.y * hw * 1.6 };
    const side = { x: -d.y * hw, y: d.x * hw };
    s +=
      `<path class="nextarrow" d="M${r2(at.x)} ${r2(at.y)}L${r2(back.x)} ${r2(back.y)}"/>` +
      `<polygon class="nexthead" points="${pts([tip, { x: back.x + side.x, y: back.y + side.y }, { x: back.x - side.x, y: back.y - side.y }])}"/>`;
    const lp = { x: tip.x + d.x * fs * 1.6, y: tip.y + d.y * fs * 1.6 };
    s += `<text class="nextlbl" font-size="${r2(fs * 0.8)}" text-anchor="middle" dominant-baseline="central" x="${r2(lp.x)}" y="${r2(lp.y)}">${label}</text>`;
    const half = fs * 2.2;
    extra.push({ x0: lp.x - half, y0: lp.y - fs, x1: lp.x + half, y1: lp.y + fs }, { x0: at.x, y0: at.y, x1: at.x, y1: at.y });
    }
  }

  if (view === 'design') {
    for (const z of zones) {
      const w = room.walls[z.wall];
      if (w) s += grp(w, `<rect class="zone${z.ok ? '' : ' bad'}" x="${z.a}" y="${z.v0}" width="${z.b - z.a}" height="${z.v1 - z.v0}"/>`);
    }
  }

  const stateCls = (it: Item) =>
    view === 'framing' ? 'ghost' : view === 'design' ? (it.status === 'new' ? 'new' : it.status === 'remove' ? 'rem' : '') : view === 'demo' && it.status === 'remove' ? 'demo' : '';
  for (const it of vis.filter(isFixture)) {
    const cls = ['drag', stateCls(it), input.activeId === it.id ? 'on' : ''].filter(Boolean).join(' ');
    s += grp(geomOf(it), fixtureSymbol(it, hitPad, geomOf(it).length), cls, it.id);
  }
  for (const it of vis.filter(isOpening)) {
    const w = geomOf(it);
    if (F) {
      const [u0, u1] = span(it);
      s += grp(
        w,
        `<rect class="hit" x="${r2(u0 - hitPad)}" y="${r2(-w.thickness - hitPad)}" width="${r2(u1 - u0 + 2 * hitPad)}" height="${r2(w.thickness + 2 * hitPad)}"/>`,
        'drag',
        it.id,
      );
      continue;
    }
    const removed = (view === 'design' || view === 'demo') && it.status === 'remove';
    const cls = ['drag', removed ? 'rem' : stateCls(it), input.activeId === it.id ? 'on' : ''].filter(Boolean).join(' ');
    s += grp(w, openingSymbol(it, w.thickness, removed, hitPad), cls, it.id);
  }

  if (F) {
    for (const m of F.marks) {
      const w = room.walls[m.wall];
      if (!w) continue;
      const p = toPlan(w, m.u, m.v);
      const r = fs * 0.45;
      s +=
        m.kind === 'x'
          ? `<path class="mk" d="M${r2(p.x - r * 1.6)} ${r2(p.y)}H${r2(p.x + r * 1.6)}M${r2(p.x)} ${r2(p.y - r * 1.6)}V${r2(p.y + r * 1.6)}"/><circle class="mk" cx="${r2(p.x)}" cy="${r2(p.y)}" r="${r2(r)}"/>`
          : m.kind === 'valve'
            ? `<rect class="mk" x="${r2(p.x - r)}" y="${r2(p.y - r)}" width="${r2(2 * r)}" height="${r2(2 * r)}"/><text class="lbl" font-size="${r2(fs * 0.7)}" x="${r2(p.x + r * 1.6)}" y="${r2(p.y + fs * 0.25)}">V</text>`
            : `<circle class="mk" cx="${r2(p.x)}" cy="${r2(p.y)}" r="${r2(r)}"/>`;
    }
  }

  // Mirror and medicine cabinet: a band on the wall's face (off the floor, so no clearance zone).
  if (!F) {
    for (const it of vis.filter(isWallHung)) {
      const w = geomOf(it);
      const [u0, u1] = span(it);
      const d = Math.max(it.depth, 1.5);
      const cls = ['drag', stateCls(it), input.activeId === it.id ? 'on' : ''].filter(Boolean).join(' ');
      s += grp(
        w,
        `<rect class="hit" x="${r2(u0 - hitPad)}" y="${r2(-hitPad)}" width="${r2(u1 - u0 + 2 * hitPad)}" height="${r2(d + 2 * hitPad)}"/><rect class="fx wallhung" x="${r2(u0)}" y="0" width="${r2(u1 - u0)}" height="${r2(d)}"/>`,
        cls,
        it.id,
      );
      let label = it.type === 'mirror' ? 'Mirror' : 'Med. cab.';
      if (view === 'design' && it.status === 'new') label += ' (new)';
      if (view === 'design' && it.status === 'remove') label += ' (remove)';
      const c = toPlan(w, (u0 + u1) / 2, d + fs * 0.7);
      if (input.labels !== false) s += `<text class="lbl" font-size="${r2(fs * 0.6)}" text-anchor="middle" dominant-baseline="central" x="${r2(c.x)}" y="${r2(c.y)}">${esc(label)}</text>`;
    }
  }

  // Plumbing and electrical points: a ring with its letter, on the wall's face or out on the floor.
  const ptsOn = input.points ?? 'all';
  // In Framing they show only when one trade is picked (MEP): where the blocking and rough-ins meet the points.
  const ptAt = (it: Item) => toPlan(geomOf(it), it.position, pointInfo(it).place !== 'wall' ? it.depth : fs * 0.55);
  const capOut = (it: Item) => it.status === 'remove' && (view === 'design' || view === 'demo');
  // Switch legs (owner, Dec 11): with Electrical on, a curved dashed line from each switch to what it turns on.
  const ptsTrades = mepTrades(ptsOn);
  if (ptsTrades?.includes('electrical')) {
    for (const sw of vis.filter((x) => isSwitch(x) && !capOut(x))) {
      const ids = new Set(controlsOf(sw));
      const to = vis.filter((x) => ids.has(x.id) && isPoint(x) && !capOut(x)).map(ptAt);
      for (const [a, b2] of legChain(ptAt(sw), to)) s += `<path class="leg" d="${legPath(a, b2)}"/>`;
    }
  }
  if ((!F || ptsOn !== 'all') && ptsOn !== 'none') {
    for (const it of vis.filter((x) => isPoint(x) && mepHas(ptsOn, pointInfo(x).trade))) {
      const w = geomOf(it);
      const info = pointInfo(it);
      const v = info.place !== 'wall' ? it.depth : fs * 0.55;
      const r = fs * 0.42;
      const capped = it.status === 'remove' && (view === 'design' || view === 'demo');
      const cls = ['drag', 'pt', info.trade === 'electrical' ? 'pt-e' : info.trade === 'mechanical' ? 'pt-m' : 'pt-p', stateCls(it), input.activeId === it.id ? 'on' : ''].filter(Boolean).join(' ');
      const x = capped ? `<path class="ptx" d="M${r2(it.position - r)} ${r2(v - r)}L${r2(it.position + r)} ${r2(v + r)}M${r2(it.position + r)} ${r2(v - r)}L${r2(it.position - r)} ${r2(v + r)}"/>` : '';
      // The fan's box once its size is typed (owner, Dec 24): drawn to size around the point, dashed (it's above).
      const fb = fanBox(it);
      const boxSvg = fb ? `<rect class="ptbox" x="${r2(it.position - fb.w / 2)}" y="${r2(v - fb.l / 2)}" width="${r2(fb.w)}" height="${r2(fb.l)}"/>` : '';
      s += grp(
        w,
        `${boxSvg}<circle class="hit" cx="${r2(it.position)}" cy="${r2(v)}" r="${r2(r + hitPad * 0.4)}"/><circle class="ptc" cx="${r2(it.position)}" cy="${r2(v)}" r="${r2(r)}"/>${lightMark(kindOf(it), it.position, v, r)}${x}`,
        cls,
        it.id,
      );
      const c = toPlan(w, it.position, v + r * 1.9);
      s += `<text class="lbl ptl" font-size="${r2(fs * 0.5)}" text-anchor="middle" dominant-baseline="central" x="${r2(c.x)}" y="${r2(c.y)}">${esc(info.tag)}</text>`;
    }
  }

  // Design: where existing plumbing moves to, and where new points go.
  if (view === 'design' && input.moves) {
    const r = fs * 0.42;
    for (const m of input.moves) {
      if (m.kind === 'move' && m.from && m.to) {
        s += `<path class="mv" d="M${r2(m.from.x)} ${r2(m.from.y)}L${r2(m.to.x)} ${r2(m.to.y)}"/><circle class="mvto" cx="${r2(m.to.x)}" cy="${r2(m.to.y)}" r="${r2(r)}"/>`;
      } else if (m.kind === 'new' && m.to) {
        s += `<circle class="mvnew" cx="${r2(m.to.x)}" cy="${r2(m.to.y)}" r="${r2(r)}"/>`;
      }
    }
  }

  // Fixture labels, upright.
  for (const it of input.labels === false ? [] : vis.filter(isFixture)) {
    const w = geomOf(it);
    const [u0, u1, , d] = span(it);
    let label = itemName(it);
    if (view === 'design' && it.status === 'new') label += ' (new)';
    if (view === 'design' && it.status === 'remove') label += ' (remove)';
    if (view === 'demo' && it.status === 'remove') label += ' (out)';
    const c = it.type === 'toilet' ? toPlan(w, toiletCenter(it), 5) : toPlan(w, (u0 + u1) / 2, d / 2);
    s += `<text class="lbl" font-size="${r2(fs * 0.72)}" text-anchor="middle" dominant-baseline="central" x="${r2(c.x)}" y="${r2(c.y)}">${esc(label)}</text>`;
  }

  // Bulkheads (owner, Dec 17: "a plain dashed line will work for bulkheads on the plan"): overhead, so dashed, over
  // what's on the floor, with the bottom AFF. Only the outline and the label take a tap, so the fixtures under it
  // still do. Not in Framing ("it will probably have its own framing anyway").
  if (!F) {
    for (const it of vis.filter((x) => x.type === 'bulkhead')) {
      const w = geomOf(it);
      const shaped = !!shapeOf(it);
      const [u0, u1, , d] = span(it);
      if (!shaped && (!(u1 > u0) || !(d > 0))) continue;
      const cls = ['drag', 'bulk', stateCls(it), input.activeId === it.id ? 'on' : ''].filter(Boolean).join(' ');
      let label = `Bulkhead ${formatInches(it.elevation ?? 0)}`;
      if (view === 'design' && it.status === 'new') label += ' (new)';
      if (view === 'demo' && it.status === 'remove') label += ' (out)';
      const poly = bulkheadPoly(it, w);
      const path = `M${pts(poly).replace(/ /g, 'L')}Z`;
      s += `<g class="${cls}" data-id="${esc(it.id)}"><path class="hit bh-hit" d="${path}" stroke-width="${r2(hitPad * 1.4)}"/><path class="bh-fx" d="${path}"/></g>`;
      // An outline: the label inside it. A rectangle: just outside its edge, on the open floor (inside, it lands on the
      // vanity's or the toilet's own label); off a side wall the words run out from the line, not across it.
      const c = shaped ? labelSpot(poly) : toPlan(w, (u0 + u1) / 2, it.props.across ? d / 2 : d + fs * 0.6);
      const side = !shaped && !it.props.across && Math.abs(w.dirV.x) > Math.abs(w.dirV.y);
      const anchor = side ? (w.dirV.x > 0 ? 'start' : 'end') : 'middle';
      // With the labels on screen (owner, Dec 18: "the bulkhead label can join the labels group"); on the sheets always.
      if (input.bulkheadLabels ?? input.labels !== false) s += `<text class="lbl bh-lbl" font-size="${r2(fs * 0.6)}" text-anchor="${anchor}" dominant-baseline="central" x="${r2(c.x)}" y="${r2(c.y)}">${esc(label)}</text>`;
    }
  }

  // MEP on: the points of that trade (not capped ones in Design) are what gets dimensioned.
  const mepPts = !F && ptsTrades ? vis.filter((x) => isPoint(x) && ptsTrades.includes(pointInfo(x).trade) && !(view === 'design' && x.status === 'remove')) : null;
  // Floor and ceiling points (flange, drains, fan, registers, lights): X and Y to the two nearest walls, square to the
  // room, to the finished face; lights in a line, the space between them (owner, Dec 24, docs/mep-dimensions.md).
  let toFinished = false;
  if (mepPts && dims && room.closed) {
    const spots = mepPts
      .filter((it) => pointInfo(it).place !== 'wall' && it.depth > 0)
      .map((it) => ({ p: toPlan(geomOf(it), it.position, it.depth), light: ['ceilingLight', 'recessed', 'pendant'].includes(kindOf(it)) }));
    const tk = fs * 0.32;
    for (const d of planXY(room, spots)) {
      const ux = (d.b.x - d.a.x) / d.len;
      const uy = (d.b.y - d.a.y) / d.len;
      const nx = -uy * tk;
      const ny = ux * tk;
      // Ticks at both ends (slashes, like the walls' strings).
      const sl = (p: Pt) => `M${r2(p.x - nx - ux * tk)} ${r2(p.y - ny - uy * tk)}L${r2(p.x + nx + ux * tk)} ${r2(p.y + ny + uy * tk)}`;
      s += `<path class="dim mep-xy" d="M${r2(d.a.x)} ${r2(d.a.y)}L${r2(d.b.x)} ${r2(d.b.y)}${sl(d.a)}${sl(d.b)}"/>`;
      // The length beside the line's middle, upright.
      const m = { x: (d.a.x + d.b.x) / 2 - uy * fs * 0.55, y: (d.a.y + d.b.y) / 2 + ux * fs * 0.55 };
      s += `<text class="dt mep-xy" font-size="${r2(fs * 0.62)}" text-anchor="middle" dominant-baseline="central" x="${r2(m.x)}" y="${r2(m.y)}">${esc(dimText(d.len))}</text>`;
      toFinished = true;
    }
  }

  // Dimensions and wall numbers. A wall whose labels would land on labels
  // already drawn (short walls at a jog) gets its strings moved farther out.
  boxes = [];
  // A partition (owner, Dec 9: "the wall labels are getting pretty tight together especially on the partition"):
  // its short end (outside corners both ends, nothing on it) gets no number or dimension; its two sides get
  // their numbers just past the tip, one each side, and the depth is dimensioned once.
  const ends = new Set(
    room.walls
      .filter((w) => w.length > 0 && w.length < 12 && w.leftCorner === 'outside' && w.rightCorner === 'outside' && !vis.some((it) => geomOf(it) === w))
      .map((w) => w.index),
  );
  /** Partition sides: which end is the tip, and whether it's the second side (no overall dimension). */
  const sides = new Map<number, { tipLeft: boolean; second: boolean }>();
  for (const e of ends) {
    const eg = room.walls[e]!;
    const pair = [eg.leftNeighbor, eg.rightNeighbor];
    // A side's dimension lands in the room on the other side of the partition: put it on the side with
    // fewer things against its back wall (not through the tub).
    const busy = pair.map((n) => {
      const sw = room.walls[n];
      if (!sw) return 0;
      const back = room.walls[sw.leftNeighbor === e ? sw.rightNeighbor : sw.leftNeighbor];
      return vis.filter((it) => back && geomOf(it) === back && !isPoint(it)).length;
    });
    const dimOn = busy[1]! < busy[0]! ? 0 : 1; // the side whose dimension lands on the quieter side
    pair.forEach((n, k) => {
      const sw = room.walls[n];
      if (!sw || ends.has(n)) return;
      sides.set(n, { tipLeft: sw.leftNeighbor === e, second: k !== dimOn });
    });
  }
  for (const w of room.walls) {
    if (w.length <= 0) continue;
    if (ends.has(w.index)) continue;
    const side = sides.get(w.index);
    const t = w.thickness;
    const ext = t + fs * 0.4;
    let us: number[];
    let overall: [number, number];
    if (F) {
      const f = F.walls[w.index]!;
      us = [f.u0, f.u1, ...f.openings.flatMap((r) => [r.a, r.b])];
      overall = [f.u0, f.u1];
    } else if (mepPts) {
      // MEP on (owner, Dec 4): only the points are dimensioned, to their centerlines ("their centerlines are what
      // matters. sometimes they get put in place before objects go in").
      // Since Dec 24 (docs/mep-dimensions.md): outlets, switches and wall registers to the nearest corner, door
      // casing or side of the vanity; floor and ceiling things have their X and Y; plumbing on a wall is dimensioned
      // on the wall views.
      const refs = [0, w.length];
      for (const it of vis) {
        if (geomOf(it) !== w || (view === 'design' && it.status === 'remove')) continue;
        if (it.type === 'door') {
          const c = casingShown(it);
          refs.push(it.position - c, it.position + it.width + c);
        } else if (it.type === 'vanity') refs.push(it.position, it.position + it.width);
      }
      us = [0, w.length];
      for (const it of mepPts.filter((x) => geomOf(x) === w && pointInfo(x).place === 'wall' && pointInfo(x).trade !== 'plumbing')) {
        us.push(it.position, nearestRef(it.position, refs));
        toFinished = true;
      }
      us = us.filter((u) => u >= -0.01 && u <= w.length + 0.01);
      overall = [0, w.length];
    } else {
      us = [0, w.length];
      for (const it of vis) {
        if (geomOf(it) !== w || isPoint(it) || isWallHung(it) || it.type === 'bulkhead' || (view === 'design' && it.status === 'remove')) continue;
        const [u0, u1] = span(it);
        if (it.type === 'toilet') us.push(toiletCenter(it));
        else us.push(u0, u1);
      }
      us = us.filter((u) => u >= -0.01 && u <= w.length + 0.01);
      overall = [0, w.length];
    }
    // Item string nearest the wall, the overall length outside it (or nearest, when the wall is
    // bare), then the wall number. With dimensions off, just the number, on the wall.
    const showItems = dims && new Set(us.map(r2)).size > 2;
    const row = fs * 1.75;
    let best = '';
    const numbers = input.wallNumbers !== false;
    // Smaller circles (owner, Dec 16: "the circle and number are too big"; they set the page's edge in the PDF).
    const tr = fs * 0.55;
    for (let step = 0; step < 4; step++) {
      const off = step * row;
      const mine: Box[] = [];
      let g = '';
      let tag: Pt | null = null;
      let overallD: number | null = null;
      if (dims) {
        if (showItems) g += chain(w, us, t + row + off, fs, ext, mine);
        if (!side?.second) {
          overallD = t + (showItems ? 2 : 1) * row + off;
          g += chain(w, overall, overallD, fs, ext, mine);
        }
      }
      if (numbers) {
        if (side) {
          // A partition side: past the tip, on the room side of this face.
          tag = toPlan(w, side.tipLeft ? -tr * 1.4 : w.length + tr * 1.4, tr * 1.2 + off);
        } else if (overallD !== null) {
          // On the overall dimension line, beside its length: no margin of its own.
          const half = (dimText(overall[1] - overall[0]).length * fs * 0.82 * 0.55) / 2;
          const gap = fs * 0.3 + tr;
          const mid = (overall[0] + overall[1]) / 2;
          const right = mid + half + gap;
          const left = mid - half - gap;
          if (right + tr < overall[1] - fs * 0.15) tag = toPlan(w, right, -overallD);
          else if (left - tr > overall[0] + fs * 0.15) tag = toPlan(w, left, -overallD);
          // A short wall (a jog): its length is pushed out past the line; the number goes beyond that.
          else tag = toPlan(w, mid, -(overallD + fs * 3));
        } else {
          // Dims off: just outside the wall, so the wall band and its corners stay clear.
          tag = toPlan(w, w.length / 2, -(t + tr * 1.35 + off));
        }
        mine.push({ x0: tag.x - tr, y0: tag.y - tr, x1: tag.x + tr, y1: tag.y + tr });
        g +=
          `<circle class="tagc${input.highlightWall === w.index ? ' hl' : ''}" data-wall-index="${w.index}" cx="${r2(tag.x)}" cy="${r2(tag.y)}" r="${r2(tr)}"/>` +
          `<text class="dt" font-size="${r2(fs * 0.68)}" text-anchor="middle" dominant-baseline="central" x="${r2(tag.x)}" y="${r2(tag.y)}">${w.index + 1}</text>`;
      }
      best = g;
      if (!mine.some((m) => boxes.some((b2) => hits(m, b2))) || step === 3) {
        boxes.push(...mine);
        break;
      }
    }
    s += best;
  }

  // Section cuts, over everything.
  if (input.sections?.length && room.closed) {
    const ends: Pt[] = [];
    s += sectionMarks(room, walls, input.sections, fs, input.activeSection, ends);
    const r = fs * 1.4;
    for (const p of ends) extra.push({ x0: p.x - r, y0: p.y - r, x1: p.x + r, y1: p.y + r });
  }

  // Fit the view to the walls and every label actually drawn.
  const pad = fs * 0.4;
  boxes.push(...extra);
  const fit = boxes.length
    ? {
        x0: Math.min(b.minX, ...boxes.map((q) => q.x0)) - pad,
        y0: Math.min(b.minY, ...boxes.map((q) => q.y0)) - pad,
        x1: Math.max(b.maxX, ...boxes.map((q) => q.x1)) + pad,
        y1: Math.max(b.maxY, ...boxes.map((q) => q.y1)) + pad,
      }
    : { x0: b.minX - maxT - pad, y0: b.minY - maxT - pad, x1: b.maxX + maxT + pad, y1: b.maxY + maxT + pad };
  // Says what the MEP dimensions measure to (owner, Dec 24: "specify 'to finished wall' on the drawing").
  if (toFinished) {
    const nfs = fs * 0.62;
    s += `<text class="dt mep-note" font-size="${r2(nfs)}" text-anchor="middle" x="${r2((fit.x0 + fit.x1) / 2)}" y="${r2(fit.y1 + nfs)}">MEP dimensions to finished wall</text>`;
    fit.y1 += nfs * 1.5;
  }
  const vb = [fit.x0, fit.y0, fit.x1 - fit.x0, fit.y1 - fit.y0].map(r2).join(' ');
  const label = view === 'existing' ? 'Existing conditions plan' : view === 'demo' ? 'Demolition plan' : view === 'framing' ? 'Framing plan' : 'Design plan';
  return `<svg id="plan" viewBox="${vb}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${label}">${s}</svg>`;
}

/** Overhead lights drawn the way plans show them: ceiling light with four ticks, recessed with a ring inside, pendant with a dot. */
function lightMark(kind: string, x: number, y: number, r: number): string {
  if (kind === 'ceilingLight') {
    const a = r * 0.71;
    const b = r * 1.15;
    const d = [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([i, j]) => `M${r2(x + i! * a)} ${r2(y + j! * a)}L${r2(x + i! * b)} ${r2(y + j! * b)}`).join('');
    return `<path class="lm" d="${d}"/>`;
  }
  if (kind === 'recessed') return `<circle class="lm" cx="${r2(x)}" cy="${r2(y)}" r="${r2(r * 0.55)}"/>`;
  if (kind === 'pendant') return `<circle class="lm lmf" cx="${r2(x)}" cy="${r2(y)}" r="${r2(r * 0.32)}"/>`;
  return '';
}
