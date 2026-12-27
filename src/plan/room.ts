/**
 * Reading and editing a room's walls on the shared job record.
 * Screens call these instead of editing the tables directly, so wall numbers
 * and links stay right.
 */
import { newId, type Id, type JobDoc, type Room, type StudSize, type Wall } from '../data/model';
import { formatInches } from '../lib/inches';
import { buildRoom, rectangle, solveLastTwo, toPlan, type RoomGeom } from './geometry';

export const STUD_DEPTH: Record<StudSize, number> = {
  '2x3': 2.5,
  '2x4': 3.5,
  '2x6': 5.5,
  steel: 3.625,
  other: 3.5,
};

/** Finish face to finish face. */
export function wallThickness(w: Wall): number {
  return STUD_DEPTH[w.studSize] + 2 * w.finishThickness;
}

/** The job's first room, created if it doesn't exist yet. */
export function ensureRoom(doc: JobDoc): Room {
  let room = doc.rooms[0];
  if (!room) {
    room = { id: newId(), jobId: doc.job.id, name: 'Bathroom', ceilingHeight: 96 };
    doc.rooms.push(room);
  }
  return room;
}

/** A room's walls in walk order. */
export function roomWalls(doc: JobDoc, roomId: Id): Wall[] {
  return doc.walls.filter((w) => w.roomId === roomId).sort((a, b) => a.number - b.number);
}

export function geometry(doc: JobDoc, roomId: Id): RoomGeom {
  const room = doc.rooms.find((r) => r.id === roomId);
  return buildRoom(roomWalls(doc, roomId).map((w) => ({ length: w.length, turn: w.turn, thickness: wallThickness(w) })), room?.startHeading ?? 0);
}

/**
 * Turn the whole plan 90° clockwise (owner, Dec 7: "rotating 90° is easier to
 * understand"). Only which way wall 1 runs changes: walls, their order and
 * everything measured along a wall stay as they are, so every view, the
 * elevations and the sheets follow. Notes pinned to the plan (room inches,
 * from the starting corner) turn with it.
 */
export function rotateRoom(doc: JobDoc, roomId: Id): void {
  const room = doc.rooms.find((r) => r.id === roomId);
  if (!room) return;
  const h = ((room.startHeading ?? 0) + 90) % 360;
  if (h) room.startHeading = h;
  else delete room.startHeading;
  for (const n of doc.drawNotes ?? []) {
    if (n.anchor.on !== 'plan') continue;
    const { x, y } = n.anchor;
    n.anchor = { on: 'plan', x: y === 0 ? 0 : -y, y: x };
  }
}

export function newWall(roomId: Id, number: number, length = 0, turn = 90): Wall {
  return {
    id: newId(),
    roomId,
    number,
    length,
    turn,
    studSize: '2x4',
    finishThickness: 0.5,
    open: false,
    firstStud: null,
    tileHeight: null,
    tileLayout: null,
  };
}

function renumber(doc: JobDoc, roomId: Id, ordered: Wall[]): void {
  ordered.forEach((w, i) => (w.number = i + 1));
  doc.walls = [...doc.walls.filter((w) => w.roomId !== roomId), ...ordered];
}

/** Add a wall at the end of the walk (or after `afterId`). */
export function insertWall(doc: JobDoc, roomId: Id, afterId?: Id): Wall {
  const walls = roomWalls(doc, roomId);
  const at = afterId ? walls.findIndex((w) => w.id === afterId) + 1 : walls.length;
  const prev = walls[at - 1];
  const wall = newWall(roomId, 0, 0, 90);
  if (prev) wall.studSize = prev.studSize;
  walls.splice(at, 0, wall);
  renumber(doc, roomId, walls);
  return wall;
}

/** Delete a wall and everything on it. */
export function deleteWall(doc: JobDoc, wallId: Id): void {
  const wall = doc.walls.find((w) => w.id === wallId);
  if (!wall) return;
  doc.items = doc.items.filter((it) => it.wallId !== wallId);
  renumber(
    doc,
    wall.roomId,
    roomWalls(doc, wall.roomId).filter((w) => w.id !== wallId),
  );
}

