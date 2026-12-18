/**
 * Bulkheads (owner, Dec 17: "the basement bathroom ... has a bulkhead/soffit ... ceiling height drops a good bit in
 * front of the vanity"). A box along the ceiling, always tied to a wall: "they are rectangles along the wall.
 * sometimes a rectangular beam bulkhead will run across the ceiling". Measured "from the finished floor to the bottom
 * of the bulkhead".
 *
 * Stored like any plan item: `position` from the wall's left corner, `width` along the wall, `depth` out from the
 * wall, `elevation` = bottom AFF. Wall to wall either way (owner, Dec 17: "similar to the shower and tub that fits
 * between walls"): `props.full` runs it the wall's full length, `props.across` out to the far wall; both are worked
 * out again from the room whenever the plan draws (`fitBulkheads`), so a wall that changes carries it along.
 *
 * Drawn dashed on the plan (owner: "a plain dashed line will work ... no need for coloring"), and where it meets a
 * wall on that wall's elevations: the ceiling steps down over it ("a line can indicate it elsewhere"). Every view
 * but Framing ("it will probably have its own framing anyway").
 */
import type { Id, Item, JobDoc, Wall } from '../data/model';
import { formatInches } from '../lib/inches';
import type { Check } from './checks';
import { doorHead, windowHead } from './elevation';
import { pointInPolygon, toLocal, toPlan, type Pt, type RoomGeom, type WallGeom } from './geometry';
import { casingShown } from './items';
import { isPoint, pointInfo, pointName } from './points';
import { geometry, roomWalls } from './room';

export const isBulkhead = (it: Item): boolean => it.type === 'bulkhead';

/** Headroom under a beam or duct (about 6′4″; on the owner's code check list to confirm). */
export const BULKHEAD_MIN = 76;
/** A new bulkhead: a foot down from the ceiling, 24″ out. */
export const BULKHEAD_DROP = 12;
export const BULKHEAD_OUT = 24;

/** How far out from a wall to the room's far side, across [u0, u1] (the nearest wall in front of any of it). */
export function farWall(room: RoomGeom, wallIndex: number, u0: number, u1: number): number | null {
  const w = room.walls[wallIndex];
  if (!w || !room.closed) return null;
  const a0 = Math.max(0, Math.min(u0, u1));
  const a1 = Math.min(w.length, Math.max(u0, u1));
  if (a1 - a0 < 0.1) return null;
  const inset = Math.min(0.5, (a1 - a0) / 4);
  let best = Infinity;
  for (const u of [a0 + inset, (a0 + a1) / 2, a1 - inset]) {
    for (const o of room.walls) {
      if (o.index === wallIndex || o.length <= 0) continue;
      const a = toLocal(w, o.start);
      const b = toLocal(w, o.end);
      if ((a.x - u) * (b.x - u) > 0 || Math.abs(b.x - a.x) < 1e-9) continue;
      const y = a.y + ((u - a.x) * (b.y - a.y)) / (b.x - a.x);
      if (y > 0.5) best = Math.min(best, y);
    }
  }
  return Number.isFinite(best) ? Math.round(best * 16) / 16 : null;
}

/** Full length and To the far wall, worked out again from the room. True if anything changed. */
export function fitBulkheads(doc: JobDoc, roomId: Id): boolean {
  const ws = roomWalls(doc, roomId);
  const list = doc.items.filter((it) => isBulkhead(it) && (it.props.full || it.props.across));
  if (!list.length) return false;
  let g: RoomGeom;
  try {
    g = geometry(doc, roomId);
  } catch {
    return false;
  }
  let changed = false;
  for (const it of list) {
    const i = ws.findIndex((w) => w.id === it.wallId);
    if (i < 0) continue;
    if (shapeOf(it)) continue;
    if (it.props.full && (it.position !== 0 || it.width !== ws[i]!.length)) {
      it.position = 0;
      it.width = ws[i]!.length;
      changed = true;
    }
    if (it.props.across) {
      const d = farWall(g, i, it.position, it.position + it.width);
      if (d !== null && Math.abs(d - it.depth) > 1 / 32) {
        it.depth = d;
        changed = true;
      }
    }
  }
  return changed;
}

