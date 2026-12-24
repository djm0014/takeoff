/**
 * What's on a wall to either side of a thing (owner, Dec 22; docs/details-plan.md steps 2 and 4): where the vanity
 * zone stops, and what the sink's 15″ is measured to.
 */
import type { JobDoc, Wall } from '../data/model';
import { casingShown, toiletCenter } from './items';
import { endWall, isPoint } from './points';

/** Things on the wall the zone stops at, [left, right] along it, with their names. */
export function wallObstacles(doc: JobDoc, wall: Wall, group: Set<string>): { a: number; b: number; what: string }[] {
  const out: { a: number; b: number; what: string }[] = [];
  for (const it of doc.items.filter((i) => i.wallId === wall.id && i.status !== 'remove')) {
    if (group.has(it.id) || isPoint(it)) continue;
    const x0 = it.position;
    const x1 = it.position + it.width;
    switch (it.type) {
      case 'toilet': {
        const c = toiletCenter(it);
        out.push({ a: c - it.width / 2, b: c + it.width / 2, what: 'Toilet' });
        break;
      }
      case 'tub':
        out.push({ a: x0, b: x1, what: 'Tub' });
        break;
      case 'shower':
        out.push({ a: x0, b: x1, what: 'Shower' });
        break;
      case 'door': {
        const c = casingShown(it);
        out.push({ a: x0 - c, b: x1 + c, what: c > 0 ? 'Door casing' : 'Door' });
        break;
      }
      case 'window':
        out.push({ a: x0, b: x1, what: 'Window' });
        break;
      case 'vanity':
        out.push({ a: x0, b: x1, what: 'Vanity' });
        break;
      default:
        break;
    }
  }
  // A tub or shower on the next wall, seen from the side where it meets this one (Dec 21).
  for (const it of doc.items) {
    if ((it.type !== 'tub' && it.type !== 'shower') || it.status === 'remove' || it.wallId === wall.id) continue;
    for (const side of ['left', 'right'] as const) {
      const e = endWall(doc, it, side);
      if (e?.wallId === wall.id) out.push({ a: e.at - it.depth / 2, b: e.at + it.depth / 2, what: it.type === 'tub' ? 'Tub' : 'Shower' });
    }
  }
  return out;
}


/** Where a side stops: along the wall, and what's there ('' = the wall's corner). */
export interface SideStop {
  at: number;
  what: string;
}

/**
 * What the sink centerline's 15″ is measured to each side of a vanity (step 4: "checks that used the wall's ends
 * measure to the nearest thing in the zone instead"): the corner, or a tub, shower or another vanity nearer. A
 * toilet has its own check; a door or window isn't in the way.
 */
export function sinkSides(doc: JobDoc, wall: Wall, vanityId: string, x0: number, x1: number): { left: SideStop; right: SideStop } {
  const obs = wallObstacles(doc, wall, new Set([vanityId])).filter((o) => o.what === 'Tub' || o.what === 'Shower' || o.what === 'Vanity');
  const mid = (x0 + x1) / 2;
  const left = obs.filter((o) => o.b <= mid).reduce<SideStop>((m, o) => (o.b > m.at ? { at: o.b, what: o.what } : m), { at: 0, what: '' });
  const right = obs.filter((o) => o.a >= mid).reduce<SideStop>((m, o) => (o.a < m.at ? { at: o.a, what: o.what } : m), { at: wall.length, what: '' });
  return { left, right };
}