/**
 * Replace the room's walls with a rectangle. Walls that already exist keep
 * their ids (and the items on them); extra walls are deleted.
 */
export function makeRectangle(doc: JobDoc, roomId: Id, len1: number, len2: number): void {
  const walls = roomWalls(doc, roomId);
  const shape = rectangle(len1, len2);
  for (const extra of walls.slice(4)) deleteWall(doc, extra.id);
  const keep = roomWalls(doc, roomId);
  const out = shape.map((s, i) => {
    const w = keep[i] ?? newWall(roomId, i + 1);
    w.length = s.length;
    w.turn = s.turn;
    return w;
  });
  renumber(doc, roomId, out);
}

/** Fill in the last two walls so the room closes. Returns false if it can't. */
export function closeRoom(doc: JobDoc, roomId: Id): boolean {
  const walls = roomWalls(doc, roomId);
  const solved = solveLastTwo(walls);
  if (!solved) return false;
  walls[walls.length - 2]!.length = Math.round(solved[0] * 16) / 16;
  walls[walls.length - 1]!.length = Math.round(solved[1] * 16) / 16;
  return true;
}

/**
 * For rooms with only square corners: how far the walls running across and the
 * walls running up and down are from adding up. Null if any wall is angled.
 */
export function squareGap(room: RoomGeom): { across: number; upDown: number } | null {
  for (const w of room.walls) {
    const d = { x: w.end.x - w.start.x, y: w.end.y - w.start.y };
    if (w.length > 0 && Math.abs(d.x) > 1e-6 && Math.abs(d.y) > 1e-6) return null;
  }
  return { across: Math.abs(room.gap.x), upDown: Math.abs(room.gap.y) };
}

/**
 * Add a partition wall (owner, Dec 9: the knee wall between a shower and a
 * tub, "a common build"). The wall is split into five real walls: the back
 * wall to the left of the partition, the partition's left side, its end, its
 * right side and the back wall to its right. Each is a wall like any other: its
 * own elevation, and a tub or shower fits wall to wall on either back wall.
 *
 * `fromLeft` is from the wall's left corner (faced from inside) to the
 * partition's left face; `depth` is how far it comes into the room;
 * `thickness` is finish to finish. Things on the wall move to the back wall
 * they sit on (by their middle), keeping their place in the room. The left
 * back wall keeps the wall's id (and its tile). Returns the five walls left to
 * right, or a reason it can't.
 */
