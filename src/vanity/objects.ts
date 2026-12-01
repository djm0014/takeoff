/**
 * The things on a vanity wall you can tap on the drawing (owner, Dec 1, 2026):
 * what was tapped, and which fields its sheet shows. Fields shared with the
 * floor plan (where the vanity and toilet sit, the existing drain and light
 * box) start locked; unlocking one changes it on the floor plan too.
 */
import type { VanityD } from './settings';
import { optOf, vOf, type VanityResult } from './solve';

export type ObjKey = 'mirror' | 'light' | 'sconce' | 'lightbox' | 'faucet' | 'plumb' | 'vanity' | 'toilet' | 'outlet' | 'bidet' | 'wallout' | 'cab';

export interface ObjDef {
  title: (D: VanityD) => string;
  /** Fields that live on the floor plan: shown locked until unlocked. */
  locked: string[];
  fields: string[];
}

export const OBJECTS: Record<ObjKey, ObjDef> = {
  mirror: { title: (D) => (D.mir === 'mirror' ? 'Mirror' : 'Medicine cabinet'), locked: [], fields: ['mir', 'mm', 'mw', 'mh', 'mro', 'mroh', 'mcd', 'mrd', 'place', 'mb', 'mc', 'mt', 'fgap'] },
  light: { title: () => 'Light bar', locked: [], fields: ['lt', 'lw', 'lh', 'lset', 'lgap', 'laff', 'ldp', 'lbkeep'] },
  sconce: { title: () => 'Sconces', locked: [], fields: ['lt', 'sw', 'sh', 'sgap', 'saff', 'sdp', 'lbkeep'] },
  lightbox: { title: () => 'Existing light box', locked: ['lbx', 'lbh'], fields: ['lbkeep', 'lset', 'laff'] },
  faucet: { title: () => 'Faucet', locked: [], fields: ['fau', 'fh', 'spout', 'freach'] },
  plumb: { title: () => 'Sink drain and supplies', locked: ['exdx'], fields: ['plumb', 'drain', 'sup', 'spread'] },
  vanity: { title: (D) => (D.sink === 'ped' ? 'Pedestal sink' : 'Vanity'), locked: ['vw', 'vd', 'pw', 'pd', 'vpos', 'vside', 'vref', 'voff'], fields: ['sink', 'vh', 'ctr', 'bs', 'sinks', 'space', 'prim'] },
  toilet: { title: () => 'Toilet', locked: ['wcx', 'wcri'], fields: ['wcmove', 'wcseat', 'wct', 'wch', 'wcs'] },
  outlet: { title: () => 'Vanity outlet', locked: [], fields: ['rec', 'rech'] },
  bidet: { title: () => 'Bidet outlet', locked: [], fields: ['bid', 'bidx', 'bidh'] },
  wallout: { title: () => 'Wall outlet', locked: [], fields: ['wo', 'wox', 'woh'] },
  cab: { title: () => 'Storage cabinet', locked: [], fields: ['cabsnap', 'cabx', 'cabw', 'cabface', 'cabd', 'cabh', 'cabb', 'cabn'] },
};

/**
 * What's at a point on the drawing: x from the left end of the wall, aff above
 * the floor, both in inches. `pad` widens small targets (about a fingertip).
 * Small things first, so a drain inside the vanity is the drain.
 */
export function hitTest(D: VanityD, R: VanityResult, x: number, aff: number, pad = 2.5): ObjKey | null {
  const near = (px: number, py: number, r = pad + 1.5) => Math.hypot(x - px, aff - py) <= r;
  const inBox = (x0: number, x1: number, b: number, t: number, p = pad) => x >= x0 - p && x <= x1 + p && aff >= b - p && aff <= t + p;
  const opt = (k: string) => optOf(D, k);

  if (R.rec && near(R.rec.x, R.rec.aff)) return 'outlet';
  for (const o of R.outs) if (near(o.x, o.aff)) return o.key === 'bid' ? 'bidet' : 'wallout';
  const lbx = opt('lbx');
  const lbh = opt('lbh');
  if (D.lt !== 'none' && D.lbkeep === 'keep' && lbx !== null && lbh !== null && near(lbx, lbh)) return 'lightbox';
  const spread = vOf(D, 'spread');
  for (const c of R.cls) {
    if (near(c, vOf(D, 'drain')) || near(c - spread / 2, vOf(D, 'sup')) || near(c + spread / 2, vOf(D, 'sup'))) return 'plumb';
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
