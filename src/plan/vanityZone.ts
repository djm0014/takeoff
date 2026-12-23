/**
 * The vanity zone detail (owner, Dec 22; docs/details-plan.md step 2): the stretch of wall around a vanity, floor to
 * ceiling, fully dimensioned. The full wall elevation shows everything with few dimensions; this carries them.
 *
 * The zone reaches out each side to the nearest thing on that side (owner: "detail should go to the nearest object
 * like you're saying. 24" if no object"): the wall's corner, a toilet, a tub or shower (on this wall or the next one,
 * seen from the side), a door's casing, a window; or 24″ past the vanity's group when nothing is closer.
 */
import type { JobDoc, Wall } from '../data/model';
import { readVanity, vanityItemOf } from '../vanity/bind';
import { vanityExtras } from '../vanity/extras';
import { solve, type VanityResult } from '../vanity/solve';
import { designOn, drawExisting, type ExistingOpts } from './elevation';
import { casingShown, outline, toiletCenter } from './items';
import { endWall, isPoint } from './points';

/** How far the zone reaches past the vanity's group when nothing is closer. */
export const ZONE_REACH = 24;
/** How much of a thing at the zone's edge shows past it, cut off. */
const CUT_SHOW = 6;

/** Where the zone stops on one side: along the wall, and what's there ('' = nothing within 24″). */
export interface ZoneStop {
  at: number;
  what: string;
}

export interface VanityZone {
  /** The vanity and what goes with it (top, mirror or cabinet, light, sconces, built-in cabinet), along the wall. */
  a: number;
  b: number;
  left: ZoneStop;
  right: ZoneStop;
  /** What the drawing shows along the wall: the zone, plus a little of a thing cut off at its edge. */
  from: number;
  to: number;
}

