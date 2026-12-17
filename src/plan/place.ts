/**
 * Where a new item goes (UX review, Dec 2, 2026): the first open spot, not on
 * top of what's already there. New fixtures used to land in the same place on
 * wall 1 and showed red overlap checks before anything was wrong.
 *
 * Tries the chosen wall first, then the others in order: tight to the left
 * corner (a toilet's centerline 15″ off it), then along the wall every 2″.
 * A spot is open when the item doesn't overlap anything on its wall and the
 * floor plan's checks find no overlap, nothing run into a wall and nothing run
 * past an end. Mirrors and medicine cabinets hang over things, so they stay
 * where they were put.
 */
import type { Id, Item, JobDoc } from '../data/model';
import { runChecks } from './checks';
import { isWallHung } from './items';
import { fitBulkheads } from './bulkheads';
import { isPoint } from './points';
import { geometry, roomWalls } from './room';
import { toLocal, type Pt, type RoomGeom } from './geometry';

const TOILET_SIDE = 15;

export function placeFree(doc: JobDoc, roomId: Id, it: Item, startWallId?: Id, onlyThatWall = false): boolean {
  if (isWallHung(it) || isPoint(it) || it.type === 'bulkhead') return false;
  let g;
  try {
    g = geometry(doc, roomId);
  } catch {
    return false;
  }
  if (!g.closed) return false;
  const walls = roomWalls(doc, roomId);
  const first = Math.max(0, walls.findIndex((w) => w.id === (startWallId ?? it.wallId)));
  const order = onlyThatWall ? [walls[first]!] : [...walls.slice(first), ...walls.slice(0, first)];
  const others = doc.items.filter((x) => x !== it && x.status !== 'remove' && !isPoint(x) && !isWallHung(x) && x.type !== 'accessory' && x.type !== 'bulkhead');
  const keep = { wallId: it.wallId, position: it.position };
  const bad = /overlap|runs into|runs past/;
  for (const w of order) {
    if (it.width > w.length) continue;
    const sameWall = others.filter((x) => x.wallId === w.id);
    const start = it.type === 'toilet' ? TOILET_SIDE - it.width / 2 : 0;
    const spots: number[] = [];
    for (let p = Math.max(0, start); p <= w.length - it.width + 1e-6; p += 2) spots.push(p);
    // The last spot, tight to the right corner.
    spots.push(it.type === 'toilet' ? w.length - TOILET_SIDE - it.width / 2 : w.length - it.width);
    for (const p of spots) {
      if (p < 0) continue;
      if (sameWall.some((x) => p < x.position + x.width && p + it.width > x.position)) continue;
      it.wallId = w.id;
      it.position = Math.round(p * 16) / 16;
      const { checks } = runChecks({ room: g, walls, items: doc.items });
      if (!checks.some((c) => c.level === 'bad' && c.itemIds.includes(it.id) && bad.test(c.text))) return true;
    }
  }
  it.wallId = keep.wallId;
  it.position = keep.position;
  return false;
}

/** The wall nearest a point on the plan (a tap while placing): its index in walk order. */
export function nearestWall(g: RoomGeom, p: Pt): number {
  let best = 0;
  let bestD = Infinity;
  for (const w of g.walls) {
    const l = toLocal(w, p);
    const along = Math.min(Math.max(l.x, 0), w.length);
    const d = Math.hypot(l.x - along, l.y);
    if (d < bestD) {
      bestD = d;
      best = w.index;
    }
  }
  return best;
}

/** Ends this close to a corner go tight to it (a tub tapped near the corner goes in the corner). */
const CORNER_SNAP = 12;

/**
 * Pick the thing, then tap the wall (owner, Dec 7: "perhaps the user picks an
 * object and then has to select the wall that will hold it"). It goes on that
 * wall centered where the wall was tapped (`u`, from the wall's left corner),
 * tight to a corner when it lands within 12″ of one (a toilet's centerline 15″
 * off it), and kept on the wall. If that spot overlaps something on the wall,
 * the first open spot on the same wall; if there is none, it stays where it
 * was tapped and the checks say so.
 */
/**
 * Tub and shower wall to wall (owner, Dec 8: "most of the time in existing conditions those two will be fit
 * between two walls"): the wall has an inside corner at both ends and a tub or shower's length.
 */
export const FIT_RANGE: Record<string, [number, number]> = { tub: [48, 72], shower: [30, 72] };
export function fitsWallToWall(doc: JobDoc, roomId: Id, it: Item, wallId: Id): boolean {
  const r = FIT_RANGE[it.type];
  const ws = roomWalls(doc, roomId);
  const i = ws.findIndex((w) => w.id === wallId);
  if (!r || i < 0) return false;
  const L = ws[i]!.length;
  if (L < r[0] || L > r[1]) return false;
  let g;
  try {
    g = geometry(doc, roomId);
  } catch {
    return false;
  }
  const wg = g.walls[i];
  if (!g.closed || !wg || wg.leftCorner !== 'inside' || wg.rightCorner !== 'inside') return false;
  // Nothing else standing on the floor along that wall (a door, a vanity).
  return !doc.items.some((x) => x !== it && x.wallId === wallId && x.status !== 'remove' && !isPoint(x) && !isWallHung(x) && x.type !== 'accessory' && x.type !== 'window' && x.type !== 'bulkhead');
}
/** Fill the wall, corner to corner. */
export function fitWallToWall(doc: JobDoc, roomId: Id, it: Item): void {
  const L = roomWalls(doc, roomId).find((w) => w.id === it.wallId)?.length;
  if (!L) return;
  it.position = 0;
  it.width = L;
}

export function placeAt(doc: JobDoc, roomId: Id, it: Item, wallId: Id, u: number): void {
  const wall = roomWalls(doc, roomId).find((w) => w.id === wallId);
  it.wallId = wallId;
  if (!wall) return;
  // A bulkhead is overhead: nothing on the floor is in its way. Full length runs corner to corner.
  if (it.type === 'bulkhead') {
    if (!it.props.full) it.position = Math.round(Math.min(Math.max(u - it.width / 2, 0), Math.max(0, wall.length - it.width)) * 16) / 16;
    fitBulkheads(doc, roomId);
    return;
  }
  if (fitsWallToWall(doc, roomId, it, wallId)) {
    fitWallToWall(doc, roomId, it);
    return;
  }
  const L = wall.length;
  const side = it.type === 'toilet' ? TOILET_SIDE - it.width / 2 : 0;
  let p = u - it.width / 2;
  if (p - side < CORNER_SNAP) p = side;
  if (L - (p + it.width) - side < CORNER_SNAP) p = L - it.width - side;
  p = Math.min(Math.max(p, 0), Math.max(0, L - it.width));
  it.position = Math.round(p * 16) / 16;
  if (isWallHung(it) || isPoint(it) || it.type === 'window') return;
  const hit = doc.items.some(
    (x) => x !== it && x.wallId === wallId && x.status !== 'remove' && !isPoint(x) && !isWallHung(x) && x.type !== 'accessory' && x.type !== 'bulkhead' && it.position < x.position + x.width && it.position + it.width > x.position,
  );
  if (hit) {
    const keep = it.position;
    if (!placeFree(doc, roomId, it, wallId, true)) it.position = keep;
  }
}
