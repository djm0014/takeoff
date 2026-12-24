/**
 * The shower valve wall detail (owner, Dec 24: "let's finish up with the shower valve/head zone detail";
 * docs/details-plan.md step 6): the tub's or shower's width on the wall with its valve, floor to ceiling, fully
 * dimensioned: the valve, head, handheld and spout, AFF, from the corner and off the valve's centerline.
 */
import type { Item, JobDoc, Wall } from '../data/model';
import { drawExisting, type ExistingOpts } from './elevation';
import { VALVE_SET, defaultPoints, endSpan, isPoint, kindOf, pointsOf } from './points';
import { zoneFrame, type ZoneStop } from './vanityZone';

export interface ValveZone {
  /** The tub or shower the valve is for. */
  fixture: Item;
  /** Its valve, head, handheld and spout on this wall: the placed points, or where they'd go when none are placed. */
  set: Item[];
  /** True when `set` is where they'd go (none placed yet). */
  typical: boolean;
  left: ZoneStop;
  right: ZoneStop;
  from: number;
  to: number;
}

/** A tub or shower's valve set: placed, or where `defaultPoints` would put it. */
function valveSet(doc: JobDoc, it: Item): { set: Item[]; typical: boolean } {
  const placed = pointsOf(doc, it).filter((p) => VALVE_SET.includes(kindOf(p)) && p.status !== 'remove');
  if (placed.length) return { set: placed, typical: false };
  return { set: defaultPoints(doc, it, 'new').filter((p) => VALVE_SET.includes(kindOf(p))), typical: true };
}

/** The valve zone on a wall: the tub or shower whose valve is on it, its width here. Null when no valve is on it. */
export function valveZone(doc: JobDoc, wall: Wall): ValveZone | null {
  for (const it of doc.items) {
    if ((it.type !== 'tub' && it.type !== 'shower') || it.status === 'remove') continue;
    const { set, typical } = valveSet(doc, it);
    // Loose valve points on this wall (added on the wall, not tied to the fixture) count when they sit in its span.
    const here = set.filter((p) => p.wallId === wall.id);
    if (!here.length) continue;
    let a: number;
    let b: number;
    if (it.wallId === wall.id) {
      a = it.position;
      b = it.position + it.width;
    } else {
      const e = (['left', 'right'] as const).map((s) => endSpan(doc, it, s)).find((x) => x?.wallId === wall.id);
      if (!e) continue;
      a = e.a;
      b = e.b;
    }
    a = Math.max(0, a);
    b = Math.min(wall.length, b);
    const loose = doc.items.filter((p) => isPoint(p) && p.wallId === wall.id && p.status !== 'remove' && !p.props.of && VALVE_SET.includes(kindOf(p)) && p.position >= a - 0.5 && p.position <= b + 0.5);
    const stop = (at: number): ZoneStop => ({ at, what: at < 0.05 || at > wall.length - 0.05 ? 'Corner' : '' });
    return { fixture: it, set: [...here, ...loose], typical, left: stop(a), right: stop(b), from: a, to: b };
  }
  return null;
}

/** The names of the valve set, for heights and the rough-in list. */
export const VALVE_NAMES: Record<string, string> = { valve: 'Valve', head: 'Shower head', handheld: 'Handheld', spout: 'Tub spout' };

/** The valve zone detail drawing: the one wall drawing over the zone, with the wall views' Dims. */
export function drawValveZone(doc: JobDoc, wall: Wall, ceiling: number, o: ExistingOpts = {}, hold: ValveZone | null = null): { svg: string; vb: string; zone: ValveZone } | null {
  const z = hold ?? valveZone(doc, wall);
  if (!z) return null;
  const H = Math.max(ceiling, 60);
  const fs = Math.max(z.to - z.from, H) / 30;
  const valve = z.set.find((p) => kindOf(p) === 'valve');
  // Centerlines: the valve, and the head or handheld when it isn't in line with it.
  const cls = [...new Set(z.set.filter((p) => p === valve || Math.abs(p.position - (valve?.position ?? p.position)) > 0.5).map((p) => Math.round(p.position * 16) / 16))].sort((x, y) => x - y);
  const heights: { at: number; x: number; label: string }[] = [];
  // The valve set's heights, named (placed, or where they'd go: drawExisting draws the trim there).
  for (const p of z.set) heights.push({ at: p.elevation ?? 0, x: p.position, label: VALVE_NAMES[kindOf(p)] ?? 'Point' });
  if (z.fixture.type === 'tub') heights.push({ at: typeof z.fixture.height === 'number' ? z.fixture.height : 15, x: z.from, label: 'Tub rim' });
  const base = drawExisting(doc, wall, ceiling, {
    mep: 'plumbing',
    plates: true,
    dims: true,
    // Plumbing switched on on screen: its own dimensions, once the valve is placed (the usual spots have no points).
    mepDims: o.mep !== undefined && !z.typical,
    ...o,
    design: true,
    fs,
    zone: { from: z.from, to: z.to, heights, stops: [z.from, z.to, ...cls], cls: [z.from, ...cls, z.to].filter((x, i, a) => i === 0 || x > a[i - 1]! + 0.01) },
  });
  return { ...zoneFrame(base, z, wall.length, H, fs), zone: z };
}
