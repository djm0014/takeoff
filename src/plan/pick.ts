/**
 * What a tap on the plan meant (owner, Dec 18: "as more items get placed, the snaps and taps tend to hit the wrong
 * object ... in plan, trying to tap a wall to get to the elevation or another setting takes a couple of attempts").
 *
 * Not whatever is drawn on top under the finger: the thing nearest the middle of the fingertip, within its reach.
 * Inside a fixture counts as touching it; a bulkhead only by its outline (what's under it stays tappable); a wall by
 * its band. When two things are about as near, both come back so the screen can ask "which one?".
 */
import type { Id, Item, SectionCut, Wall } from '../data/model';
import { footprint } from './checks';
import { visibleIn, type PlanView } from './draw';
import { toPlan, type Pt, type RoomGeom } from './geometry';
import { bulkheadPoly, isBulkhead } from './bulkheads';
import { doorSize, isFixture, isOpening, isWallHung, itemName } from './items';
import { isPoint, pointInfo, pointName } from './points';
import { cutLine, SECTION_STUB } from './sections';
import { wallThickness } from './room';

export type Picked = { kind: 'item'; id: Id; name: string; d: number } | { kind: 'wall'; index: number; name: string; d: number } | { kind: 'section'; id: Id; name: string; d: number };

export interface PickInput {
  room: RoomGeom;
  walls: Wall[];
  items: Item[];
  view: PlanView;
  /** Points can be picked only with MEP on, and then only theirs (and nothing else). */
  pointsOk: ((it: Item) => boolean) | null;
  sections?: SectionCut[];
  /** The drawing's text size, as the plan draws it (points' rings scale with it). */
  fs: number;
}

const sub = (a: Pt, b: Pt): Pt => ({ x: a.x - b.x, y: a.y - b.y });
function distSeg(p: Pt, a: Pt, b: Pt): number {
  const ab = sub(b, a);
  const L2 = ab.x * ab.x + ab.y * ab.y || 1;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * ab.x + (p.y - a.y) * ab.y) / L2));
  return Math.hypot(p.x - a.x - ab.x * t, p.y - a.y - ab.y * t);
}
function inside(p: Pt, poly: Pt[]): boolean {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i]!;
    const b = poly[j]!;
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y || 1e-9) + a.x) c = !c;
  }
  return c;
}
const edgeDist = (p: Pt, poly: Pt[]) => Math.min(...poly.map((a, i) => distSeg(p, a, poly[(i + 1) % poly.length]!)));
const polyDist = (p: Pt, poly: Pt[]) => (inside(p, poly) ? 0 : edgeDist(p, poly));

/**
 * Everything within `reach` of the spot, nearest first. A wall gives way to a thing it's tied with (inside a vanity
 * against it is the vanity), by a fifth of the reach.
 */
export function pickAll(inp: PickInput, p: Pt, reach: number): Picked[] {
  const { room, walls, items, view, fs } = inp;
  const out: Picked[] = [];
  const idx = new Map(walls.map((w, i) => [w.id, i]));
  for (const it of items) {
    const k = idx.get(it.wallId);
    const wg = k === undefined ? undefined : room.walls[k];
    if (!wg || !visibleIn(view, it) || it.type === 'accessory') continue;
    if (isPoint(it)) {
      if (!inp.pointsOk || !inp.pointsOk(it)) continue;
      const c = toPlan(wg, it.position, pointInfo(it).place !== 'wall' ? it.depth : fs * 0.55);
      const d = Math.max(0, Math.hypot(p.x - c.x, p.y - c.y) - fs * 0.42);
      if (d <= reach) out.push({ kind: 'item', id: it.id, name: pointName(it), d });
      continue;
    }
    // With MEP on, only its points answer (owner, Dec 4).
    if (inp.pointsOk) continue;
    let d = Infinity;
    if (isBulkhead(it)) d = edgeDist(p, bulkheadPoly(it, wg));
    else if (isFixture(it)) d = polyDist(p, footprint(wg, it));
    else if (isWallHung(it)) {
      const dep = Math.max(it.depth, 1.5);
      d = polyDist(p, [toPlan(wg, it.position, 0), toPlan(wg, it.position + it.width, 0), toPlan(wg, it.position + it.width, dep), toPlan(wg, it.position, dep)]);
    } else if (isOpening(it)) {
      const t = wg.thickness;
      d = polyDist(p, [toPlan(wg, it.position, -t), toPlan(wg, it.position + it.width, -t), toPlan(wg, it.position + it.width, 0), toPlan(wg, it.position, 0)]);
      if (it.type === 'door') {
        // Its leaf, open into the room (or out).
        const left = it.props.hinge !== 'right';
        const hu = left ? it.position + 0.75 : it.position + it.width - 0.75;
        const sz = doorSize(it);
        const out2 = it.props.swing === 'out';
        d = Math.min(d, distSeg(p, toPlan(wg, hu, out2 ? -t : 0), toPlan(wg, hu, out2 ? -t - sz : sz)));
      }
    }
    if (d <= reach) out.push({ kind: 'item', id: it.id, name: itemName(it), d });
  }
  if (!inp.pointsOk) {
    room.walls.forEach((w) => {
      if (w.length <= 0) return;
      const d = polyDist(p, w.body) + reach * 0.2;
      if (d <= reach) out.push({ kind: 'wall', index: w.index, name: `Wall ${w.index + 1}`, d });
    });
    for (const cut of inp.sections ?? []) {
      const c = cutLine(room, walls, cut);
      if (!c) continue;
      const dir = { x: (c.b.x - c.a.x) / c.length, y: (c.b.y - c.a.y) / c.length };
      const ta = wallThickness(walls[c.wall]!) + fs * 1.1;
      const tb = wallThickness(walls[c.far]!) + fs * 1.1;
      const A = { x: c.a.x - dir.x * ta, y: c.a.y - dir.y * ta };
      const B = { x: c.b.x + dir.x * tb, y: c.b.y + dir.y * tb };
      const tip = Math.min(SECTION_STUB, c.length / 2);
      const a2 = { x: c.a.x + dir.x * tip, y: c.a.y + dir.y * tip };
      const b2 = { x: c.b.x - dir.x * tip, y: c.b.y - dir.y * tip };
      const d = Math.max(0, Math.min(distSeg(p, A, a2), distSeg(p, b2, B), Math.hypot(p.x - A.x, p.y - A.y) - fs * 0.55, Math.hypot(p.x - B.x, p.y - B.y) - fs * 0.55));
      if (d <= reach) out.push({ kind: 'section', id: cut.id, name: `Section ${cut.name}–${cut.name}`, d });
    }
  }
  return out.sort((a, b) => a.d - b.d);
}

/** The nearest, and whether it's too close to call: the others about as near (within a third of the reach). */
export function pick(inp: PickInput, p: Pt, reach: number): { best: Picked | null; close: Picked[] } {
  const all = pickAll(inp, p, reach);
  const best = all[0] ?? null;
  if (!best) return { best, close: [] };
  // Inside a thing, the wall behind it isn't in question.
  const close = all.filter((c) => c.d - best.d <= reach / 3 && !(best.kind === 'item' && best.d === 0 && c.kind === 'wall')).slice(0, 4);
  return { best, close: close.length > 1 ? close : [] };
}
