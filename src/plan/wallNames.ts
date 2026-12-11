/**
 * Wall names (owner, Dec 9: "naming the walls is already something we do on
 * the job. most people do say 'shower back wall' or 'window wall' to identify
 * walls with unique characteristics"). The app names each wall from what's on
 * it; the owner can type their own in the wall's sheet in Build, and theirs
 * always wins (`Wall.name`). The number tags stay.
 *
 * Read from what stays or is new (not what comes out), so the name holds from
 * Existing through Design.
 */
import type { Item, JobDoc, Wall } from '../data/model';
import { geometry, minorWall, roomWalls } from './room';

const near = (a: number, b: number) => Math.abs(a - b) < 1;

/** The name the app gives a wall, from what's on it. */
export function autoWallName(doc: JobDoc, wall: Wall): string {
  const on = (w: Wall): Item[] => doc.items.filter((i) => i.wallId === w.id && i.status !== 'remove' && i.type !== 'point');
  const mine = on(wall);
  if (mine.some((i) => i.type === 'tub')) return 'Tub wall';
  if (mine.some((i) => i.type === 'shower')) return 'Shower back wall';

  // A tub or shower tight to this wall's corner from the next wall: its end or side wall.
  const walls = roomWalls(doc, wall.roomId);
  const g = geometry(doc, wall.roomId);
  const idx = walls.findIndex((w) => w.id === wall.id);
  const big = (t: string) => mine.some((i) => i.type === t);
  if (g.closed && idx >= 0 && !big('vanity') && !big('toilet') && !big('door') && !big('window')) {
    const me = g.walls[idx]!;
    for (const [n, w] of walls.entries()) {
      const gw = g.walls[n]!;
      for (const it of on(w).filter((i) => i.type === 'tub' || i.type === 'shower')) {
        const atLeft = gw.leftNeighbor === idx && gw.leftCorner === 'inside' && near(it.position, 0);
        const atRight = gw.rightNeighbor === idx && gw.rightCorner === 'inside' && near(it.position + it.width, w.length);
        if (atLeft || atRight) return it.type === 'tub' ? 'Tub end wall' : 'Shower side wall';
      }
    }
    // A side of a partition: the wall ending at the partition's short end.
    const ends = [me.leftNeighbor, me.rightNeighbor].map((k) => walls[k]).filter((w): w is Wall => !!w);
    if (!mine.length && ends.some((w) => minorWall(doc, w))) return 'Partition';
  }

  if (big('vanity') && big('toilet')) return 'Vanity and toilet wall';
  if (big('vanity')) return 'Vanity wall';
  if (big('toilet')) return 'Toilet wall';
  if (big('door')) return 'Door wall';
  if (big('window')) return 'Window wall';
  return `Wall ${wall.number}`;
}

/** The wall's name: the owner's own, else the app's. */
export function wallName(doc: JobDoc, wall: Wall): string {
  const own = wall.name?.trim();
  return own || autoWallName(doc, wall);
}

/** True when the name says more than "Wall N". */
export const isNamed = (doc: JobDoc, wall: Wall): boolean => wallName(doc, wall) !== `Wall ${wall.number}`;

/** "Wall 3 · Toilet wall", or just "Wall 3" with no name: for lists (demo, takeoff) that also need the number. */
export const wallTitle = (doc: JobDoc, wall: Wall): string => (isNamed(doc, wall) ? `Wall ${wall.number} · ${wallName(doc, wall)}` : `Wall ${wall.number}`);
