/**
 * Sections (owner, Dec 17: "I want to move into a section drawing. the basement bathroom ... has a bulkhead/soffit
 * ... ceiling height drops a good bit in front of the vanity"). A cut is set off a wall: square to it at a spot along
 * it, straight across the room to the far wall, looking toward one of that wall's corners. Kept on the wall, so it
 * follows the room when a wall changes.
 *
 * The section is what the cut passes through: the two walls it cuts (with a door or window opening where it cuts
 * one), the floor and the ceiling, each bulkhead it crosses (cut, with its bottom AFF) and each fixture it crosses
 * (its side, at its height). Heights up the left, the stretches along the cut under the floor.
 */
import { newId, type Id, type Item, type JobDoc, type SectionCut, type Wall } from '../data/model';
import { formatInches } from '../lib/inches';
import { footprint } from './checks';
import { doorHead, drawExisting, windowHead, windowSill } from './elevation';
import { toLocal, toPlan, type Pt, type RoomGeom } from './geometry';
import { bulkheadPoly, isBulkhead } from './bulkheads';
import { libraryOf, restyle, topOf } from './library';
import { isFixture, itemName } from './items';
import { geometry, ponyOf, roomWalls, wallThickness } from './room';
import { PONY_GLASS, ponyTopOf } from './ponyCap';
import { findPartition } from './room';
import { syncVanityLooks, vanityExtras } from '../vanity/extras';

export const sectionsOf = (doc: JobDoc): SectionCut[] => doc.sections ?? [];

/** The next letter not taken: A, B, … Z, then AA. */
export function nextSectionName(doc: JobDoc): string {
  const taken = new Set(sectionsOf(doc).map((s) => s.name));
  for (let i = 0; i < 52; i++) {
    const n = i < 26 ? String.fromCharCode(65 + i) : String.fromCharCode(65 + i - 26).repeat(2);
    if (!taken.has(n)) return n;
  }
  return String(taken.size + 1);
}

export function addSection(doc: JobDoc, wallId: Id, at: number): SectionCut {
  const s: SectionCut = { id: newId(), name: nextSectionName(doc), wallId, at: Math.round(at * 16) / 16, look: 'left' };
  (doc.sections ??= []).push(s);
  return s;
}

export interface CutLine {
  /** On the wall it's set off, and where it lands on the far wall. */
  a: Pt;
  b: Pt;
  length: number;
  wall: number;
  far: number;
  /** Along the far wall from its left corner. */
  farAt: number;
  /** The way it looks, on the plan. */
  look: Pt;
}

/** Where a cut runs on the plan, or null when it can't (the room isn't closed, the wall is gone). */
export function cutLine(room: RoomGeom, walls: Wall[], cut: SectionCut): CutLine | null {
  const k = walls.findIndex((w) => w.id === cut.wallId);
  const w = room.walls[k];
  if (!w || !room.closed) return null;
  const at = Math.min(Math.max(cut.at, 0.01), w.length - 0.01);
  let best = Infinity;
  let far = -1;
  for (const o of room.walls) {
    if (o.index === k || o.length <= 0) continue;
    const p = toLocal(w, o.start);
    const q = toLocal(w, o.end);
    if ((p.x - at) * (q.x - at) > 0 || Math.abs(q.x - p.x) < 1e-9) continue;
    const y = p.y + ((at - p.x) * (q.y - p.y)) / (q.x - p.x);
    if (y > 0.5 && y < best) {
      best = y;
      far = o.index;
    }
  }
  if (far < 0) return null;
  const a = toPlan(w, at, 0);
  const b = toPlan(w, at, best);
  const fw = room.walls[far]!;
  const look = cut.look === 'left' ? { x: -w.dirU.x, y: -w.dirU.y } : { x: w.dirU.x, y: w.dirU.y };
  return { a, b, length: best, wall: k, far, farAt: toLocal(fw, b).x, look };
}

