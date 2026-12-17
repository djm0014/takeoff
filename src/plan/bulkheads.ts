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
import { toLocal, toPlan, type Pt, type RoomGeom } from './geometry';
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

/** Keep the part of a polygon where f(p) >= 0 (f linear). */
function clip(poly: Pt[], f: (p: Pt) => number): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]!;
    const b = poly[(i + 1) % poly.length]!;
    const fa = f(a);
    const fb = f(b);
    if (fa >= 0) out.push(a);
    if (fa >= 0 !== fb >= 0) {
      const t = fa / (fa - fb);
      out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
    }
  }
  return out;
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

/** Every bulkhead that meets wall `k` (within 1″ of its face): on its own wall, at its ends, at the far wall. */
export function bulkheadsMeeting(room: RoomGeom, walls: Wall[], items: Item[], k: number, design: boolean): BulkheadOn[] {
  const target = room.walls[k];
  if (!target || !room.closed) return [];
  const idx = new Map(walls.map((w, i) => [w.id, i]));
  const out: BulkheadOn[] = [];
  for (const it of items) {
    if (!isBulkhead(it) || !shown(it, design)) continue;
    const i = idx.get(it.wallId);
    const wg = i === undefined ? undefined : room.walls[i];
    if (!wg || !(it.width > 0) || !(it.depth > 0)) continue;
    const u0 = it.position;
    const u1 = it.position + it.width;
    const corners = [toPlan(wg, u0, 0), toPlan(wg, u1, 0), toPlan(wg, u1, it.depth), toPlan(wg, u0, it.depth)].map((p) => toLocal(target, p));
    const band = clip(clip(corners, (p) => p.y + 1), (p) => 1 - p.y);
    if (band.length < 2) continue;
    const xs = band.map((p) => p.x);
    const a = Math.max(0, Math.min(...xs));
    const b = Math.min(target.length, Math.max(...xs));
    if (b - a < 0.25) continue;
    out.push({ item: it, a: Math.round(a * 16) / 16, b: Math.round(b * 16) / 16, bottom: it.elevation ?? 0, own: i === k });
  }
  return out;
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
export function drawBulkheads(list: BulkheadOn[], H: number, fs: number, demo = false): string {
  let s = '';
  for (const bk of list) {
    const top = 0;
    const bot = H - bk.bottom;
    if (bot <= top + 0.1) continue;
    const out = demo && bk.item.status === 'remove' ? ' out' : '';
    const w = bk.b - bk.a;
    s += `<rect class="bh${out}" x="${r2(bk.a)}" y="${r2(top)}" width="${r2(w)}" height="${r2(bot - top)}"/>`;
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
