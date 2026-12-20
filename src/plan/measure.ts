/**
 * Measure on the floor plan (owner, Dec 15: "say I want to know how long from point A to point B so I can
 * decide on a shower pan size"). Tap two spots; each snaps to an inside corner, a wall's inside face, or a
 * door, window or fixture edge when the finger is close. Started on a wall face, the line holds square off
 * that wall and stops on the first face or edge it reaches, so it reads face to face across a shower.
 * Plan coordinates are inches.
 */
import type { Item, Wall } from '../data/model';
import { footprint } from './checks';
import { visibleIn } from './draw';
import type { Pt, RoomGeom } from './geometry';
import { isPlanItem } from './items';
import { bulkheadPoly, isBulkhead } from './bulkheads';
import type { PlanView } from './draw';

export type SnapKind = 'corner' | 'face' | 'edge' | 'free';

export interface Snap {
  p: Pt;
  kind: SnapKind;
  /** The wall whose inside face it's on (face snaps). */
  wall?: number;
}

interface Seg {
  a: Pt;
  b: Pt;
  wall?: number;
}

export interface Targets {
  corners: Pt[];
  faces: Seg[];
  edges: Seg[];
  /** Into the room from each wall's inside face. */
  normals: Pt[];
}

const sub = (a: Pt, b: Pt): Pt => ({ x: a.x - b.x, y: a.y - b.y });
const dot = (a: Pt, b: Pt) => a.x * b.x + a.y * b.y;
const len = (a: Pt) => Math.hypot(a.x, a.y);

/** The nearest point on a segment, and how far. */
function onSeg(s: Seg, p: Pt): { q: Pt; d: number } {
  const ab = sub(s.b, s.a);
  const L2 = dot(ab, ab) || 1;
  const t = Math.max(0, Math.min(1, dot(sub(p, s.a), ab) / L2));
  const q = { x: s.a.x + ab.x * t, y: s.a.y + ab.y * t };
  return { q, d: len(sub(p, q)) };
}

/** What can be snapped to: the room's corners and inside faces, and the outline of each thing in the view. */
export function measureTargets(room: RoomGeom, walls: Wall[], items: Item[], view: PlanView): Targets {
  const corners: Pt[] = [...room.inner];
  const faces: Seg[] = room.walls.filter((w) => w.length > 0).map((w) => ({ a: w.start, b: w.end, wall: w.index }));
  const normals = room.walls.map((w) => w.dirV);
  const edges: Seg[] = [];
  const idx = new Map(walls.map((w, i) => [w.id, i]));
  for (const it of items) {
    if (!isPlanItem(it) || !idx.has(it.wallId) || !visibleIn(view, it)) continue;
    const g = room.walls[idx.get(it.wallId)!];
    if (!g) continue;
    const fp = isBulkhead(it) ? bulkheadPoly(it, g) : footprint(g, it);
    corners.push(...fp);
    fp.forEach((a, i) => edges.push({ a, b: fp[(i + 1) % fp.length]! }));
  }
  return { corners, faces, edges, normals };
}

/**
 * Snap a tapped spot. A corner needs a close tap (half the reach); otherwise the nearest wall face or thing's
 * edge, a wall face winning a near tie; else where it was tapped.
 */
export function snapPoint(t: Targets, p: Pt, tol: number): Snap {
  let corner: Pt | null = null;
  let cd = tol / 2;
  for (const c of t.corners) {
    const d = len(sub(p, c));
    if (d <= cd) {
      cd = d;
      corner = c;
    }
  }
  if (corner) return { p: corner, kind: 'corner' };
  let best: Snap | null = null;
  let bd = Infinity;
  for (const s of t.faces) {
    const { q, d } = onSeg(s, p);
    if (d <= tol && d - tol * 0.25 < bd) {
      bd = d - tol * 0.25;
      best = { p: q, kind: 'face', wall: s.wall };
    }
  }
  for (const s of t.edges) {
    const { q, d } = onSeg(s, p);
    if (d <= tol && d < bd) {
      bd = d;
      best = { p: q, kind: 'edge' };
    }
  }
  return best ?? { p, kind: 'free' };
}

/** Where a ray from `o` along `dir` crosses a segment, as the distance along the ray (or null). */
function rayHit(o: Pt, dir: Pt, s: Seg): number | null {
  const e = sub(s.b, s.a);
  const den = dir.x * e.y - dir.y * e.x;
  if (Math.abs(den) < 1e-9) return null;
  const w = sub(s.a, o);
  const t = (w.x * e.y - w.y * e.x) / den;
  const u = (w.x * dir.y - w.y * dir.x) / den;
  return t > 0.05 && u >= -1e-6 && u <= 1 + 1e-6 ? t : null;
}

