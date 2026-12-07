/**
 * Shower and tub wall groups (new, Nov 29, 2026): the back wall a tub or
 * shower sits along, and the end walls its ends run into. The back wall leads:
 * its tile, grout, pattern and style are shared, and its first course sets the
 * course heights on the end walls so the grout lines wrap the corners level.
 * End walls tile a few inches past the tub or pan, or the whole wall when what
 * would be left is under 6″ (owner, Nov 29: "tile usually ends a few inches
 * beyond the tub or pan. unless the end wall also terminates within a 6”, then
 * that entire wall is tile").
 */
import type { Id, Item, JobDoc, Wall } from '../data/model';
import { geometry, roomWalls } from '../plan/room';

/** Under this much wall left past the tile stop, the whole end wall is tiled. */
export const WHOLE_WALL_UNDER = 6;

export interface WallGroup {
  item: Item;
  back: Wall;
  backNumber: number;
  /** End walls, with the side of that wall the tub or pan is on (its corner with the back wall). */
  ends: { wall: Wall; number: number; corner: 'left' | 'right' }[];
}

const wet = (i: Item) => (i.type === 'tub' || i.type === 'shower') && i.status !== 'remove';
/** The one a group is built from when a wall has both an old and a new: the new one. */
const pick = (items: Item[]) => items.find((i) => i.status === 'new') ?? items[0] ?? null;

export function wallGroups(doc: JobDoc): WallGroup[] {
  const room = doc.rooms[0];
  if (!room) return [];
  const walls = roomWalls(doc, room.id);
  if (walls.length < 3) return [];
  let g;
  try {
    g = geometry(doc, room.id);
  } catch {
    return [];
  }
  const out: WallGroup[] = [];
  walls.forEach((back, k) => {
    const item = pick(doc.items.filter((i) => i.wallId === back.id && wet(i)));
    const wg = g.walls[k];
    if (!item || !wg) return;
    const ends: WallGroup['ends'] = [];
    if (wg.leftCorner === 'inside' && item.position <= 1) {
      const w = walls[wg.leftNeighbor];
      if (w) ends.push({ wall: w, number: wg.leftNeighbor + 1, corner: 'right' });
    }
    if (wg.rightCorner === 'inside' && item.position + item.width >= back.length - 1) {
      const w = walls[wg.rightNeighbor];
      if (w) ends.push({ wall: w, number: wg.rightNeighbor + 1, corner: 'left' });
    }
    out.push({ item, back, backNumber: k + 1, ends });
  });
  return out;
}

export interface GroupRole {
  group: WallGroup;
  role: 'back' | 'end';
  /** End walls: the side the tub or pan is on. */
  corner?: 'left' | 'right';
}

/** The group a wall belongs to, as its back wall or as an end wall. A back wall comes first. */
export function groupOf(doc: JobDoc, wallId: Id): GroupRole | null {
  const groups = wallGroups(doc);
  const asBack = groups.find((g) => g.back.id === wallId);
  if (asBack) return { group: asBack, role: 'back' };
  for (const g of groups) {
    const e = g.ends.find((x) => x.wall.id === wallId);
    if (e) return { group: g, role: 'end', corner: e.corner };
  }
  return null;
}

/**
 * Where tile stops on an end wall, along the wall from its left corner
 * (finished faces, floor plan inches): [from, to], or null when the whole
 * wall is tiled.
 */
export function endStop(wall: Wall, item: Item, corner: 'left' | 'right', stopPast: number): [number, number] | null {
  const run = item.depth + stopPast;
  if (wall.length - run < WHOLE_WALL_UNDER) return null;
  return corner === 'left' ? [0, run] : [wall.length - run, wall.length];
}

/**
 * A wall tiled only part of its length (an end wall whose tile stops past the tub or pan): where along the wall, or
 * null when it's tiled end to end or isn't a tub or shower end wall. Owner, Dec 7: "if a wall has tile say 3' from the
 * corner out to encompass the tub, the rest of the wall doesn't show" — Design shows the whole wall with this run.
 */
export function partialTile(doc: JobDoc, wall: Wall): [number, number] | null {
  const grp = groupOf(doc, wall.id);
  if (!grp || grp.role !== 'end' || !grp.corner) return null;
  const st = (wall.tileLayout?.settings ?? {}) as { stopPast?: unknown };
  return endStop(wall, grp.group.item, grp.corner, typeof st.stopPast === 'number' ? st.stopPast : 3);
}

/** Tile settings the end walls take from the back wall. */
export const SHARED_KEYS = ['tilePreset', 'pattern', 'style', 'tileT', 'board', 'thinset', 'gap', 'minFrac', 'seed', 'groutFixed'] as const;

/** Every setting an end wall takes from the back wall (and can't change unless it's set by hand). */
export const FOLLOWED = new Set<string>([...SHARED_KEYS, 'tileW', 'tileH', 'grout']);

/** What the back wall's first course was worked out for; the end walls follow it only while it still fits. */
export const courseKey = (S: { tileH: number; grout: number; base: string; tubH: number; gap: number }) =>
  [S.tileH, S.grout, S.base, S.base === 'tub' ? S.tubH : 0, S.gap].join('|');
