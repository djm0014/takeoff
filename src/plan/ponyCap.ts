/**
 * A pony wall's cap and the glass on top (owner, Dec 27: "we can proceed with the options for the capped pony wall and
 * glass on top"). Kept on the partition's sides and end (`Wall.cap`, `Wall.glassTop`) with its height, set in the
 * partition's card. Typical numbers for now: a tile cap ⅜″ thick, flush with the sides; a stone cap ¾″ thick, ½″ past
 * the sides and the end; ⅜″ glass standing on the cap's center the pony's whole length, its top level with the shower
 * door's (curb + 72″) to start.
 */
import type { Item, JobDoc, Wall } from '../data/model';
import { toLocal, type RoomGeom } from './geometry';
import { CURB_DEEP } from './items';
import { GLASS, STD, showerSetup } from './library';
import { geometry, roomWalls, type Partition } from './room';

export type PonyCapKind = 'tile' | 'stone';

export const PONY_CAP: Record<PonyCapKind, { name: string; thick: number; over: number }> = {
  tile: { name: 'Tile', thick: 0.375, over: 0 },
  stone: { name: 'Stone', thick: 0.75, over: 0.5 },
};

/** The glass's thickness. */
export const PONY_GLASS = 0.375;

/** A new pony glass's top AFF: level with the shower door's top. */
export const glassTopStart = (): number => STD.curbHigh + GLASS.high;

/** What's on top of a pony wall: its cap (or none) and the glass, with the heights AFF. */
export interface PonyTop {
  h: number;
  cap: { kind: PonyCapKind; name: string; thick: number; over: number } | null;
  /** The cap's top (the pony's height with no cap). */
  capTop: number;
  /** The glass's top AFF, or null for no glass. */
  glassTop: number | null;
}

/**
 * The shower a pony wall stands across the front of (its end wall at `endIndex` in the room's walls), or null. With a
 * shower there, the pony's glass is the shower's to pick (owner, Dec 27): "Door + pony glass" in its card.
 */
export function ponyShower(room: RoomGeom, walls: Wall[], items: Item[], endIndex: number): Item | null {
  const n = room.walls.length;
  const ks = [endIndex - 1, endIndex, endIndex + 1].map((k) => (k + n) % n);
  for (const it of items) {
    if (it.type !== 'shower' || it.status === 'remove') continue;
    const k = walls.findIndex((w) => w.id === it.wallId);
    const wg = room.walls[k];
    if (!wg || ks.includes(k)) continue;
    const pts = ks.flatMap((j) => (room.walls[j] ? [toLocal(wg, room.walls[j]!.start), toLocal(wg, room.walls[j]!.end)] : []));
    const v0 = Math.min(...pts.map((q) => q.y));
    const v1 = Math.max(...pts.map((q) => q.y));
    if (v1 < it.depth - 1 || v0 > it.depth + CURB_DEEP + 1) continue;
    const u0 = Math.max(it.position, Math.min(...pts.map((q) => q.x)));
    const u1 = Math.min(it.position + it.width, Math.max(...pts.map((q) => q.x)));
    if (u1 - u0 >= 1) return it;
  }
  return null;
}

/**
 * A pony wall's cap and glass from its sides' numbers. With a shower across it, the glass is the shower's: there when
 * it picked "Door + pony glass", at its glass top; none otherwise.
 */
export function ponyTop(w: Pick<Wall, 'height' | 'cap' | 'glassTop'>, shower?: Item | null): PonyTop | null {
  const h = w.height ?? 0;
  if (!(h > 0)) return null;
  const cap = w.cap === 'tile' || w.cap === 'stone' ? { kind: w.cap, ...PONY_CAP[w.cap] } : null;
  const capTop = h + (cap?.thick ?? 0);
  const want = shower ? (showerSetup(shower).glass === 'pony' ? showerSetup(shower).top : null) : w.glassTop;
  const glassTop = want && want > capTop + 1 ? want : null;
  return { h, cap, capTop, glassTop };
}

/** The shower across a partition, from the job. */
export function partitionShower(doc: JobDoc, p: Partition): Item | null {
  const ws = roomWalls(doc, p.end.roomId);
  const room = geometry(doc, p.end.roomId);
  return ponyShower(room, ws, doc.items, ws.findIndex((w) => w.id === p.end.id));
}

/** A partition's cap and glass, the shower's glass taken into account. */
export const ponyTopOf = (doc: JobDoc, p: Partition): PonyTop | null => ponyTop(p.sideL, partitionShower(doc, p));