/** How far from `p` along `dir` to the first wall face (or null): the crosshair's lines run out to the walls. */
export function toFace(t: Targets, p: Pt, dir: Pt): number | null {
  let best: number | null = null;
  for (const f of t.faces) {
    const h = rayHit(p, dir, f);
    if (h !== null && (best === null || h < best)) best = h;
  }
  return best;
}

/**
 * The second spot. From a wall face the line holds square off that wall: the spot slides onto that line,
 * then onto the first face or edge the line crosses near it. Otherwise it snaps like the first.
 */
export function secondPoint(t: Targets, a: Snap, p: Pt, tol: number): Snap {
  if (a.kind !== 'face' || a.wall === undefined) return snapPoint(t, p, tol);
  const n = t.normals[a.wall]!;
  const along = dot(sub(p, a.p), n);
  if (along <= 0) return snapPoint(t, p, tol);
  const hits = [...t.faces.filter((s) => s.wall !== a.wall).map((s) => ({ s, face: true })), ...t.edges.map((s) => ({ s, face: false }))]
    .map(({ s, face }) => ({ d: rayHit(a.p, n, s), s, face }))
    .filter((h): h is { d: number; s: Seg; face: boolean } => h.d !== null);
  // The face or edge the line reaches nearest the finger, if it's close.
  let pick: (typeof hits)[number] | null = null;
  for (const h of hits) if (Math.abs(h.d - along) <= tol && (!pick || Math.abs(h.d - along) < Math.abs(pick.d - along))) pick = h;
  const d = pick ? pick.d : along;
  const q = { x: a.p.x + n.x * d, y: a.p.y + n.y * d };
  if (!pick) return { p: q, kind: 'free' };
  return pick.face ? { p: q, kind: 'face', wall: pick.s.wall } : { p: q, kind: 'edge' };
}

export function distance(a: Snap, b: Snap): number {
  return len(sub(b.p, a.p));
}

/**
 * Stud to stud, when both ends are on wall faces: the finish (board, tile) on each wall added back. What a
 * shower pan or a framed opening is sized to.
 */
export function studToStud(a: Snap, b: Snap, walls: Wall[]): number | null {
  if (a.kind !== 'face' || b.kind !== 'face' || a.wall === undefined || b.wall === undefined) return null;
  const fa = walls[a.wall]?.finishThickness ?? 0;
  const fb = walls[b.wall]?.finishThickness ?? 0;
  if (!fa && !fb) return null;
  return distance(a, b) + fa + fb;
}

/**
 * What snaps on a wall's elevation (owner, Dec 20: Measure on the wall screens too), in the drawing's units: x along
 * the wall from its left corner, y down from the ceiling line (the drawing's y = H − AFF). The floor, the ceiling and
 * the two ends are the faces (measuring holds square off them); each thing's box (`[left, right, bottom, top]`, AFF)
 * gives corners and edges.
 */
export function elevationTargets(W: number, H: number, boxes: [number, number, number, number][]): Targets {
  const P = (x: number, aff: number): Pt => ({ x, y: H - aff });
  const faces: Seg[] = [
    { a: P(0, 0), b: P(W, 0), wall: 0 }, // floor
    { a: P(0, H), b: P(W, H), wall: 1 }, // ceiling
    { a: P(0, 0), b: P(0, H), wall: 2 }, // left end
    { a: P(W, 0), b: P(W, H), wall: 3 }, // right end
  ];
  const normals: Pt[] = [{ x: 0, y: -1 }, { x: 0, y: 1 }, { x: 1, y: 0 }, { x: -1, y: 0 }];
  const corners: Pt[] = [P(0, 0), P(W, 0), P(0, H), P(W, H)];
  const edges: Seg[] = [];
  for (const [x0, x1, b, t] of boxes) {
    const c = [P(x0, b), P(x1, b), P(x1, t), P(x0, t)];
    corners.push(...c);
    c.forEach((a, i) => edges.push({ a, b: c[(i + 1) % 4]! }));
  }
  return { corners, faces, edges, normals };
}

/** The crosshair's spot on a wall in words: from the nearer end, and AFF. */
export function elevationWords(W: number, H: number, q: Pt, fmt: (n: number) => string): string {
  const x = Math.max(0, q.x);
  const side = x <= W - x ? `${fmt(x)} from left` : `${fmt(Math.max(0, W - x))} from right`;
  return `${side} · ${fmt(Math.max(0, H - q.y))} AFF`;
}

/** Like `toFace`, with which face it reached: the crosshair's words name the wall (owner, Dec 20: the exhaust fan). */
export function toFaceWall(t: Targets, p: Pt, dir: Pt): { d: number; wall?: number } | null {
  let best: { d: number; wall?: number } | null = null;
  for (const f of t.faces) {
    const h = rayHit(p, dir, f);
    if (h !== null && (!best || h < best.d)) best = { d: h, wall: f.wall };
  }
  return best;
}