/** Where a bulkhead meets a wall: along it from the left corner, and its bottom AFF. */
export interface BulkheadOn {
  item: Item;
  a: number;
  b: number;
  bottom: number;
  /** The wall it's tied to (its long face), else an end or the far wall (its profile). */
  own: boolean;
}

/** In the design (what stays and what's new), or as found (what's there now, coming out or not). */
const shown = (it: Item, design: boolean) => (design ? it.status !== 'remove' : it.status !== 'new');

/** A bulkhead's outline on the plan: its own outline (owner, Dec 17), else its rectangle off its wall. */
export function bulkheadPoly(it: Item, wg: WallGeom): Pt[] {
  const sh = shapeOf(it);
  if (sh) return sh.map(([du, v]) => toPlan(wg, it.position + du, v));
  const u0 = it.position;
  const u1 = it.position + it.width;
  return [toPlan(wg, u0, 0), toPlan(wg, u1, 0), toPlan(wg, u1, it.depth), toPlan(wg, u0, it.depth)];
}

/** An outline drawn by tapping corners: [along its wall from `position`, out from the wall] at each corner. */
export function shapeOf(it: Item): [number, number][] | null {
  const sh = it.props.shape;
  return Array.isArray(sh) && sh.length >= 3 ? (sh as [number, number][]) : null;
}

/**
 * Every bulkhead that meets wall `k`: each side of its outline lying along the wall's face (within 1″) is where the
 * ceiling steps down on that wall. Its own wall along its length, an end wall its depth, the far wall across.
 */
export function bulkheadsMeeting(room: RoomGeom, walls: Wall[], items: Item[], k: number, design: boolean): BulkheadOn[] {
  const target = room.walls[k];
  if (!target || !room.closed) return [];
  const idx = new Map(walls.map((w, i) => [w.id, i]));
  const out: BulkheadOn[] = [];
  for (const it of items) {
    if (!isBulkhead(it) || !shown(it, design)) continue;
    const i = idx.get(it.wallId);
    const wg = i === undefined ? undefined : room.walls[i];
    if (!wg) continue;
    if (!shapeOf(it) && (!(it.width > 0) || !(it.depth > 0))) continue;
    const poly = bulkheadPoly(it, wg).map((p) => toLocal(target, p));
    const runs: [number, number][] = [];
    poly.forEach((a, j) => {
      const b = poly[(j + 1) % poly.length]!;
      if (Math.abs(a.y) > 1 || Math.abs(b.y) > 1) return;
      const x0 = Math.max(0, Math.min(a.x, b.x));
      const x1 = Math.min(target.length, Math.max(a.x, b.x));
      if (x1 - x0 >= 0.25) runs.push([x0, x1]);
    });
    runs.sort((p, q) => p[0] - q[0]);
    const merged: [number, number][] = [];
    for (const r of runs) {
      const last = merged[merged.length - 1];
      if (last && r[0] <= last[1] + 0.01) last[1] = Math.max(last[1], r[1]);
      else merged.push([r[0], r[1]]);
    }
    for (const [a, b] of merged) out.push({ item: it, a: Math.round(a * 16) / 16, b: Math.round(b * 16) / 16, bottom: it.elevation ?? 0, own: i === k });
  }
  return out;
}

/* ----- drawing an outline by tapping its corners (owner, Dec 17) ----- */

/** The next corner, held square: straight along the room's first wall or straight across it from the last corner. */
export function squareFrom(prev: Pt, p: Pt, U: Pt, V: Pt): { q: Pt; axis: Pt } {
  const d = { x: p.x - prev.x, y: p.y - prev.y };
  const du = d.x * U.x + d.y * U.y;
  const dv = d.x * V.x + d.y * V.y;
  const [axis, t] = Math.abs(du) >= Math.abs(dv) ? [U, du] : [V, dv];
  return { q: { x: prev.x + axis.x * t, y: prev.y + axis.y * t }, axis };
}