export function addPartition(
  doc: JobDoc,
  wallId: Id,
  fromLeft: number,
  depth: number,
  thickness = 4.5,
): { walls: Wall[] } | { error: string } {
  const wall = doc.walls.find((w) => w.id === wallId);
  if (!wall) return { error: 'No such wall.' };
  const roomId = wall.roomId;
  const ordered = roomWalls(doc, roomId);
  const i = ordered.findIndex((w) => w.id === wallId);
  const g = geometry(doc, roomId);
  if (!g.closed) return { error: 'Close the room first.' };
  const L = wall.length;
  if (!(depth >= 1)) return { error: 'Enter how far it comes into the room.' };
  if (!(thickness >= 1)) return { error: 'Enter its thickness.' };
  if (!(fromLeft >= 1) || fromLeft + thickness > L - 1) return { error: `It has to fit on the ${L}″ wall with wall on both sides.` };
  const s = g.clockwise ? 1 : -1;
  // Left to right as faced from inside: [leftBack, side, end, side, rightBack].
  const right = L - fromLeft - thickness;
  const mk = (length: number) => {
    const w = newWall(roomId, 0, length, 90);
    w.studSize = wall.studSize;
    w.finishThickness = wall.finishThickness;
    return w;
  };
  const leftBack = wall;
  const rightBack = mk(right);
  const part = (length: number) => {
    const w = mk(length);
    // A 2×4 partition with 1/2″ finish both sides is 4 1/2″; anything else keeps 2×4 and splits the rest as finish.
    w.studSize = thickness >= 6.5 ? '2x6' : '2x4';
    w.finishThickness = Math.max(0, (thickness - STUD_DEPTH[w.studSize]) / 2);
    return w;
  };
  const sideL = part(depth);
  const end = part(thickness);
  const sideR = part(depth);
  // In walk order: clockwise walks left to right along a wall, the other way right to left.
  const walk = g.clockwise ? [leftBack, sideL, end, sideR, rightBack] : [rightBack, sideR, end, sideL, leftBack];
  const lastTurn = wall.turn;
  walk[0]!.length = g.clockwise ? fromLeft : right;
  walk[0]!.turn = s * 90;
  walk[1]!.turn = -s * 90;
  walk[2]!.turn = -s * 90;
  walk[3]!.turn = s * 90;
  walk[4]!.length = g.clockwise ? right : fromLeft;
  walk[4]!.turn = lastTurn;
  // Only the left back wall keeps the tile set for the whole wall.
  for (const w of [rightBack, sideL, end, sideR]) {
    w.tileHeight = null;
    w.tileLayout = null;
  }
  const cut = fromLeft + thickness / 2;
  for (const it of doc.items) {
    if (it.wallId !== wallId) continue;
    if (it.position + it.width / 2 <= cut) {
      it.position = Math.max(0, Math.min(it.position, fromLeft - it.width));
    } else {
      it.wallId = rightBack.id;
      it.position = Math.max(0, Math.min(it.position - fromLeft - thickness, right - it.width));
    }
  }
  for (const n of doc.drawNotes ?? []) {
    if (n.anchor.on !== 'wall' || n.anchor.wallId !== wallId || n.anchor.x <= cut) continue;
    n.anchor = { ...n.anchor, wallId: rightBack.id, x: Math.max(0, n.anchor.x - fromLeft - thickness) };
  }
  ordered.splice(i, 1, ...walk);
  renumber(doc, roomId, ordered);
  return { walls: [leftBack, sideL, end, sideR, rightBack] };
}

/** A short wall with nothing on it (a partition's end): on the plan, but no elevation of its own. */
export function minorWall(doc: JobDoc, w: Wall): boolean {
  return w.length > 0 && w.length < 8 && !doc.items.some((it) => it.wallId === w.id) && !(doc.drawNotes ?? []).some((n) => n.anchor.on === 'wall' && n.anchor.wallId === w.id);
}

/** A partition found on the room: its five walls, left to right as faced from inside the back wall. */
export interface Partition {
  leftBack: Wall;
  sideL: Wall;
  end: Wall;
  sideR: Wall;
  rightBack: Wall;
  /** Left corner of the back wall to the partition's near face. */
  fromLeft: number;
  /** How far it comes into the room. */
  depth: number;
  thickness: number;
  /** The back wall's whole length, both back walls and the partition. */
  total: number;
  /** A pony wall's height; null = to the ceiling. */
  height: number | null;
  /** Its cap and the glass on top (Dec 27). */
  cap: 'tile' | 'stone' | null;
  glassTop: number | null;
}

/**
 * A partition shorter than the ceiling (a pony wall), for the wall drawings: its height, and, for a back wall, how
 * far the rest of the whole wall runs past this one each way (owner, Dec 24: "a partition should show its width and
 * height in the elevation of a full wall").
 */
export function ponyOf(doc: JobDoc, wall: Wall, ceiling: number): { p: Partition; h: number; side: boolean; offL: number; extR: number } | null {
  const p = findPartition(doc, wall.id);
  if (!p || !(p.height && p.height > 0 && p.height < ceiling - 0.5)) return null;
  const side = wall.id === p.sideL.id || wall.id === p.end.id || wall.id === p.sideR.id;
  if (side) return { p, h: p.height, side, offL: 0, extR: 0 };
  return wall.id === p.leftBack.id
    ? { p, h: p.height, side, offL: 0, extR: p.thickness + p.rightBack.length }
    : { p, h: p.height, side, offL: p.fromLeft + p.thickness, extR: 0 };
}

