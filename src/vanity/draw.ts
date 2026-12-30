/**
 * The vanity item's look from the vanity layout (its sink, faucet, splash), kept on the plan's vanity so every wall
 * drawing draws it the same. The vanity builder's own elevation drawing, ported from the old Vanity Wall Solver, was
 * retired Dec 24 (docs/details-plan.md step 7): every wall, the vanity zone and the sheets draw with `drawExisting`.
 */
import { parseInches } from '../lib/inches';
import type { Trade } from '../plan/points';
import type { VanityD } from './settings';
import type { VanityResult } from './solve';

/** What MEP shows on a wall's things: everything (sheets), no points (MEP off), or one trade. */
export type ElevMep = 'all' | 'none' | Trade;

/**
 * The vanity item's look from the vanity builder: its sink type and sinks, faucets and backsplash. The vanity wall's
 * drawing passes them, and the floor plan's vanity keeps them (`writeVanity`) so elevations and sections draw the same.
 */
export function vanityProps(D: VanityD, R: VanityResult): Record<string, unknown> {
  const oh = Math.max(0, parseInches(D.ohs ?? '') ?? 0.5);
  return {
    sink: D.sink,
    topSide: oh,
    splash: R.bs > 0 && !R.ped ? R.bs : 0,
    sinkAt: R.cls.map((c) => Math.round((c - R.x0) * 1000) / 1000),
    faucetWall: D.fau === 'wall',
    faucetBase: R.rim,
    faucetTop: R.fTop,
    faucetHigh: R.fTop - R.rim,
    vesselHigh: R.rim - R.counter,
    spout: R.spoutAFF,
    // Hung on the wall (owner, Dec 30): a floating vanity off the floor (its cabinet's height), a sink with no
    // cabinet; the top's height for the drawings.
    mount: R.kind === 'float' || R.kind === 'wall' ? R.kind : undefined,
    boxHigh: R.kind === 'float' && R.hung ? R.counter - 1.5 - R.hung.bottom : undefined,
    blockLo: R.hung?.blockLo,
    blockHi: R.hung?.blockHi,
  };
}