/**
 * Close an outline: if the last corner isn't square with the first, the corner that makes it square goes in
 * between (an L closes itself). Corners on a straight run are dropped. Null if it doesn't make a shape.
 */
export function closeOutline(pts: Pt[], U: Pt, V: Pt): Pt[] | null {
  const out = pts.map((p) => ({ ...p }));
  if (out.length < 2) return null;
  const a = out[out.length - 1]!;
  const f = out[0]!;
  const d = { x: f.x - a.x, y: f.y - a.y };
  const du = d.x * U.x + d.y * U.y;
  const dv = d.x * V.x + d.y * V.y;
  if (Math.abs(du) > 0.05 && Math.abs(dv) > 0.05) {
    // Keep turning: the side before ran along one way, this one goes the other first.
    const pb = out[out.length - 2]!;
    const lastAlongU = Math.abs((a.x - pb.x) * U.x + (a.y - pb.y) * U.y) > Math.abs((a.x - pb.x) * V.x + (a.y - pb.y) * V.y);
    out.push(lastAlongU ? { x: a.x + V.x * dv, y: a.y + V.y * dv } : { x: a.x + U.x * du, y: a.y + U.y * du });
  }
  // Drop repeats and corners in a straight line.
  const clean: Pt[] = [];
  for (const p of out) if (!clean.length || Math.hypot(p.x - clean[clean.length - 1]!.x, p.y - clean[clean.length - 1]!.y) > 0.05) clean.push(p);
  if (clean.length > 1 && Math.hypot(clean[0]!.x - clean[clean.length - 1]!.x, clean[0]!.y - clean[clean.length - 1]!.y) <= 0.05) clean.pop();
  let changed = true;
  while (changed && clean.length >= 3) {
    changed = false;
    for (let i = 0; i < clean.length; i++) {
      const p0 = clean[(i - 1 + clean.length) % clean.length]!;
      const p1 = clean[i]!;
      const p2 = clean[(i + 1) % clean.length]!;
      if (Math.abs((p1.x - p0.x) * (p2.y - p1.y) - (p1.y - p0.y) * (p2.x - p1.x)) < 0.01) {
        clean.splice(i, 1);
        changed = true;
        break;
      }
    }
  }
  if (clean.length < 3) return null;
  let area = 0;
  clean.forEach((p, i) => {
    const q = clean[(i + 1) % clean.length]!;
    area += p.x * q.y - q.x * p.y;
  });
  return Math.abs(area) / 2 >= 4 ? clean : null;
}

/**
 * An outline drawn on the plan, kept on a wall so it follows that wall: the wall with the longest side of the outline
 * along its face, else the nearest to the first corner. Corners in that wall's frame, from its left-most corner.
 */
export function outlineOnWall(room: RoomGeom, pts: Pt[]): { wall: number; position: number; width: number; depth: number; shape: [number, number][] } {
  let wall = -1;
  let best = 0;
  for (const w of room.walls) {
    if (w.length <= 0) continue;
    const loc = pts.map((p) => toLocal(w, p));
    let run = 0;
    loc.forEach((a, j) => {
      const b = loc[(j + 1) % loc.length]!;
      if (Math.abs(a.y) <= 1 && Math.abs(b.y) <= 1) run += Math.max(0, Math.min(w.length, Math.max(a.x, b.x)) - Math.max(0, Math.min(a.x, b.x)));
    });
    if (run > best + 0.01) {
      best = run;
      wall = w.index;
    }
  }
  if (wall < 0) {
    let bd = Infinity;
    for (const w of room.walls) {
      const l = toLocal(w, pts[0]!);
      const d = Math.hypot(l.x - Math.min(Math.max(l.x, 0), w.length), l.y);
      if (w.length > 0 && d < bd) {
        bd = d;
        wall = w.index;
      }
    }
  }
  const w = room.walls[wall]!;
  const r16 = (v: number) => Math.round(v * 16) / 16;
  const loc = pts.map((p) => toLocal(w, p)).map((p) => ({ x: r16(p.x), y: r16(Math.abs(p.y) < 0.02 ? 0 : p.y) }));
  const x0 = Math.min(...loc.map((p) => p.x));
  const x1 = Math.max(...loc.map((p) => p.x));
  const y1 = Math.max(...loc.map((p) => p.y));
  return { wall, position: x0, width: r16(x1 - x0), depth: r16(y1), shape: loc.map((p) => [r16(p.x - x0), p.y]) };
}

