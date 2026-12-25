/**
 * Fitting a shower's curb to its opening (owner, Dec 25: "the pony wall creates the shower entrance as it starts on
 * one wall and extends to the opposite wall leaving a gap for a shower door. the curb then becomes the width of the
 * opening like a threshold"). A partition standing along the shower's front takes part of it; the curb runs the rest.
 */
import type { Item, JobDoc } from '../data/model';
import { toLocal } from './geometry';
import { CURB_DEEP } from './items';
import { findPartition, geometry, roomWalls, type Partition } from './room';

/** The opening a pony wall (or any partition) leaves along the shower's front, along its wall; null if none stands there. */
export function curbOpening(doc: JobDoc, it: Item): { a: number; b: number } | null {
  if (it.type !== 'shower') return null;
  const wall = doc.walls.find((w) => w.id === it.wallId);
  if (!wall) return null;
  const ws = roomWalls(doc, wall.roomId);
  const g = geometry(doc, wall.roomId);
  if (!g.closed) return null;
  const wg = g.walls[ws.findIndex((w) => w.id === wall.id)];
  if (!wg) return null;
  const seen = new Set<string>();
  const parts: Partition[] = [];
  for (const w of ws) {
    const p = findPartition(doc, w.id);
    if (p && !seen.has(p.end.id) && p.leftBack.id !== wall.id && p.rightBack.id !== wall.id) {
      seen.add(p.end.id);
      parts.push(p);
    }
  }
  const x0 = it.position;
  const x1 = it.position + it.width;
  for (const p of parts) {
    // The partition's faces in the shower's frame: along its wall (u) and out from it (v).
    const pts = [p.sideL, p.end, p.sideR].flatMap((w) => {
      const k = ws.findIndex((x) => x.id === w.id);
      const gw = g.walls[k];
      return gw ? [toLocal(wg, gw.start), toLocal(wg, gw.end)] : [];
    });
    if (!pts.length) continue;
    const v0 = Math.min(...pts.map((q) => q.y));
    const v1 = Math.max(...pts.map((q) => q.y));
    // Standing along the front: about where the curb goes.
    if (v1 < it.depth - 1 || v0 > it.depth + CURB_DEEP + 1) continue;
    const u0 = Math.max(x0, Math.min(...pts.map((q) => q.x)));
    const u1 = Math.min(x1, Math.max(...pts.map((q) => q.x)));
    if (u1 - u0 < 1) continue;
    // What's left of the front: the side the partition doesn't cover (the wider gap if it's in the middle).
    const left = u0 - x0;
    const right = x1 - u1;
    if (left < 1 && right < 1) continue;
    return right >= left ? { a: u1, b: x1 } : { a: x0, b: u0 };
  }
  return null;
}

/** Set the curb to the opening; false when no partition stands along the front. */
export function fitCurb(doc: JobDoc, it: Item): boolean {
  const o = curbOpening(doc, it);
  if (!o) return false;
  it.props.curbAt = Math.round((o.a - it.position) * 16) / 16;
  it.props.curbW = Math.round((o.b - o.a) * 16) / 16;
  return true;
}

/** Back to the shower's full width. */
export function fullCurb(it: Item): void {
  delete it.props.curbAt;
  delete it.props.curbW;
}