/**
 * Which end of a pony wall's side reaches its tip, along the side as drawn (0 = its left corner): the cap runs past it
 * there (Dec 27). The end wall's tip is both ends.
 */
export function ponyTipEnds(doc: JobDoc, p: Partition, wall: Wall): { left: boolean; right: boolean } {
  if (wall.id === p.end.id) return { left: true, right: true };
  const g = geometry(doc, wall.roomId);
  const ws = roomWalls(doc, wall.roomId);
  const wg = g.walls[ws.findIndex((w) => w.id === wall.id)];
  const eg = g.walls[ws.findIndex((w) => w.id === p.end.id)];
  if (!wg || !eg) return { left: false, right: false };
  const a = toPlan(wg, 0, 0);
  const e0 = toPlan(eg, 0, 0);
  const e1 = toPlan(eg, eg.length, 0);
  const d = Math.min(Math.hypot(a.x - e0.x, a.y - e0.y), Math.hypot(a.x - e1.x, a.y - e1.y));
  return d < 0.5 ? { left: true, right: false } : { left: false, right: true };
}

const near90 = (t: number, want: number) => Math.abs(t - want) < 0.5;

/**
 * The partition that wall `wallId` is part of (either back wall, a side or its end), or null. Found by shape: an end
 * shorter than 8″ between two equal sides, with the four turns a partition makes (owner, Dec 11: change or take out a
 * partition after it's in).
 */
export function findPartition(doc: JobDoc, wallId: Id): Partition | null {
  const wall = doc.walls.find((w) => w.id === wallId);
  if (!wall) return null;
  const ws = roomWalls(doc, wall.roomId);
  const n = ws.length;
  if (n < 8) return null;
  const g = geometry(doc, wall.roomId);
  const s = g.clockwise ? 1 : -1;
  const at = (k: number) => ws[((k % n) + n) % n]!;
  const found: Partition[] = [];
  for (let j = 0; j < n; j++) {
    const [a, b, c, d] = [at(j - 2), at(j - 1), at(j), at(j + 1)];
    const e = at(j + 2);
    if (!(c.length > 0 && c.length < 8)) continue;
    if (Math.abs(b.length - d.length) > 0.01) continue;
    if (!(near90(a.turn, s * 90) && near90(b.turn, -s * 90) && near90(c.turn, -s * 90) && near90(d.turn, s * 90))) continue;
    // Walk order is [leftBack, sideL, end, sideR, rightBack] walked clockwise, reversed the other way.
    const [leftBack, sideL, sideR, rightBack] = g.clockwise ? [a, b, d, e] : [e, d, b, a];
    found.push({ leftBack, sideL, end: c, sideR, rightBack, fromLeft: leftBack.length, depth: b.length, thickness: c.length, total: leftBack.length + c.length + rightBack.length, height: b.height ?? null, cap: b.cap ?? null, glassTop: b.glassTop ?? null });
  }
  return found.find((p) => [p.leftBack, p.sideL, p.end, p.sideR, p.rightBack].some((w) => w.id === wallId)) ?? null;
}

