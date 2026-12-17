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
import { doorHead, EXISTING, windowHead, windowSill } from './elevation';
import { toLocal, toPlan, type Pt, type RoomGeom } from './geometry';
import { bulkheadPoly, isBulkhead } from './bulkheads';
import { isFixture, itemName } from './items';
import { geometry, roomWalls, wallThickness } from './room';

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

/** The section, looking the cut's way: x across the cut as you'd see it, y down from the ceiling. */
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
  const fs = Math.max(L, H) / 26;
  const shown = (it: Item) => (design ? it.status !== 'remove' : it.status !== 'new');
  const wallIdx = new Map(walls.map((w, i) => [w.id, i]));
  const items = doc.items.filter((it) => shown(it) && wallIdx.has(it.wallId));
  const T = (x: number, y: number, t: string, cls = 'sc-lbl', anchor = 'middle', size = fs * 0.6) =>
    `<text class="${cls}" x="${r2(x)}" y="${r2(y)}" font-size="${r2(size)}" text-anchor="${anchor}">${esc(t)}</text>`;
  const rect = (x0: number, x1: number, a0: number, a1: number, cls: string) =>
    `<rect class="${cls}" x="${r2(Math.min(x0, x1))}" y="${r2(Y(Math.max(a0, a1)))}" width="${r2(Math.abs(x1 - x0))}" height="${r2(Math.abs(a1 - a0))}"/>`;
  const cuts: SectionDrawing['cuts'] = [];
  let s = `<defs><pattern id="scHatch" width="${r2(fs * 0.6)}" height="${r2(fs * 0.6)}" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path class="sc-hatchln" d="M0 0V${r2(fs * 0.6)}"/></pattern></defs>`;

  // The two walls it cuts, floor to ceiling, with an opening where it cuts a door or window.
  const heights: { at: number; label: string }[] = [{ at: H, label: 'Ceiling' }];
  const cutWall = (k: number, u: number, sAt: number, outward: number) => {
    const w = walls[k]!;
    const t = wallThickness(w);
    const x0 = X(sAt);
    const x1 = X(sAt) + (flip ? -outward : outward) * t;
    const top = H + fs * 0.8;
    const open = items.find((it) => it.wallId === w.id && (it.type === 'door' || it.type === 'window') && u > it.position && u < it.position + it.width);
    if (!open) {
      s += rect(x0, x1, -fs * 0.4, top, 'sc-cut');
      return;
    }
    const head = open.type === 'door' ? doorHead(open) : windowHead(open);
    const sill = open.type === 'door' ? 0 : windowSill(open);
    s += rect(x0, x1, head, top, 'sc-cut');
    if (sill > 0) s += rect(x0, x1, -fs * 0.4, sill, 'sc-cut');
    else s += rect(x0, x1, -fs * 0.4, 0, 'sc-cut');
    s += T((x0 + x1) / 2, Y(head) + fs * 0.9, open.type === 'door' ? 'Door' : 'Window', 'sc-sm', 'middle', fs * 0.6);
    heights.push({ at: head, label: open.type === 'door' ? 'Door head' : 'Window head' });
    if (sill > 0) heights.push({ at: sill, label: 'Sill' });
  };
  cutWall(c.wall, cut.at, 0, -1);
  cutWall(c.far, c.farAt, L, 1);

  // Floor and ceiling.
  s += `<path class="sc-floor" d="M${r2(Math.min(X(0), X(L)))} ${r2(Y(0))}H${r2(Math.max(X(0), X(L)))}"/>`;
  s += `<path class="sc-ceil" d="M${r2(Math.min(X(0), X(L)))} ${r2(Y(H))}H${r2(Math.max(X(0), X(L)))}"/>`;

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

  // Fixtures it crosses: their side, at their height.
  for (const it of items.filter(isFixture)) {
    const wg = g.walls[wallIdx.get(it.wallId)!]!;
    for (const [a, b] of inside(c, footprint(wg, it))) {
      const x0 = X(a);
      const x1 = X(b);
      const name = itemName(it);
      let top = 6;
      if (it.type === 'vanity') {
        top = it.height ?? EXISTING.vanityTop;
        s += rect(x0, x1, 4, top - 1.5, 'sc-fx') + rect(x0, x1, top - 1.5, top, 'sc-fx');
      } else if (it.type === 'tub') {
        top = it.height ?? EXISTING.tubRim;
        s += rect(x0, x1, 0, top, 'sc-fx');
      } else if (it.type === 'shower') {
        top = 4;
        s += rect(x0, x1, 0, top, 'sc-fx');
      } else if (it.type === 'toilet') {
        // The tank against its wall, the bowl and seat out from it.
        const pa = toLocal(wg, { x: c.a.x + (c.b.x - c.a.x) * (a / L), y: c.a.y + (c.b.y - c.a.y) * (a / L) }).y;
        const pb = toLocal(wg, { x: c.a.x + (c.b.x - c.a.x) * (b / L), y: c.a.y + (c.b.y - c.a.y) * (b / L) }).y;
        const tankEnd = 9;
        const sAtV = (v: number) => a + ((b - a) * (v - pa)) / (pb - pa || 1);
        top = EXISTING.toiletTank;
        if (Math.abs(pb - pa) > 1 && Math.min(pa, pb) < tankEnd) {
          const st = X(Math.min(Math.max(sAtV(tankEnd), a), b));
          const wallSide = pa < pb ? x0 : x1;
          s += rect(wallSide, st, EXISTING.toiletSeat + 1.8, EXISTING.toiletTank, 'sc-fx');
          s += rect(x0, x1, 0, EXISTING.toiletSeat, 'sc-fx');
        } else {
          s += rect(x0, x1, 0, EXISTING.toiletSeat, 'sc-fx');
          top = EXISTING.toiletSeat;
        }
      }
      s += T((x0 + x1) / 2, Y(top) - fs * 0.4, name, 'sc-lbl', 'middle', fs * 0.7);
      cuts.push({ name, from: a, to: b, top });
      stops.add(a).add(b);
    }
  }

  // Heights up the left: a tick, the number, what it is.
  const col = Math.min(X(0), X(L)) - fs * 2.2;
  s += `<line class="sc-dim" x1="${r2(col)}" y1="${r2(Y(0))}" x2="${r2(col)}" y2="${r2(Y(H))}"/>`;
  let last = -Infinity;
  const seen = new Set<string>();
  for (const hh of heights.sort((p, q) => p.at - q.at)) {
    const key = `${hh.at}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const ty = Math.max(hh.at, last + fs * 1.4);
    last = ty;
    s += `<line class="sc-dim" x1="${r2(col - fs * 0.25)}" y1="${r2(Y(hh.at))}" x2="${r2(col + fs * 0.25)}" y2="${r2(Y(hh.at))}"/>`;
    s += T(col - fs * 0.45, Y(ty) + fs * 0.2, formatInches(hh.at, { mark: false }), 'sc-dimt', 'end', fs * 0.75);
    s += T(col - fs * 0.45, Y(ty) + fs * 1.0, hh.label, 'sc-sm', 'end', fs * 0.5);
  }
  // Along the cut, under the floor: each stretch, then the whole.
  const xs = [...stops].map(X).map((v) => Math.round(v * 16) / 16).sort((p, q) => p - q);
  const uniq = xs.filter((v, i) => i === 0 || v - xs[i - 1]! > 0.05);
  const y1 = Y(0) + fs * 2;
  const y2 = Y(0) + fs * 3.6;
  const tick = (x: number, y: number) => `<line class="sc-dim" x1="${r2(x - fs * 0.25)}" y1="${r2(y + fs * 0.25)}" x2="${r2(x + fs * 0.25)}" y2="${r2(y - fs * 0.25)}"/>`;
  if (uniq.length > 2) {
    s += `<line class="sc-dim" x1="${r2(uniq[0]!)}" y1="${r2(y1)}" x2="${r2(uniq[uniq.length - 1]!)}" y2="${r2(y1)}"/>`;
    uniq.forEach((x, i) => {
      s += tick(x, y1);
      const nx = uniq[i + 1];
      if (nx !== undefined && nx - x >= fs * 1.4) s += T((x + nx) / 2, y1 - fs * 0.3, formatInches(nx - x, { mark: false }), 'sc-dimt', 'middle', fs * 0.65);
    });
  }
  const lx = Math.min(X(0), X(L));
  s += `<line class="sc-dim" x1="${r2(lx)}" y1="${r2(y2)}" x2="${r2(lx + L)}" y2="${r2(y2)}"/>` + tick(lx, y2) + tick(lx + L, y2);
  s += T(lx + L / 2, y2 - fs * 0.3, formatInches(L, { mark: false }), 'sc-dimt', 'middle', fs * 0.75);
  // Which wall is which.
  const nm = (k: number) => `Wall ${k + 1}`;
  s += T(X(0) + (flip ? fs * 0.3 : -fs * 0.3), Y(H) - fs * 1.4, nm(c.wall), 'sc-sm', flip ? 'start' : 'end', fs * 0.6);
  s += T(X(L) + (flip ? -fs * 0.3 : fs * 0.3), Y(H) - fs * 1.4, nm(c.far), 'sc-sm', flip ? 'end' : 'start', fs * 0.6);

  const left = fs * 7;
  const pad = fs * 2;
  const vb = `${r2(lx - left)} ${r2(-fs * 2.6)} ${r2(L + left + pad)} ${r2(H + fs * 2.6 + fs * 4.6)}`;
  return { vb, svg: s, cuts };
}

/** On the plan: the cut line, and a letter at each end with an arrow the way it looks. */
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
    const line = `M${r2(A.x)} ${r2(A.y)}L${r2(B.x)} ${r2(B.y)}`;
    s += `<g class="sec${activeId === cut.id ? ' on' : ''}" data-sec="${esc(cut.id)}"><path class="sec-hit" d="${line}" stroke-width="${r2(fs * 1.2)}"/><path class="sec-line" d="${line}"/>${end(A)}${end(B)}</g>`;
  }
  return s;
}
