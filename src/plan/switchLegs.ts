/**
 * Switch legs (owner, Dec 11: "curved lines from the switch to the fixture,
 * similar to how electrical plans actually work"). A switch keeps the ids of
 * what it turns on in `props.controls`; the electrical plan draws a curved
 * dashed line from the switch to the nearest of them, then on fixture to
 * fixture, the way a hand-drawn plan does.
 */
import type { Item, JobDoc } from '../data/model';
import type { Pt } from './geometry';
import { SWITCHED, isPoint, kindOf } from './points';

export const isSwitch = (it: Item): boolean => isPoint(it) && kindOf(it) === 'switch';
export const isSwitched = (it: Item): boolean => isPoint(it) && SWITCHED.includes(kindOf(it));

/** The ids a switch turns on (as stored; some may be gone). */
export function controlsOf(sw: Item): string[] {
  const c = sw.props.controls;
  return Array.isArray(c) ? c.filter((x): x is string => typeof x === 'string') : [];
}

/** Turn one fixture on or off this switch. */
export function toggleControl(sw: Item, id: string): void {
  const now = controlsOf(sw);
  const next = now.includes(id) ? now.filter((x) => x !== id) : [...now, id];
  if (next.length) sw.props.controls = next;
  else delete sw.props.controls;
}

/** The switches that turn this fixture on. */
export const switchesFor = (doc: JobDoc, fixture: Item): Item[] => doc.items.filter((i) => isSwitch(i) && controlsOf(i).includes(fixture.id));

/**
 * A new light or fan: when the room has one switch of the same kind of work
 * (existing with existing, new with new), it goes on that switch.
 */
export function autoSwitch(doc: JobDoc, fixture: Item): void {
  const sws = doc.items.filter((i) => isSwitch(i) && i.status === fixture.status);
  if (sws.length === 1) toggleControl(sws[0]!, fixture.id);
}

/** From the switch to the nearest fixture, then on to the nearest one left: the runs to draw. */
export function legChain(from: Pt, to: Pt[]): [Pt, Pt][] {
  const left = [...to];
  const out: [Pt, Pt][] = [];
  let at = from;
  while (left.length) {
    let k = 0;
    for (let i = 1; i < left.length; i++) if (Math.hypot(left[i]!.x - at.x, left[i]!.y - at.y) < Math.hypot(left[k]!.x - at.x, left[k]!.y - at.y)) k = i;
    const p = left.splice(k, 1)[0]!;
    out.push([at, p]);
    at = p;
  }
  return out;
}

const r2 = (n: number) => Math.round(n * 100) / 100;

/** A curved run from a to b: an arc bowed to one side by a fifth of its length. */
export function legPath(a: Pt, b: Pt): string {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const k = 0.2;
  const cx = (a.x + b.x) / 2 - dy * k * 2;
  const cy = (a.y + b.y) / 2 + dx * k * 2;
  return `M${r2(a.x)} ${r2(a.y)}Q${r2(cx)} ${r2(cy)} ${r2(b.x)} ${r2(b.y)}`;
}
