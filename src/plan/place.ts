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
import { isPoint } from './points';
import { geometry, roomWalls } from './room';

const TOILET_SIDE = 15;

export function placeFree(doc: JobDoc, roomId: Id, it: Item, startWallId?: Id): boolean {
  if (isWallHung(it) || isPoint(it)) return false;
  let g;
  try {
    g = geometry(doc, roomId);
  } catch {
    return false;
  }
  if (!g.closed) return false;
  const walls = roomWalls(doc, roomId);
  const first = Math.max(0, walls.findIndex((w) => w.id === (startWallId ?? it.wallId)));
  const order = [...walls.slice(first), ...walls.slice(0, first)];
  const others = doc.items.filter((x) => x !== it && x.status !== 'remove' && !isPoint(x) && !isWallHung(x) && x.type !== 'accessory');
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