/** A spot inside an outline for its label: the middle if that's inside, else the middle of its biggest part. */
export function labelSpot(poly: Pt[]): Pt {
  const xs = poly.map((p) => p.x);
  const ys = poly.map((p) => p.y);
  const c = { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2 };
  if (pointInPolygon(c, poly)) return c;
  let bestP = poly[0]!;
  let bestD = -1;
  const n = 12;
  for (let i = 1; i < n; i++)
    for (let j = 1; j < n; j++) {
      const q = { x: Math.min(...xs) + ((Math.max(...xs) - Math.min(...xs)) * i) / n, y: Math.min(...ys) + ((Math.max(...ys) - Math.min(...ys)) * j) / n };
      if (!pointInPolygon(q, poly)) continue;
      let d = Infinity;
      poly.forEach((a, k) => {
        const b = poly[(k + 1) % poly.length]!;
        const ab = { x: b.x - a.x, y: b.y - a.y };
        const L2 = ab.x * ab.x + ab.y * ab.y || 1;
        const t = Math.max(0, Math.min(1, ((q.x - a.x) * ab.x + (q.y - a.y) * ab.y) / L2));
        d = Math.min(d, Math.hypot(q.x - a.x - ab.x * t, q.y - a.y - ab.y * t));
      });
      if (d > bestD) {
        bestD = d;
        bestP = q;
      }
    }
  return bestP;
}

/** The same, from the job record: for the wall screens and the sheets. */
export function bulkheadsOn(doc: JobDoc, wall: Wall, design: boolean): BulkheadOn[] {
  if (!doc.items.some(isBulkhead)) return [];
  const ws = roomWalls(doc, wall.roomId);
  let g: RoomGeom;
  try {
    g = geometry(doc, wall.roomId);
  } catch {
    return [];
  }
  return bulkheadsMeeting(g, ws, doc.items, ws.findIndex((w) => w.id === wall.id), design);
}

const r2 = (v: number) => Math.round(v * 100) / 100;

/**
 * On a wall's elevation (y down from the ceiling line at 0, the floor at H): the ceiling stepping down over each
 * bulkhead, its bottom AFF written in it. Coming out (Demo): dashed.
 */
export function drawBulkheads(list: BulkheadOn[], H: number, fs: number, demo = false, face?: (bk: BulkheadOn) => string): string {
  let s = '';
  for (const bk of list) {
    const top = 0;
    const bot = H - bk.bottom;
    if (bot <= top + 0.1) continue;
    const out = demo && bk.item.status === 'remove' ? ' out' : '';
    const w = bk.b - bk.a;
    s += `<rect class="bh${out}" x="${r2(bk.a)}" y="${r2(top)}" width="${r2(w)}" height="${r2(bot - top)}"/>`;
    // What's on its face (the tile wrapping it, Dec 18), under its label.
    if (face) s += face(bk);
    const words = w > fs * 7 ? `Bulkhead ${formatInches(bk.bottom)} AFF` : formatInches(bk.bottom);
    const size = Math.min(fs * 0.6, (bot - top) * 0.6);
    if (w > fs * 1.6 && size > fs * 0.3) s += `<text class="bh-l" x="${r2(bk.a + w / 2)}" y="${r2((top + bot) / 2 + size * 0.35)}" font-size="${r2(size)}" text-anchor="middle">${words}</text>`;
  }
  return s;
}

