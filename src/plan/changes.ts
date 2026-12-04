/**
 * The plumbing and electrical changes list (existing → demo → design, step 3):
 * each new fixture's points tied to the existing points that stay. Within 1″
 * both ways is "no change" (owner, Nov 29; may change after testing); otherwise
 * "move the sink drain 3″ right". The distances are the paper answer: the
 * field tweaks them ("it could be 3.5″ or 2-3/8″ in reality ... or it could be
 * perfect and 3″ is exact").
 */
import type { Item, JobDoc, Wall } from '../data/model';
import { formatInches } from '../lib/inches';
import { toLocal, toPlan, type Pt, type WallGeom } from './geometry';
import { isFixture, isWallHung, itemName, roughIn } from './items';
import { POINTS, defaultPoints, isPoint, kindOf, newPoint, pointsOf, type PointKind, type Trade } from './points';
import { geometry, roomWalls } from './room';
import { readVanity } from '../vanity/bind';
import { solve as solveVanity, vOf } from '../vanity/solve';

/** Within this, both along the wall and up or out, a point is reused as is. */
export const NO_CHANGE = 1;

export type ChangeAction = 'reuse' | 'move' | 'new' | 'unused' | 'cap' | 'check';

export interface Change {
  action: ChangeAction;
  trade: Trade;
  text: string;
  /** For the drawing: where an existing point is, and where it goes (plan coordinates). */
  from?: Pt;
  to?: Pt;
  /** The wall the change is on, for the wall screen. */
  wallId?: string;
}

/** Kinds that can stand in for each other (a tub drain reused for a shower drain). */
const family = (k: PointKind): string => (k === 'tubDrain' || k === 'showerDrain' ? 'drain' : k);

const f = (v: number) => formatInches(Math.round(v * 8) / 8);
const lower = (k: PointKind) => POINTS[k].name.toLowerCase();

export interface Changes {
  list: Change[];
  counts: Record<ChangeAction, number>;
}

export function planChanges(doc: JobDoc): Changes {
  const counts: Record<ChangeAction, number> = { reuse: 0, move: 0, new: 0, unused: 0, cap: 0, check: 0 };
  const list: Change[] = [];
  const room = doc.rooms[0];
  if (!room) return { list, counts };
  const walls = roomWalls(doc, room.id);
  if (walls.length < 3) return { list, counts };
  let g;
  try {
    g = geometry(doc, room.id);
  } catch {
    return { list, counts };
  }
  const idx = new Map(walls.map((w, i) => [w.id, i]));
  const wg = (id: string): WallGeom | undefined => g.walls[idx.get(id) ?? -1];
  const num = (id: string) => (idx.get(id) ?? -1) + 1;
  const add = (c: Change) => {
    list.push(c);
    counts[c.action]++;
  };
  // Where a point sits: wall points on the wall's face, floor points out on the floor.
  const planPt = (p: Item): Pt | null => {
    const w = wg(p.wallId);
    if (!w) return null;
    return toPlan(w, p.position, POINTS[kindOf(p)].place !== 'wall' ? p.depth : 0);
  };

  const existing = doc.items.filter((i) => isPoint(i) && i.status === 'existing' && idx.has(i.wallId));
  const used = new Set<string>();

  // What the design needs: each new fixture's own points if placed, else its typical ones.
  const fixtures = doc.items.filter((i) => i.status === 'new' && idx.has(i.wallId) && (isFixture(i) || isWallHung(i)));
  for (const fx of fixtures) {
    const needs = needed(doc, fx, walls);
    for (const n of needs) {
      const k = kindOf(n);
      const info = POINTS[k];
      const w = wg(n.wallId);
      if (!w) continue;
      const target = planPt(n)!;
      // The nearest existing point of the same kind still free: same wall for wall points.
      let best: { p: Item; d: number } | null = null;
      for (const e of existing) {
        if (used.has(e.id) || family(kindOf(e)) !== family(k)) continue;
        if (info.place === 'wall' && e.wallId !== n.wallId) continue;
        const ep = planPt(e);
        if (!ep) continue;
        const d = Math.hypot(ep.x - target.x, ep.y - target.y) + (info.place === 'wall' ? Math.abs((e.elevation ?? 0) - (n.elevation ?? 0)) : 0);
        if (!best || d < best.d) best = { p: e, d };
      }
      const label = `${itemName(fx).toLowerCase()} (wall ${num(fx.wallId)})`;
      if (!best) {
        const where = info.place !== 'wall' ? `${f(n.position)} from the left corner of wall ${num(n.wallId)}, ${f(n.depth)} out` : `wall ${num(n.wallId)}, ${f(n.position)} from the left corner, ${f(n.elevation ?? 0)} AFF`;
        add({ action: 'new', trade: info.trade, text: `New ${lower(k)} for the ${label}: ${where}`, to: target, wallId: n.wallId });
        continue;
      }
      used.add(best.p.id);
      // The move, in the new point's wall frame: along the wall (right as you face it), and up or out.
      const ep = planPt(best.p)!;
      const loc = toLocal(w, ep);
      const du = n.position - loc.x;
      const dv = info.place !== 'wall' ? n.depth - loc.y : (n.elevation ?? 0) - (best.p.elevation ?? 0);
      const moves: string[] = [];
      if (Math.abs(du) > NO_CHANGE) moves.push(`${f(Math.abs(du))} ${du > 0 ? 'right' : 'left'}`);
      if (Math.abs(dv) > NO_CHANGE) moves.push(info.place !== 'wall' ? `${f(Math.abs(dv))} ${dv > 0 ? 'farther from' : 'closer to'} the wall` : `${f(Math.abs(dv))} ${dv > 0 ? 'up' : 'down'}`);
      if (!moves.length) add({ action: 'reuse', trade: info.trade, text: `${POINTS[k].name} for the ${label}: no change (reuse it)`, wallId: n.wallId });
      else add({ action: 'move', trade: info.trade, text: `Move the ${lower(kindOf(best.p))} ${moves.join(', ')} for the ${label}`, from: ep, to: target, wallId: n.wallId });
      // A new toilet on an existing flange: does the rough-in match?
      if (k === 'flange' && fx.type === 'toilet') {
        const flangeOut = info.place !== 'wall' ? loc.y : 0;
        if (Math.abs(roughIn(fx) - flangeOut) > NO_CHANGE && Math.abs(dv) > NO_CHANGE)
          add({ action: 'check', trade: 'plumbing', wallId: n.wallId, text: `The new toilet is a ${f(roughIn(fx))} rough-in; the flange is ${f(flangeOut)} from the wall. Move the flange or pick a ${f(Math.round(flangeOut))} toilet.` });
      }
    }
  }

  // Existing points the design doesn't use, and the ones capped in Demo.
  for (const e of existing) {
    if (used.has(e.id)) continue;
    // A point on a fixture that stays is still in use.
    const of = typeof e.props.of === 'string' ? doc.items.find((i) => i.id === e.props.of) : undefined;
    if (of && of.status === 'existing') continue;
    // A light box, outlet, switch, fan or register the design doesn't touch just stays; unused plumbing gets capped.
    if (POINTS[kindOf(e)].trade !== 'plumbing') {
      add({ action: 'reuse', trade: POINTS[kindOf(e)].trade, wallId: e.wallId, text: `${POINTS[kindOf(e)].name} on wall ${num(e.wallId)} (${f(e.position)} from the left corner) stays where it is` });
      continue;
    }
    add({ action: 'unused', trade: POINTS[kindOf(e)].trade, text: `${POINTS[kindOf(e)].name} on wall ${num(e.wallId)} (${f(e.position)} from the left corner) isn't used by the design: cap it, or move a fixture to it`, from: planPt(e) ?? undefined, wallId: e.wallId });
  }
  for (const c of doc.items.filter((i) => isPoint(i) && i.status === 'remove' && idx.has(i.wallId))) {
    add({ action: 'cap', trade: POINTS[kindOf(c)].trade, wallId: c.wallId, text: `Cap the ${lower(kindOf(c))} on wall ${num(c.wallId)} (${f(c.position)} from the left corner)` });
  }
  return { list, counts };
}

