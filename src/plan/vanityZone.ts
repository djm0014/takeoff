/**
 * The vanity zone detail (owner, Dec 22; docs/details-plan.md step 2): the stretch of wall around a vanity, floor to
 * ceiling, fully dimensioned. The full wall elevation shows everything with few dimensions; this carries them.
 *
 * The zone reaches out each side to the nearest thing on that side (owner: "detail should go to the nearest object
 * like you're saying. 24" if no object"): the wall's corner, a toilet, a tub or shower (on this wall or the next one,
 * seen from the side), a door's casing, a window; or 24″ past the vanity's group when nothing is closer.
 */
import type { JobDoc, Wall } from '../data/model';
import { formatInches } from '../lib/inches';
import { readVanity, vanityItemOf } from '../vanity/bind';
import { vanityExtras } from '../vanity/extras';
import { solve, type VanityResult } from '../vanity/solve';
import { designOn, drawExisting } from './elevation';
import { casingShown, outline, toiletCenter } from './items';
import { endWall, isPoint, kindOf, pointInfo, POINTS } from './points';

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
const fmt = (n: number) => formatInches(Math.round(n * 16) / 16);
const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');

/** The vanity zone detail drawing: the one wall drawing (`drawExisting`), cropped to the zone, with its dimensions. */
export function drawVanityZone(doc: JobDoc, wall: Wall, ceiling: number): { svg: string; vb: string; zone: VanityZone } | null {
  const z = vanityZone(doc, wall);
  if (!z) return null;
  let R: VanityResult | null = null;
  let D: ReturnType<typeof readVanity> | null = null;
  try {
    D = readVanity(doc, wall.id);
    R = solve(D);
  } catch {
    /* the vanity layout can't be worked out yet: the plan's vanity alone */
  }
  const v = vanityItemOf(doc, wall.id)!;
  const H = Math.max(ceiling, 60);
  const Wz = z.to - z.from;
  const fs = Math.max(Wz, H) / 34;
  const Y = (aff: number) => H - aff;
  const base = drawExisting(doc, wall, ceiling, { design: true, mep: 'plumbing', plates: true, fs });

  // Dimensions: a line with ticks at each end and its length.
  let d = '';
  const tick = fs * 0.45;
  const hDim = (x0: number, x1: number, aff: number, label?: string) => {
    if (x1 - x0 < 0.05) return;
    const y = Y(aff);
    d += `<path class="dz-ln" d="M${r2(x0)} ${r2(y)}H${r2(x1)}M${r2(x0 - tick)} ${r2(y + tick)}L${r2(x0 + tick)} ${r2(y - tick)}M${r2(x1 - tick)} ${r2(y + tick)}L${r2(x1 + tick)} ${r2(y - tick)}"/>`;
    d += `<text class="dz-t" x="${r2((x0 + x1) / 2)}" y="${r2(y - fs * 0.35)}" font-size="${r2(fs * 0.8)}" text-anchor="middle">${esc(label ?? fmt(x1 - x0))}</text>`;
  };
  const vDim = (x: number, lo: number, hi: number) => {
    if (hi - lo < 0.05) return;
    d += `<path class="dz-ln" d="M${r2(x)} ${r2(Y(lo))}V${r2(Y(hi))}M${r2(x - tick)} ${r2(Y(lo) + tick)}L${r2(x + tick)} ${r2(Y(lo) - tick)}M${r2(x - tick)} ${r2(Y(hi) + tick)}L${r2(x + tick)} ${r2(Y(hi) - tick)}"/>`;
    const ym = (Y(lo) + Y(hi)) / 2;
    d += `<text class="dz-t" x="${r2(x - fs * 0.35)}" y="${r2(ym)}" font-size="${r2(fs * 0.8)}" text-anchor="middle" transform="rotate(-90 ${r2(x - fs * 0.35)} ${r2(ym)})">${esc(fmt(hi - lo))}</text>`;
  };
  const ext = (x: number, y0: number, y1: number) => (d += `<path class="dz-ext" d="M${r2(x)} ${r2(y0)}V${r2(y1)}"/>`);

  // Along the floor: the zone's ends, the vanity (or its top), the sink centerlines.
  const vx0 = R ? R.x0 : v.position;
  const vx1 = R ? R.x1 : v.position + v.width;
  const cls = R ? R.cls : [v.position + v.width / 2];
  const row1 = -fs * 2.2;
  const row2 = -fs * 4.6;
  const stops = [z.left.at, vx0, ...cls, vx1, z.right.at].sort((p, q) => p - q);
  for (const x of stops) ext(x, Y(0) + fs * 0.3, Y(row1) + tick * 2);
  for (let i = 1; i < stops.length; i++) hDim(stops[i - 1]!, stops[i]!, row1);
  // Each sink's centerline to each side of the zone, and what's there.
  const c0 = cls[0]!;
  const cn = cls[cls.length - 1]!;
  hDim(z.left.at, c0, row2);
  hDim(cn, z.right.at, row2);
  ext(z.left.at, Y(row1), Y(row2) + tick * 2);
  ext(z.right.at, Y(row1), Y(row2) + tick * 2);
  ext(c0, Y(row1), Y(row2) + tick * 2);
  if (cn !== c0) ext(cn, Y(row1), Y(row2) + tick * 2);
  const what = (s: ZoneStop) => (s.what ? s.what : `${ZONE_REACH}″ past`);
  d += `<text class="dz-w" x="${r2(z.left.at)}" y="${r2(Y(row2) + fs * 1.5)}" font-size="${r2(fs * 0.75)}" text-anchor="start">${esc(what(z.left))}</text>`;
  d += `<text class="dz-w" x="${r2(z.right.at)}" y="${r2(Y(row2) + fs * 1.5)}" font-size="${r2(fs * 0.75)}" text-anchor="end">${esc(what(z.right))}</text>`;
  for (const c of cls) d += `<path class="dz-cl" d="M${r2(c)} ${r2(Y(0) + fs * 0.3)}V${r2(Y(Math.min(H, (R?.fTop ?? 40) + 8)))}"/>`;

  // Heights up the right side: each with what it's the height of (AFF), and the chain of them up the left.
  const hs: { at: number; label: string }[] = [];
  if (R) {
    hs.push({ at: R.counter, label: R.ped ? 'Sink rim' : 'Counter' });
    if (R.bs > 0) hs.push({ at: R.bsTop, label: 'Splash' });
    hs.push({ at: R.fTop, label: 'Faucet top' });
    for (const m of R.mirs.slice(0, 1)) hs.push({ at: m.b, label: D?.mir === 'surf' || D?.mir === 'rec' ? 'Cabinet bottom' : 'Mirror bottom' }, { at: m.t, label: D?.mir === 'surf' || D?.mir === 'rec' ? 'Cabinet top' : 'Mirror top' });
    for (const l of R.lights.slice(0, 1)) hs.push({ at: l.box, label: 'Light box' });
    for (const s of R.sconces.slice(0, 1)) hs.push({ at: s.box, label: 'Sconce box' });
    if (R.cab) hs.push({ at: R.cab.t, label: 'Cabinet top' });
  } else hs.push({ at: v.height ?? 34, label: 'Vanity top' });
  // The plumbing and electrical points in the zone (drain, supplies, outlets, switches): their height, and how far
  // off the sink's centerline.
  const pts = designOn(doc, wall).filter((p) => isPoint(p) && pointInfo(p).place === 'wall' && p.position >= z.from - 0.01 && p.position <= z.to + 0.01);
  const near = (x: number) => cls.reduce((m, c) => (Math.abs(x - c) < Math.abs(x - m) ? c : m), c0);
  for (const p of pts) {
    const k = kindOf(p);
    if (k === 'valve' || k === 'head' || k === 'handheld' || k === 'spout') continue;
    const aff = p.elevation ?? 0;
    const off = p.position - near(p.position);
    const side = Math.abs(off) < 0.05 ? 'on ℄' : `${fmt(Math.abs(off))} ${off < 0 ? 'L' : 'R'} of ℄`;
    const tx = p.position + fs * 1.1;
    d += `<text class="dz-p" x="${r2(tx)}" y="${r2(Y(aff) - fs * 0.15)}" font-size="${r2(fs * 0.62)}">${esc(`${POINTS[k].tag} ${fmt(aff)} AFF`)}</text>`;
    d += `<text class="dz-p" x="${r2(tx)}" y="${r2(Y(aff) + fs * 0.6)}" font-size="${r2(fs * 0.62)}">${esc(side)}</text>`;
  }
  hs.push({ at: H, label: 'Ceiling' });
  const uniq = hs.filter((x, i) => x.at > 0.05 && hs.findIndex((y) => Math.abs(y.at - x.at) < 0.05) === i).sort((p, q) => p.at - q.at);
  const xr = z.to + fs * 1.2;
  let lastY = Infinity;
  for (const x of uniq) {
    const y = Y(x.at);
    // Keep the words apart where heights are close; the leader shows which line it is.
    const ty = Math.min(y, lastY - fs * 1.05);
    lastY = ty;
    d += `<path class="dz-ext" d="M${r2(z.to)} ${r2(y)}H${r2(xr)}L${r2(xr + fs * 0.6)} ${r2(ty)}"/>`;
    d += `<text class="dz-h" x="${r2(xr + fs * 0.8)}" y="${r2(ty + fs * 0.28)}" font-size="${r2(fs * 0.72)}">${esc(`${x.label} ${fmt(x.at)}`)}</text>`;
  }
  const xl = z.from - fs * 1.6;
  const lv = [0, ...uniq.map((x) => x.at)];
  for (let i = 1; i < lv.length; i++) vDim(xl, lv[i - 1]!, lv[i]!);
  for (const x of uniq) ext(xl - tick, Y(x.at), Y(x.at));
  d += `<path class="dz-ext" d="M${r2(xl - tick)} ${r2(Y(0))}H${r2(z.from)}"/>`;

  // The mirror's and the light's widths, over them.
  if (R) {
    const m = R.mirs[0];
    // Inside the mirror, low: over it the light bar sits close.
    if (m) hDim(m.x, m.x + m.w, m.b + (m.t - m.b) * 0.22);
    const l = R.lights[0];
    if (l) hDim(l.x, l.x + l.w, l.b + l.h + fs * 0.9);
  }

  // The zone's edges: a break line where it cuts through the wall (not at a corner).
  const brk = (x: number) => `<path class="dz-brk" d="M${r2(x)} ${r2(-fs * 0.6)}V${r2(H * 0.45)}l${r2(fs * 0.5)} ${r2(fs * 0.5)}l${r2(-fs)} ${r2(fs * 0.6)}l${r2(fs * 0.5)} ${r2(fs * 0.5)}V${r2(H + fs * 0.6)}"/>`;
  const clip = `<clipPath id="dzClip"><rect x="${r2(z.from)}" y="${r2(-fs)}" width="${r2(Wz)}" height="${r2(H + fs * 2)}"/></clipPath>`;
  let edges = '';
  if (z.from > 0.05) edges += brk(z.from);
  if (z.to < wall.length - 0.05) edges += brk(z.to);
  const left = fs * 4.2;
  const right = fs * 11;
  const top = fs * 1.5;
  const bottom = fs * 7;
  const vb = `${r2(z.from - left)} ${r2(-top)} ${r2(Wz + left + right)} ${r2(H + top + bottom)}`;
  return { svg: `<defs>${clip}</defs><g clip-path="url(#dzClip)">${base.svg}</g>${edges}<g class="dz">${d}</g>`, vb, zone: z };
}