/** Change a partition's place, depth or thickness. Things on the back walls stay where they are in the room. */
export function setPartition(doc: JobDoc, p: Partition, fromLeft: number, depth: number, thickness: number, height?: number | null, top?: { cap: 'tile' | 'stone' | null; glassTop: number | null }): { error: string } | null {
  if (!(depth >= 1)) return { error: 'Enter how far it comes into the room.' };
  if (!(thickness >= 1 && thickness < 8)) return { error: 'Enter its thickness (under 8″).' };
  if (!(fromLeft >= 1) || fromLeft + thickness > p.total - 1) return { error: `It has to fit on the ${formatInches(p.total)} wall with wall on both sides.` };
  const shift = fromLeft + thickness - (p.fromLeft + p.thickness);
  const right = p.total - fromLeft - thickness;
  for (const it of doc.items) {
    if (it.wallId === p.leftBack.id) it.position = Math.max(0, Math.min(it.position, fromLeft - it.width));
    if (it.wallId === p.rightBack.id) it.position = Math.max(0, Math.min(it.position - shift, right - it.width));
  }
  for (const nt of doc.drawNotes ?? [])
    if (nt.anchor.on === 'wall' && nt.anchor.wallId === p.rightBack.id) nt.anchor = { ...nt.anchor, x: Math.max(0, nt.anchor.x - shift) };
  p.leftBack.length = fromLeft;
  p.rightBack.length = right;
  p.sideL.length = depth;
  p.sideR.length = depth;
  p.end.length = thickness;
  const st = thickness >= 6.5 ? '2x6' : '2x4';
  for (const w of [p.sideL, p.end, p.sideR]) {
    // A pony wall's height (Dec 25); blank or 0 = to the ceiling. Left as it was when not given.
    if (height !== undefined) w.height = height && height > 0 ? height : null;
    // Its cap and glass (Dec 27): only on a pony wall.
    if (top) {
      w.cap = w.height ? top.cap : null;
      w.glassTop = w.height && top.glassTop && top.glassTop > 0 ? top.glassTop : null;
    }
    w.studSize = st;
    w.finishThickness = Math.max(0, (thickness - STUD_DEPTH[st]) / 2);
  }
  return null;
}

/**
 * Take a partition out: the back wall is one wall again (the left back wall's id, its things and the right back
 * wall's, moved over); the partition's own walls go, with anything on them.
 */
export function removePartition(doc: JobDoc, p: Partition): void {
  const roomId = p.leftBack.roomId;
  const g = geometry(doc, roomId);
  const off = p.fromLeft + p.thickness;
  for (const it of doc.items) if (it.wallId === p.rightBack.id) {
    it.wallId = p.leftBack.id;
    it.position += off;
  }
  for (const nt of doc.drawNotes ?? [])
    if (nt.anchor.on === 'wall' && nt.anchor.wallId === p.rightBack.id) nt.anchor = { ...nt.anchor, wallId: p.leftBack.id, x: nt.anchor.x + off };
  const gone = new Set([p.sideL.id, p.end.id, p.sideR.id, p.rightBack.id]);
  doc.items = doc.items.filter((it) => !gone.has(it.wallId));
  doc.drawNotes = doc.drawNotes?.filter((nt) => !(nt.anchor.on === 'wall' && gone.has(nt.anchor.wallId)));
  // One back wall again, the left back wall's. Walked clockwise it comes first of the five and takes the right back
  // wall's turn; walked the other way it was last (its turn is already right) and takes the right back wall's place.
  const all = roomWalls(doc, roomId);
  const iR = all.findIndex((w) => w.id === p.rightBack.id);
  p.leftBack.length = p.total;
  if (g.clockwise) p.leftBack.turn = p.rightBack.turn;
  const kept = all.filter((w) => !gone.has(w.id) && (g.clockwise || w.id !== p.leftBack.id));
  if (!g.clockwise) kept.splice(all.slice(0, iR).filter((w) => !gone.has(w.id) && w.id !== p.leftBack.id).length, 0, p.leftBack);
  renumber(doc, roomId, kept);
}

/** Where a partition picked in the + grid goes on the tapped wall: centered on the tap, tight to a tub or shower end within 12″. */
export function partitionSpot(doc: JobDoc, wall: Wall, u: number, thickness = 4.5): number {
  let from = u - thickness / 2;
  for (const it of doc.items) {
    if (it.wallId !== wall.id || (it.type !== 'tub' && it.type !== 'shower') || it.status === 'remove') continue;
    const a = it.position;
    const b = it.position + it.width;
    if (Math.abs(u - b) <= 12) from = b;
    else if (Math.abs(u - a) <= 12) from = a - thickness;
  }
  return Math.max(1, Math.min(from, wall.length - thickness - 1));
}
