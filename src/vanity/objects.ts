/**
 * The things on a vanity wall you can tap on the drawing (owner, Dec 1, 2026):
 * what was tapped, and which fields its sheet shows. Fields shared with the
 * floor plan (where the vanity and toilet sit, the existing drain and light
 * box) start locked; unlocking one changes it on the floor plan too.
 */
import type { Trade } from '../plan/points';
import { vanityKind, type VanityKind } from './pics';
import type { VanityD } from './settings';

const KIND_TITLE: Record<VanityKind, string> = { floor: 'Vanity', float: 'Floating vanity', wall: 'Wall-mounted sink', ped: 'Pedestal sink' };
export const kindTitle = (D: VanityD) => KIND_TITLE[vanityKind(D)];
import { optOf, vOf, type VanityResult } from './solve';

export type ObjKey = 'mirror' | 'light' | 'sconce' | 'lightbox' | 'faucet' | 'plumb' | 'vanity' | 'toilet' | 'outlet' | 'bidet' | 'wallout' | 'cab';

export interface ObjDef {
  title: (D: VanityD) => string;
  /** Icon name (src/plan/icons.ts). */
  icon: string;
  /** Fields that live on the floor plan: shown locked until unlocked. */
  locked: string[];
  /** The few fields most often changed, shown first. */
  fields: string[];
  /** The rest, under More. */
  more: string[];
  /** Can be centered up and down between two things. */
  centerUp?: boolean;
}

export const OBJECTS: Record<ObjKey, ObjDef> = {
  mirror: { title: (D) => (D.mir === 'mirror' ? 'Mirror' : 'Medicine cabinet'), icon: 'mirror', locked: [], fields: ['mx', 'mw', 'mh', 'place', 'mb', 'mc', 'mt'], more: ['mir', 'mm', 'mro', 'mroh', 'mcd', 'mrd', 'fgap'], centerUp: true },
  light: { title: () => 'Light box', icon: 'lightBar', locked: [], fields: ['lx', 'lset', 'lgap', 'laff'], more: ['lt', 'lw', 'lh', 'ldp', 'lbkeep'], centerUp: true },
  sconce: { title: () => 'Sconces', icon: 'lightBar', locked: [], fields: ['saff', 'sgap'], more: ['lt', 'sw', 'sh', 'sdp', 'lbkeep'] },
  lightbox: { title: () => 'Existing light box', icon: 'lightBar', locked: ['lbx', 'lbh'], fields: ['lbkeep'], more: ['lset', 'laff'] },
  faucet: { title: () => 'Faucet', icon: 'faucet', locked: [], fields: ['fau', 'fh', 'spout', 'freach'], more: [] },
  plumb: { title: () => 'Sink drain and supplies', icon: 'faucet', locked: ['exdx'], fields: ['drain', 'sup', 'spread'], more: ['plumb'] },
  // Picked from pictures first (owner, Dec 30); the picture decides the rest.
  vanity: { title: (D) => KIND_TITLE[vanityKind(D)], icon: 'vanity', locked: ['vw', 'vd', 'ohs', 'ohf', 'pw', 'pd', 'vpos', 'vside', 'vref', 'voff'], fields: ['kind', 'sink', 'vh', 'ctr', 'prim', 'fbox', 'funder', 'bs'], more: ['sinks', 'space', 'frail', 'fbrail'] },
  toilet: { title: () => 'Toilet', icon: 'toilet', locked: ['wcx', 'wcri'], fields: ['wcseat', 'wct', 'wch'], more: ['wcmove', 'wcs'] },
  outlet: { title: () => 'Vanity outlet', icon: 'outlet', locked: [], fields: ['rec', 'recx', 'rech'], more: [] },
  bidet: { title: () => 'Bidet outlet', icon: 'outlet', locked: [], fields: ['bidx', 'bidh'], more: ['bid'] },
  wallout: { title: () => 'Wall outlet', icon: 'outlet', locked: [], fields: ['wox', 'woh'], more: ['wo'] },
  cab: { title: () => 'Storage cabinet', icon: 'medicine-cabinet', locked: [], fields: ['cabsnap', 'cabx', 'cabw', 'cabh', 'cabb'], more: ['cabface', 'cabd', 'cabn'] },
};