/** Where the cut line is inside a polygon: stretches along it from `a`, [from, to]. */
function inside(c: CutLine, poly: Pt[]): [number, number][] {
  const d = { x: (c.b.x - c.a.x) / c.length, y: (c.b.y - c.a.y) / c.length };
  const ts: number[] = [];
  poly.forEach((p, i) => {
    const q = poly[(i + 1) % poly.length]!;
    const e = { x: q.x - p.x, y: q.y - p.y };
    const den = d.x * e.y - d.y * e.x;
    if (Math.abs(den) < 1e-9) return;
    const w = { x: p.x - c.a.x, y: p.y - c.a.y };
    const t = (w.x * e.y - w.y * e.x) / den;
    const u = (w.x * d.y - w.y * d.x) / den;
    if (u >= -1e-9 && u < 1 - 1e-9) ts.push(t);
  });
  ts.sort((x, y) => x - y);
  const out: [number, number][] = [];
  for (let i = 0; i + 1 < ts.length; i += 2) {
    const s0 = Math.max(0, ts[i]!);
    const s1 = Math.min(c.length, ts[i + 1]!);
    if (s1 - s0 > 0.1) out.push([s0, s1]);
  }
  return out;
}

export interface SectionDrawing {
  vb: string;
  svg: string;
  /** For tests and the sheet: what it cut. */
  cuts: { name: string; from: number; to: number; top: number; bottom?: number }[];
}

const r2 = (v: number) => Math.round(v * 100) / 100;
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

/** A floor under the section (owner, Dec 18: "let's add a floor thickness of 4″ standard for sections"). */
export const FLOOR_THICK = 4;
/** The ceiling the same (owner, Dec 18). */
export const CEILING_THICK = 4;

/**
 * The section, looking the cut's way: x across the cut as you'd see it, y down from the ceiling. What the cut passes
 * through is solid (walls, floor, bulkheads; owner, Dec 18: "anything the section cuts through should be a solid
 * black. no hatching"); walls stop at the ceiling and sit on the 4″ floor. Past the cut, in light lines: the walls
 * you're looking at with what's on them, fixtures seen from the side and bulkheads (owner: "the view past the cut
 * matters most"), the nearest in front.
 */
