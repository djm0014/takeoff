/**
 * MEP dimensions on the floor plan (owner, Dec 24, `docs/mep-dimensions.md`): a floor or ceiling thing (flange,
 * drains, exhaust fan, registers, overhead lights) gets its X and Y to the two nearest walls, square to the room, to
 * the finished face; several lights in a row get the space between them. Outlets and switches go along their wall to
 * the nearest corner, door casing or side of the vanity (`wallRefs`).
 */
import type { Pt, RoomGeom } from './geometry';

export interface PlanSpot {
  p: Pt;
  /** An overhead light: lights in a line are dimensioned between each other. */
  light?: boolean;
}

/** One dimension on the plan: from `a` to `b`, `len` long. */
export interface PlanDim {
  a: Pt;
  b: Pt;
  len: number;
  /** `b` is on a wall face (its end gets the tick there). */
  toWall: boolean;
}

const dotp = (a: Pt, b: Pt) => a.x * b.x + a.y * b.y;

/** How far from `p` along `dir` to the first finished face of the room, or null. */
export function rayToFace(room: RoomGeom, p: Pt, dir: Pt): number | null {
  const poly = room.inner;
  let best: number | null = null;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]!;
    const b = poly[(i + 1) % poly.length]!;
    const e = { x: b.x - a.x, y: b.y - a.y };
    const den = dir.x * e.y - dir.y * e.x;
    if (Math.abs(den) < 1e-9) continue;
    const w = { x: a.x - p.x, y: a.y - p.y };
    const t = (w.x * e.y - w.y * e.x) / den;
    const s = (w.x * dir.y - w.y * dir.x) / den;
    if (t > 1e-6 && s >= -1e-6 && s <= 1 + 1e-6 && (best === null || t < best)) best = t;
  }
  return best;
}

/** The plan's X and Y for these spots, square to wall 1 and across it. */
export function planXY(room: RoomGeom, spots: PlanSpot[]): PlanDim[] {
  const w0 = room.walls[0];
  if (!w0 || !room.closed) return [];
  const axes = [w0.dirU, w0.dirV];
  const out: PlanDim[] = [];
  const seen = new Set<string>();
  const add = (d: PlanDim, axis: number) => {
    const A = axes[axis]!;
    const B = axes[1 - axis]!;
    const k = `${axis}:${[dotp(d.a, A), dotp(d.b, A)].map((x) => Math.round(x)).sort((x, y) => x - y).join(',')}${d.toWall ? '' : ':' + Math.round(dotp(d.a, B))}`;
    // The same run already dimensioned (a grid of lights: the second row's spacing matches the first's).
    if (d.len < 1 / 32 || seen.has(k)) return;
    seen.add(k);
    out.push(d);
  };
  /** To the nearer wall along an axis, either way. */
  const toWall = (p: Pt, axis: number): PlanDim | null => {
    const A = axes[axis]!;
    let best: PlanDim | null = null;
    for (const sg of [1, -1]) {
      const dir = { x: A.x * sg, y: A.y * sg };
      const t = rayToFace(room, p, dir);
      if (t !== null && (!best || t < best.len)) best = { a: p, b: { x: p.x + dir.x * t, y: p.y + dir.y * t }, len: t, toWall: true };
    }
    return best;
  };
  const done = [new Set<PlanSpot>(), new Set<PlanSpot>()];
  // Lights in a line: one dimension to the wall from the end nearer it, then the space between each.
  const lights = spots.filter((s) => s.light);
  for (const axis of [0, 1]) {
    const A = axes[axis]!;
    const B = axes[1 - axis]!;
    const rows: PlanSpot[][] = [];
    for (const l of lights) {
      const row = rows.find((r) => Math.abs(dotp(r[0]!.p, B) - dotp(l.p, B)) < 1);
      if (row) row.push(l);
      else rows.push([l]);
    }
    for (const row of rows.filter((r) => r.length > 1)) {
      row.sort((x, y) => dotp(x.p, A) - dotp(y.p, A));
      const ends = [toWall(row[0]!.p, axis), toWall(row[row.length - 1]!.p, axis)].filter((d): d is PlanDim => !!d);
      const near = ends.sort((x, y) => x.len - y.len)[0];
      if (near) add(near, axis);
      for (let i = 1; i < row.length; i++) {
        const a = row[i - 1]!.p;
        const b = row[i]!.p;
        add({ a, b, len: Math.abs(dotp(b, A) - dotp(a, A)), toWall: false }, axis);
      }
      row.forEach((l) => done[axis]!.add(l));
    }
  }
  for (const sp of spots) {
    for (const axis of [0, 1]) {
      if (done[axis]!.has(sp)) continue;
      const d = toWall(sp.p, axis);
      if (d) add(d, axis);
    }
  }
  return out;
}

/** Along a wall: the places a tape hooks for an outlet or switch: the corners, door casings, the vanity's sides. */
export function nearestRef(u: number, refs: number[]): number {
  return refs.reduce((a, b) => (Math.abs(b - u) < Math.abs(a - u) ? b : a));
}