/** Things on the wall the zone stops at, [left, right] along it, with their names. */
function obstacles(doc: JobDoc, wall: Wall, group: Set<string>): { a: number; b: number; what: string }[] {
  const out: { a: number; b: number; what: string }[] = [];
  for (const it of designOn(doc, wall)) {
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

/** The zone around a wall's vanity, or null when the wall has none. */
export function vanityZone(doc: JobDoc, wall: Wall): VanityZone | null {
  const v = vanityItemOf(doc, wall.id);
  if (!v) return null;
  const L = wall.length;
  const [ta, tb] = outline(v, L);
  let a = ta;
  let b = tb;
  const group = new Set([v.id]);
  for (const x of vanityExtras(doc, wall)) {
    a = Math.min(a, x.position);
    b = Math.max(b, x.position + x.width);
  }
  // A mirror or cabinet placed on the plan over the vanity goes with it.
  for (const it of designOn(doc, wall)) {
    if ((it.type === 'mirror' || it.type === 'medicine-cabinet') && it.position < tb && it.position + it.width > ta) {
      group.add(it.id);
      a = Math.min(a, it.position);
      b = Math.max(b, it.position + it.width);
    }
  }
  const obs = obstacles(doc, wall, group);
  const leftHit = obs.filter((o) => o.b <= a + 0.01).reduce<ZoneStop>((m, o) => (o.b > m.at ? { at: o.b, what: o.what } : m), { at: 0, what: 'Corner' });
  const rightHit = obs.filter((o) => o.a >= b - 0.01).reduce<ZoneStop>((m, o) => (o.a < m.at ? { at: o.a, what: o.what } : m), { at: L, what: 'Corner' });
  const left = a - leftHit.at <= ZONE_REACH ? leftHit : { at: Math.max(0, a - ZONE_REACH), what: '' };
  const right = rightHit.at - b <= ZONE_REACH ? rightHit : { at: Math.min(L, b + ZONE_REACH), what: '' };
  const from = left.what && left.what !== 'Corner' ? Math.max(0, left.at - CUT_SHOW) : left.at;
  const to = right.what && right.what !== 'Corner' ? Math.min(L, right.at + CUT_SHOW) : right.at;
  return { a, b, left, right, from, to };
}

const r2 = (n: number) => Math.round(n * 100) / 100;

/** The vanity zone detail drawing: the one wall drawing (`drawExisting`) over the zone, with the wall views' Dims
 * (owner, Dec 22: "they should also match the style and color of the rest of the app and have the ability to project
 * the dashed line to the level ... put the named string on the left like the rest of the app"). */
/** `hold`: the frame to keep (while something drags, so the drawing doesn't jump under the finger). */
export function drawVanityZone(doc: JobDoc, wall: Wall, ceiling: number, o: ExistingOpts = {}, hold: VanityZone | null = null): { svg: string; vb: string; zone: VanityZone } | null {
  const z = hold ?? vanityZone(doc, wall);
  if (!z) return null;
  let R: VanityResult | null = null;
  try {
    R = solve(readVanity(doc, wall.id));
  } catch {
    /* the vanity layout can't be worked out yet: the plan's vanity alone */
  }
  const v = vanityItemOf(doc, wall.id)!;
  const H = Math.max(ceiling, 60);
  const Wz = z.to - z.from;
  const fs = Math.max(Wz, H) / 30;
  const cls = R ? R.cls : [v.position + v.width / 2];
  // The vanity layout's own heights, each with where its dashed line goes.
  const heights: { at: number; x: number; label: string }[] = [];
  if (R) {
    heights.push({ at: R.counter, x: R.x0, label: R.ped ? 'Sink rim' : 'Counter' });
    if (R.bs > 0) heights.push({ at: R.bsTop, x: R.x0, label: 'Splash' });
    heights.push({ at: R.fTop, x: cls[0]!, label: 'Faucet top' });
  }
  const base = drawExisting(doc, wall, ceiling, {
    mep: 'plumbing',
    plates: true,
    dims: true,
    ...o,
    design: true,
    fs,
    zone: { from: z.from, to: z.to, heights, stops: [z.left.at, z.right.at, ...cls], cls: [z.left.at, ...cls, z.right.at].filter((x, i, a) => i === 0 || x > a[i - 1]! + 0.01) },
  });
  const [vx, vy, vw, vh] = base.vb.split(' ').map(Number) as [number, number, number, number];
  // Only the zone shows: its stretch of wall top to bottom (with the strings under it). The heights column, left of
  // it, is drawn on its own: the wall past the break line doesn't show through it (owner, Dec 22).
  const colRe = /<g class="dz-col">[\s\S]*?<\/g>/g;
  const col = (base.svg.match(colRe) ?? []).join('');
  const body = base.svg.replace(colRe, '');
  // At a corner the wall's end line shows whole; at a break line nothing past it.
  const x0 = z.from > 0.05 ? z.from : z.from - fs * 0.4;
  const x1 = z.to < wall.length - 0.05 ? z.to : z.to + fs * 0.4;
  const clip = `<clipPath id="dzClip"><rect x="${r2(x0)}" y="${r2(vy)}" width="${r2(x1 - x0)}" height="${r2(vh)}"/></clipPath>`;
  // A break line where the zone cuts through the wall (not at a corner).
  const brk = (x: number) => `<path class="dz-brk" d="M${r2(x)} ${r2(-fs * 0.4)}V${r2(H * 0.45)}l${r2(fs * 0.4)} ${r2(fs * 0.4)}l${r2(-fs * 0.8)} ${r2(fs * 0.5)}l${r2(fs * 0.4)} ${r2(fs * 0.4)}V${r2(H + fs * 0.4)}"/>`;
  let edges = '';
  if (z.from > 0.05) edges += brk(z.from);
  if (z.to < wall.length - 0.05) edges += brk(z.to);
  return { svg: `<defs>${clip}</defs><g clip-path="url(#dzClip)">${body}</g>${col}${edges}`, vb: `${r2(vx)} ${r2(vy)} ${r2(Math.min(vw, z.to - vx + fs * 0.6))} ${r2(vh)}`, zone: z };
}