/**
 * The points a new fixture needs: the ones placed for it in Design, or its
 * typical ones (Key Dimensions). A new mirror or medicine cabinet needs a light
 * box on its centerline, 4″ above its top.
 */
function needed(doc: JobDoc, fx: Item, walls: Wall[]): Item[] {
  const own = pointsOf(doc, fx).filter((p) => p.status !== 'remove');
  if (own.length) return own;
  const wall = walls.find((w) => w.id === fx.wallId);
  // A vanity laid out on its wall: the vanity tab's sink centerlines, drain and supply heights, and light boxes.
  if (fx.type === 'vanity' && wall?.vanity) {
    try {
      const D = readVanity(doc, fx.wallId);
      const R = solveVanity(D);
      const v = (k: string) => vOf(D, k);
      const out: Item[] = [];
      for (const c of R.cls) {
        out.push(newPoint('sinkDrain', fx.wallId, 'new', c, v('drain'), fx.id));
        out.push(newPoint('sinkHot', fx.wallId, 'new', c - v('spread') / 2, v('sup'), fx.id));
        out.push(newPoint('sinkCold', fx.wallId, 'new', c + v('spread') / 2, v('sup'), fx.id));
      }
      for (const l of R.lights) out.push(newPoint('light', fx.wallId, 'new', l.c, l.box, fx.id));
      return out;
    } catch {
      /* fall back to the typical points */
    }
  }
  // A mirror over a vanity laid out on its wall: the vanity tab already places the light.
  if (isWallHung(fx) && wall?.vanity && doc.items.some((i) => i.wallId === fx.wallId && i.type === 'vanity' && i.status === 'new')) return [];
  if (isWallHung(fx)) {
    const c = fx.position + fx.width / 2;
    const top = (fx.elevation ?? 0) + (fx.height ?? 0);
    return walls.some((w) => w.id === fx.wallId) ? [newPoint('light', fx.wallId, 'new', c, top + 4, fx.id)] : [];
  }
  return defaultPoints(doc, fx, 'new');
}

/** The changes as text, to copy into a message for the plumber or electrician. */
export function changesText(doc: JobDoc): string {
  const { list } = planChanges(doc);
  const L = [`PLUMBING AND ELECTRICAL CHANGES · ${doc.job.name}`, `Within ${NO_CHANGE}″ is no change. Distances are from the plan: adjust on site.`];
  const sec = (t: string, a: ChangeAction[]) => {
    const xs = list.filter((c) => a.includes(c.action));
    if (!xs.length) return;
    L.push('', t);
    for (const c of xs) L.push('- ' + c.text);
  };
  sec('MOVE', ['move']);
  sec('NEW', ['new']);
  sec('CHECK', ['check']);
  sec('CAP', ['cap', 'unused']);
  sec('NO CHANGE', ['reuse']);
  if (!list.length) L.push('', 'No new fixtures in the design yet.');
  return L.join('\n');
}