/** What reaches higher than a bulkhead's bottom on a wall: its name and its top AFF, along [x0, x1]. */
function tops(items: Item[], wallId: Id): { it: Item; name: string; top: number; x0: number; x1: number }[] {
  const out: { it: Item; name: string; top: number; x0: number; x1: number }[] = [];
  for (const it of items) {
    if (it.wallId !== wallId || it.status === 'remove') continue;
    const x0 = it.position;
    const x1 = it.position + it.width;
    if (isPoint(it)) {
      if (pointInfo(it).place !== 'wall') continue;
      out.push({ it, name: pointName(it), top: it.elevation ?? 0, x0, x1: x0 });
    } else if (it.type === 'door') {
      const c = casingShown(it);
      out.push({ it, name: c > 0 ? 'Door casing' : 'Door head', top: doorHead(it) + c, x0: x0 - c, x1: x1 + c });
    } else if (it.type === 'window') out.push({ it, name: 'Window', top: windowHead(it), x0, x1 });
    else if (it.type === 'mirror' || it.type === 'medicine-cabinet')
      out.push({ it, name: it.type === 'mirror' ? 'Mirror' : 'Medicine cabinet', top: (it.elevation ?? 40) + (it.height ?? 30), x0, x1 });
    else if (it.type === 'accessory') out.push({ it, name: 'Accessory', top: it.elevation ?? 0, x0, x1 });
  }
  return out;
}

/**
 * The plan's bulkhead checks (owner, Dec 17: "include the checks that you mentioned"): anything on a wall under a
 * bulkhead reaching higher than its bottom (door head, window, mirror, a light box, the shower head), and the
 * headroom under it.
 */
export function bulkheadChecks(room: RoomGeom, walls: Wall[], items: Item[]): Check[] {
  const out: Check[] = [];
  const list = items.filter((it) => isBulkhead(it) && it.status !== 'remove');
  if (!list.length || !room.closed) return out;
  const fmt = (v: number) => formatInches(v);
  const idx = new Map(walls.map((w, i) => [w.id, i]));
  for (const it of list) {
    const k = idx.get(it.wallId);
    if (k === undefined) continue;
    const b = it.elevation ?? 0;
    if (b < BULKHEAD_MIN - 1e-6) out.push({ level: 'warn', text: `Bulkhead (wall ${k + 1}) is ${fmt(b)} AFF: under ${fmt(BULKHEAD_MIN)} headroom.`, itemIds: [it.id] });
  }
  walls.forEach((w, k) => {
    const meet = bulkheadsMeeting(room, walls, items, k, true);
    if (!meet.length) return;
    for (const t of tops(items, w.id)) {
      for (const bk of meet) {
        const hits = t.x1 > t.x0 ? t.x0 < bk.b - 0.25 && t.x1 > bk.a + 0.25 : t.x0 > bk.a && t.x0 < bk.b;
        if (!hits || t.top <= bk.bottom + 1e-6) continue;
        out.push({
          level: 'bad',
          text: `${t.name} (wall ${k + 1}) at ${fmt(t.top)} runs into the bulkhead: its bottom is ${fmt(bk.bottom)} AFF.`,
          itemIds: [t.it.id, bk.item.id],
        });
        break;
      }
    }
  });
  return out;
}

/** The vanity wall's own things (mirror, light bars, sconces), from the vanity tab's layout: [name, left, right, top]. */
export function vanityBulkheadChecks(meet: BulkheadOn[], things: [string, number, number, number][]): string[] {
  const out: string[] = [];
  for (const [name, x0, x1, top] of things) {
    const bk = meet.find((m) => x0 < m.b - 0.25 && x1 > m.a + 0.25 && top > m.bottom + 1e-6);
    if (bk) out.push(`${name} top at ${formatInches(top)} runs into the bulkhead: its bottom is ${formatInches(bk.bottom)} AFF.`);
  }
  return out;
}