export function drawSection(doc: JobDoc, cut: SectionCut, design = true): SectionDrawing | null {
  const room = doc.rooms[0];
  if (!room) return null;
  const walls = roomWalls(doc, room.id);
  let g: RoomGeom;
  try {
    g = geometry(doc, room.id);
  } catch {
    return null;
  }
  const c = cutLine(g, walls, cut);
  if (!c) return null;
  const H = room.ceilingHeight;
  const L = c.length;
  // Seen looking the cut's way, your right hand is this way on the plan.
  const right = { x: -c.look.y, y: c.look.x };
  const along = { x: (c.b.x - c.a.x) / L, y: (c.b.y - c.a.y) / L };
  const flip = along.x * right.x + along.y * right.y < 0;
  const X = (s: number) => (flip ? L - s : s);
  const Y = (aff: number) => H - aff;
  /** Any spot on the plan: across the section, and how far past the cut. */
  const xOf = (p: Pt) => X((p.x - c.a.x) * along.x + (p.y - c.a.y) * along.y);
  const depthOf = (p: Pt) => (p.x - c.a.x) * c.look.x + (p.y - c.a.y) * c.look.y;
  const fs = Math.max(L, H) / 26;
  const shown = (it: Item) => (design ? it.status !== 'remove' : it.status !== 'new');
  const wallIdx = new Map(walls.map((w, i) => [w.id, i]));
  // The design: what the vanity builder adds (its sink type, mirror or cabinet, lights, built-in cabinet) too (owner,
  // Dec 19: "anything that is added in vanity builder mode should also be viewable in an elevation and section").
  if (design) syncVanityLooks(doc);
  const extras = design ? walls.flatMap((w) => vanityExtras(doc, w)) : [];
  const items = [...doc.items.filter((it) => shown(it) && wallIdx.has(it.wallId)), ...extras];
  /** On a wall, seen from the side past the cut: the fixtures, and what hangs on the walls. */
  const seenSide = (it: Item) => isFixture(it) || HUNG.has(it.type as string);
  const nameOf = (it: Item) => libraryOf(it.type)?.name ?? itemName(it);
  const T = (x: number, y: number, t: string, cls = 'sc-lbl', anchor = 'middle', size = fs * 0.6) =>
    `<text class="${cls}" x="${r2(x)}" y="${r2(y)}" font-size="${r2(size)}" text-anchor="${anchor}">${esc(t)}</text>`;
  const rect = (x0: number, x1: number, a0: number, a1: number, cls: string) =>
    `<rect class="${cls}" x="${r2(Math.min(x0, x1))}" y="${r2(Y(Math.max(a0, a1)))}" width="${r2(Math.abs(x1 - x0))}" height="${r2(Math.abs(a1 - a0))}"/>`;
  const clamp = (v: number) => Math.min(Math.max(v, 0), L);
  const cuts: SectionDrawing['cuts'] = [];
  const uid = `${cut.id}${design ? 'd' : 'e'}`.replace(/[^A-Za-z0-9]/g, '');

  /**
   * A fixture as seen looking the cut's way, from the object library (owner, Dec 18): its side when the section runs
   * out from its wall, its front (or back) when it runs along its wall. Placed by where its wall face lands.
   */
  const asSeen = (it: Item, wg: RoomGeom['walls'][number], cls: string): { svg: string; top: number } => {
    const e = libraryOf(it.type);
    const top = topOf(it);
    if (!e) return { svg: '', top };
    const o = xOf(toPlan(wg, 0, 0));
    const du = xOf(toPlan(wg, 1, 0)) - o;
    const dv = xOf(toPlan(wg, 0, 1)) - o;
    const k = { lb: cls, lb2: `${cls} sc-farln` };
    if (Math.abs(dv) >= Math.abs(du)) {
      // From the side: out from the wall runs across the section.
      const x = xOf(toPlan(wg, it.position + it.width / 2, 0));
      return { svg: `<g transform="matrix(${dv >= 0 ? 1 : -1} 0 0 1 ${r2(x)} ${r2(H)})">${restyle(e.side(it), k)}</g>`, top };
    }
    return { svg: `<g transform="matrix(${du >= 0 ? 1 : -1} 0 0 1 ${r2(o)} ${r2(H)})">${restyle(e.front(it, wg.length), k)}</g>`, top };
  };

  // Past the cut, farthest first so what's nearer covers it.
  const far: { depth: number; svg: string }[] = [];
  const facing = new Set<number>();
  for (const wg of g.walls) {
    if (wg.length <= 0 || wg.dirV.x * c.look.x + wg.dirV.y * c.look.y > -0.9) continue;
    // A pony wall (owner, Dec 25: "the sections are showing a full height wall but a line at the top of the pony
    // wall"): its side or end covers only up to its height, what's behind shows above it; a back wall runs on behind
    // the pony, above it, with no corner there.
    const pony = ponyOf(doc, walls[wg.index]!, H);
    const tall = pony?.side ? pony.h : H;
    const toL = pony && !pony.side && pony.offL > 0 ? pony.p.thickness : 0;
    const toR = pony && !pony.side && pony.extR > 0 ? pony.p.thickness : 0;
    const p0 = toPlan(wg, -toL, 0);
    const p1 = toPlan(wg, wg.length + toR, 0);
    const d = Math.min(depthOf(p0), depthOf(p1));
    if (d < 0.5) continue;
    const xa = xOf(p0);
    const xb = xOf(p1);
    const lo = clamp(Math.min(xa, xb));
    const hi = clamp(Math.max(xa, xb));
    if (hi - lo < 0.25) continue;
    facing.add(wg.index);
    const e = drawExisting(doc, walls[wg.index]!, H, { design, plates: true, mep: 'none', ponyBeside: false });
    for (const x of extras) if (x.wallId === walls[wg.index]!.id) e.svg += frontOf(x, H, wg.length);
    const id = `scc${uid}w${wg.index}`;
    // The wall's own start along the section (it may reach on behind a pony wall).
    const x0w = xOf(toPlan(wg, 0, 0));
    let w = `<clipPath id="${id}"><rect x="${r2(lo)}" y="${r2(Y(tall))}" width="${r2(hi - lo)}" height="${r2(tall)}"/></clipPath>`;
    w += `<g clip-path="url(#${id})">${rect(lo, hi, 0, tall, 'sc-cover')}<g class="ex-svg sc-beyond" transform="matrix(${xb >= xa ? 1 : -1} 0 0 1 ${r2(x0w)} 0)">${e.svg}</g></g>`;
    // Its corners, where another wall turns toward you: a pony wall's only as tall; none where a back wall runs on.
    const ends: [number, boolean][] = [[xa, toL > 0], [xb, toR > 0]];
    for (const [x, runsOn] of ends) if (!runsOn && x > 0.25 && x < L - 0.25) w += `<path class="sc-far" d="M${r2(x)} ${r2(Y(tall))}V${r2(H)}"/>`;
    if (pony?.side) w += `<path class="sc-far" d="M${r2(lo)} ${r2(Y(tall))}H${r2(hi)}"/>`;
    // Its cap and the glass on top, seen (Dec 27): the glass across a side seen flat, on the end's center end on.
    const pt = pony?.side ? ponyTopOf(doc, pony.p) : null;
    if (pt) {
      const endOn = walls[wg.index]!.id === pony!.p.end.id;
      if (pt.cap) {
        const o = endOn ? pt.cap.over : 0;
        w += rect(clamp(lo - o), clamp(hi + o), tall, pt.capTop, 'sc-cover sc-capf');
      }
      if (pt.glassTop) {
        const m = (lo + hi) / 2;
        w += endOn ? rect(m - PONY_GLASS / 2, m + PONY_GLASS / 2, pt.capTop, pt.glassTop, 'sc-glass') : rect(lo, hi, pt.capTop, pt.glassTop, 'sc-glass');
      }
    }
    far.push({ depth: d, svg: w });
  }
  for (const it of items) {
    const k = wallIdx.get(it.wallId)!;
    const wg = g.walls[k]!;
    const fixture = seenSide(it);
    if (!fixture && !isBulkhead(it)) continue;
    if (fixture && facing.has(k)) continue; // drawn with its wall
    const poly = fixture ? footprint(wg, it) : bulkheadPoly(it, wg);
    const ds = poly.map(depthOf);
    if (Math.max(...ds) <= 0.5) continue;
    const xs = poly.map(xOf);
    const lo = clamp(Math.min(...xs));
    const hi = clamp(Math.max(...xs));
    if (hi - lo < 0.25) continue;
    let svg: string;
    if (fixture) {
      // Seen from the side, cut or not (owner, Dec 18: "it may just be better to show the object's elevation view").
      const pr = asSeen(it, wg, 'sc-fx sc-farfx');
      // Named when it stands on the floor; what hangs on a wall is plain from its look and would crowd the wall.
      svg = pr.svg + (isFixture(it) ? T((lo + hi) / 2, Y(pr.top) - fs * 0.35, nameOf(it), 'sc-farl', 'middle', fs * 0.5) : '');
    } else svg = rect(lo, hi, it.elevation ?? 0, H, 'sc-cover sc-farbh');
    far.push({ depth: Math.max(0, Math.min(...ds)), svg });
  }
  far.sort((p, q) => q.depth - p.depth);
  let s = `<g class="sc-past">${far.map((f) => f.svg).join('')}</g>`;

  // The two walls it cuts, floor to ceiling, with an opening where it cuts a door or window.
  const heights: { at: number; label: string }[] = [{ at: H, label: 'Ceiling' }];
  const outer: number[] = [];
  const cutWall = (k: number, u: number, sAt: number, outward: number) => {
    const w = walls[k]!;
    const t = wallThickness(w);
    const x0 = X(sAt);
    const dir = flip ? -outward : outward;
    const x1 = x0 + dir * t;
    outer.push(x1);
    const open = items.find((it) => it.wallId === w.id && (it.type === 'door' || it.type === 'window') && u > it.position && u < it.position + it.width);
    // A pony wall stops at its height (Dec 25).
    const top = w.height && w.height > 0 && w.height < H ? w.height : H;
    if (top < H) heights.push({ at: top, label: 'Pony wall' });
    if (!open) {
      s += rect(x0, x1, 0, top, 'sc-cut');
      // Its cap and the glass on it, cut (Dec 27).
      const wp = top < H ? findPartition(doc, w.id) : null;
      const pt = wp ? ponyTopOf(doc, wp) : null;
      if (pt?.cap) s += rect(Math.min(x0, x1) - pt.cap.over, Math.max(x0, x1) + pt.cap.over, top, pt.capTop, 'sc-cut sc-cap');
      if (pt?.glassTop) {
        const m = (x0 + x1) / 2;
        s += rect(m - PONY_GLASS / 2, m + PONY_GLASS / 2, pt.capTop, pt.glassTop, 'sc-glass');
        heights.push({ at: pt.glassTop, label: 'Glass' });
      }
      return;
    }
    const head = Math.min(open.type === 'door' ? doorHead(open) : windowHead(open), H);
    const sill = open.type === 'door' ? 0 : windowSill(open);
    if (head < H) s += rect(x0, x1, head, H, 'sc-cut');
    if (sill > 0) s += rect(x0, x1, 0, sill, 'sc-cut');
    // The opening as a doorway from the side (owner, Dec 18): an outline the wall's thickness, no slab or trim.
    s += rect(x0, x1, sill, head, 'sc-jamb');
    // Its name in the room beside it.
    s += T(x0 - dir * fs * 0.3, Y(head) + fs * 0.9, open.type === 'door' ? 'Door' : 'Window', 'sc-sm', dir > 0 ? 'end' : 'start', fs * 0.6);
    heights.push({ at: head, label: open.type === 'door' ? 'Door head' : 'Window head' });
    if (sill > 0) heights.push({ at: sill, label: 'Sill' });
  };
  cutWall(c.wall, cut.at, 0, -1);
  cutWall(c.far, c.farAt, L, 1);

  // The floor and the ceiling, 4″ each, wall face to wall face outside (owner, Dec 18: "the ceiling should also have
  // a 4″ thickness for continuity around the cut").
  s += rect(Math.min(...outer), Math.max(...outer), -FLOOR_THICK, 0, 'sc-cut sc-slab');
  s += rect(Math.min(...outer), Math.max(...outer), H, H + CEILING_THICK, 'sc-cut sc-slab');

  const stops = new Set<number>([0, L]);
  // Bulkheads the cut runs under: cut, ceiling down to their bottom.
  for (const it of items.filter(isBulkhead)) {
    const wg = g.walls[wallIdx.get(it.wallId)!]!;
    for (const [a, b] of inside(c, bulkheadPoly(it, wg))) {
      const bottom = it.elevation ?? 0;
      s += rect(X(a), X(b), bottom, H, 'sc-cut sc-bh');
      const w = Math.abs(X(b) - X(a));
      s += T((X(a) + X(b)) / 2, Y(bottom) + fs * 0.85, w > fs * 6 ? `Bulkhead ${formatInches(bottom)} AFF` : formatInches(bottom), 'sc-sm', 'middle', fs * 0.6);
      heights.push({ at: bottom, label: 'Bulkhead' });
      cuts.push({ name: 'Bulkhead', from: a, to: b, top: H, bottom });
      stops.add(a).add(b);
    }
  }

  // Fixtures it crosses: drawn with the view past the cut; their edges go on the string under the floor.
  for (const it of items.filter(isFixture)) {
    const wg = g.walls[wallIdx.get(it.wallId)!]!;
    for (const [a, b] of inside(c, footprint(wg, it))) {
      cuts.push({ name: itemName(it), from: a, to: b, top: topOf(it) });
      stops.add(a).add(b);
    }
  }

  // Heights up the left: a tick, then what it is and the number on one line.
  const col = Math.min(...outer) - fs * 1.2;
  s += `<line class="sc-dim" x1="${r2(col)}" y1="${r2(Y(0))}" x2="${r2(col)}" y2="${r2(Y(H))}"/>`;
  let last = -Infinity;
  const seen = new Set<number>();
  for (const hh of heights.sort((p, q) => p.at - q.at)) {
    if (seen.has(hh.at)) continue;
    seen.add(hh.at);
    const ty = Math.max(hh.at, last + fs * 1.05);
    last = ty;
    s += `<line class="sc-dim" x1="${r2(col - fs * 0.25)}" y1="${r2(Y(hh.at))}" x2="${r2(col + fs * 0.25)}" y2="${r2(Y(hh.at))}"/>`;
    s += `<text class="sc-dimt" x="${r2(col - fs * 0.45)}" y="${r2(Y(ty) + fs * 0.25)}" font-size="${r2(fs * 0.7)}" text-anchor="end"><tspan class="sc-sm" font-size="${r2(fs * 0.5)}">${esc(hh.label)}  </tspan>${esc(formatInches(hh.at, { mark: false }))}</text>`;
  }
  // Along the cut, under the floor: each stretch, then the whole.
  const xs = [...stops].map(X).map((v) => Math.round(v * 16) / 16).sort((p, q) => p - q);
  const uniq = xs.filter((v, i) => i === 0 || v - xs[i - 1]! > 0.05);
  const y1 = Y(-FLOOR_THICK) + fs * 2;
  const y2 = Y(-FLOOR_THICK) + fs * 3.6;
  const tick = (x: number, y: number) => `<line class="sc-dim" x1="${r2(x - fs * 0.25)}" y1="${r2(y + fs * 0.25)}" x2="${r2(x + fs * 0.25)}" y2="${r2(y - fs * 0.25)}"/>`;
  if (uniq.length > 2) {
    s += `<line class="sc-dim" x1="${r2(uniq[0]!)}" y1="${r2(y1)}" x2="${r2(uniq[uniq.length - 1]!)}" y2="${r2(y1)}"/>`;
    uniq.forEach((x, i) => {
      s += tick(x, y1);
      const nx = uniq[i + 1];
      if (nx !== undefined && nx - x >= fs * 1.4) s += T((x + nx) / 2, y1 - fs * 0.3, formatInches(nx - x, { mark: false }), 'sc-dimt', 'middle', fs * 0.65);
    });
  }
  const lx = 0;
  s += `<line class="sc-dim" x1="${r2(lx)}" y1="${r2(y2)}" x2="${r2(lx + L)}" y2="${r2(y2)}"/>` + tick(lx, y2) + tick(lx + L, y2);
  s += T(lx + L / 2, y2 - fs * 0.3, formatInches(L, { mark: false }), 'sc-dimt', 'middle', fs * 0.75);
  // Which wall is which.
  const nm = (k: number) => `Wall ${k + 1}`;
  s += T(X(0), Y(H + CEILING_THICK) - fs * 0.6, nm(c.wall), 'sc-sm', 'middle', fs * 0.6);
  s += T(X(L), Y(H + CEILING_THICK) - fs * 0.6, nm(c.far), 'sc-sm', 'middle', fs * 0.6);

  const left = fs * 9.5;
  const pad = fs * 2;
  const x0 = Math.min(...outer);
  const vb = `${r2(x0 - left)} ${r2(-CEILING_THICK - fs * 2)} ${r2(Math.max(...outer) - x0 + left + pad)} ${r2(H + FLOOR_THICK + CEILING_THICK + fs * 2 + fs * 4.6)}`;
  return { vb, svg: s, cuts };
}