/**
 * What's at a point on the drawing: x from the left end of the wall, aff above
 * the floor, both in inches. `pad` widens small targets (about a fingertip).
 * Small things first, so a drain inside the vanity is the drain.
 */
export function hitTest(D: VanityD, R: VanityResult, x: number, aff: number, pad = 2.5, trade?: Trade | 'none'): ObjKey | null {
  const near = (px: number, py: number, r = pad + 1.5) => Math.hypot(x - px, aff - py) <= r;
  const inBox = (x0: number, x1: number, b: number, t: number, p = pad) => x >= x0 - p && x <= x1 + p && aff >= b - p && aff <= t + p;
  const opt = (k: string) => optOf(D, k);
  // With a trade on (MEP), only its points: a box or a supply opens the thing it belongs to.
  if (trade === 'plumbing') {
    const spread = vOf(D, 'spread');
    for (const c of R.cls) {
      const dx = R.drainX !== null && R.n === 1 ? R.drainX : c;
      if (near(dx, vOf(D, 'drain')) || near(c - spread / 2, vOf(D, 'sup')) || near(c + spread / 2, vOf(D, 'sup'))) return 'plumb';
    }
    if (R.wc && R.tc !== null && near(R.tc - vOf(D, 'wcs'), vOf(D, 'wch'))) return 'toilet';
    return null;
  }
  if (trade === 'electrical') {
    if (R.rec && near(R.rec.x, R.rec.aff)) return 'outlet';
    for (const o of R.outs) if (near(o.x, o.aff)) return o.key === 'bid' ? 'bidet' : 'wallout';
    const bx = opt('lbx');
    const bh = opt('lbh');
    if (D.lt !== 'none' && D.lbkeep === 'keep' && bx !== null && bh !== null && near(bx, bh)) return 'lightbox';
    for (const l of R.lights) if (near(l.c, l.box)) return 'light';
    for (const s of R.sconces) if (near(s.c, s.box)) return 'sconce';
    return null;
  }
  if (trade && trade !== 'none') return null;

  // 'none': MEP off, the rough-in isn't on the drawing, so a tap there is the fixture under it.
  if (trade !== 'none') {
    if (R.rec && near(R.rec.x, R.rec.aff)) return 'outlet';
    for (const o of R.outs) if (near(o.x, o.aff)) return o.key === 'bid' ? 'bidet' : 'wallout';
    const lbx = opt('lbx');
    const lbh = opt('lbh');
    if (D.lt !== 'none' && D.lbkeep === 'keep' && lbx !== null && lbh !== null && near(lbx, lbh)) return 'lightbox';
    const spread = vOf(D, 'spread');
    for (const c of R.cls) {
      if (near(c, vOf(D, 'drain')) || near(c - spread / 2, vOf(D, 'sup')) || near(c + spread / 2, vOf(D, 'sup'))) return 'plumb';
    }
  }
  for (const l of R.lights) if (inBox(l.x, l.x + l.w, l.b, l.b + l.h)) return 'light';
  for (const s of R.sconces) if (inBox(s.x, s.x + s.w, s.b, s.b + s.h)) return 'sconce';
  for (const m of R.mirs) if (inBox(m.x, m.x + m.w, m.b, m.t, 0.5)) return 'mirror';
  for (const c of R.cls) if (inBox(c - 4, c + 4, R.counter, Math.max(R.fTop, R.counter + 4), 0.5)) return 'faucet';
  if (R.cab && inBox(R.cab.x, R.cab.x + R.cab.w, R.cab.b, R.cab.t, 0.5)) return 'cab';
  if (R.wc && R.tc !== null && inBox(R.tc - 10, R.tc + 10, 0, vOf(D, 'wct'), 0.5)) return 'toilet';
  if (inBox(R.x0, R.x1, 0, Math.max(R.counter, R.bsTop), 0.5)) return 'vanity';
  return null;
}