/** How far a cut line comes into the room past the wall at each end (owner, Dec 18). */
export const SECTION_STUB = 6;

/** On the plan: the cut line at each end, and a letter at each end with an arrow the way it looks. */
export function sectionMarks(room: RoomGeom, walls: Wall[], list: SectionCut[], fs: number, activeId?: string | null, ends?: Pt[]): string {
  let s = '';
  for (const cut of list) {
    const c = cutLine(room, walls, cut);
    if (!c) continue;
    const d = { x: (c.b.x - c.a.x) / c.length, y: (c.b.y - c.a.y) / c.length };
    const ta = wallThickness(walls[c.wall]!) + fs * 1.1;
    const tb = wallThickness(walls[c.far]!) + fs * 1.1;
    const A = { x: c.a.x - d.x * ta, y: c.a.y - d.y * ta };
    const B = { x: c.b.x + d.x * tb, y: c.b.y + d.y * tb };
    const r = fs * 0.55;
    ends?.push(A, B);
    const end = (p: Pt) => {
      const tip = { x: p.x + c.look.x * r * 2.2, y: p.y + c.look.y * r * 2.2 };
      const side = { x: -c.look.y * r * 0.75, y: c.look.x * r * 0.75 };
      const base = { x: p.x + c.look.x * r * 0.9, y: p.y + c.look.y * r * 0.9 };
      return `<polygon class="sec-arrow" points="${r2(tip.x)},${r2(tip.y)} ${r2(base.x + side.x)},${r2(base.y + side.y)} ${r2(base.x - side.x)},${r2(base.y - side.y)}"/><circle class="sec-bub" cx="${r2(p.x)}" cy="${r2(p.y)}" r="${r2(r)}"/><text class="sec-t" x="${r2(p.x)}" y="${r2(p.y)}" font-size="${r2(r * 1.15)}" text-anchor="middle" dominant-baseline="central">${esc(cut.name)}</text>`;
    };
    // Just through the wall at each end, stopping 6″ inside the room (owner, Dec 18: "one can infer where it goes
    // through"); a short cut runs all the way.
    const tip = Math.min(SECTION_STUB, c.length / 2);
    const a2 = { x: c.a.x + d.x * tip, y: c.a.y + d.y * tip };
    const b2 = { x: c.b.x - d.x * tip, y: c.b.y - d.y * tip };
    const line = `M${r2(A.x)} ${r2(A.y)}L${r2(a2.x)} ${r2(a2.y)}M${r2(b2.x)} ${r2(b2.y)}L${r2(B.x)} ${r2(B.y)}`;
    s += `<g class="sec${activeId === cut.id ? ' on' : ''}" data-sec="${esc(cut.id)}"><path class="sec-hit" d="${line}" stroke-width="${r2(fs * 1.2)}"/><path class="sec-line" d="${line}"/>${end(A)}${end(B)}</g>`;
  }
  return s;
}

/** Things that hang on a wall, drawn past the cut from the side as well as from the front. */
const HUNG = new Set(['mirror', 'medicine-cabinet', 'vanity-light', 'sconce', 'storage-cabinet']);

/** One of the vanity builder's things, from the front, on its wall's drawing (inches along the wall, AFF). */
export function frontOf(it: Item, H: number, wallLength: number): string {
  const e = libraryOf(it.type);
  return e ? `<g transform="translate(0 ${r2(H)})">${restyle(e.front(it, wallLength), { lb: 'ex-fx', lb2: 'ex-ln' })}</g>` : '';
}
