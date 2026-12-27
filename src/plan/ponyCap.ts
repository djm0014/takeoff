/**
 * A pony wall's cap and the glass on top (owner, Dec 27: "we can proceed with the options for the capped pony wall and
 * glass on top"). Kept on the partition's sides and end (`Wall.cap`, `Wall.glassTop`) with its height, set in the
 * partition's card. Typical numbers for now: a tile cap ⅜″ thick, flush with the sides; a stone cap ¾″ thick, ½″ past
 * the sides and the end; ⅜″ glass standing on the cap's center the pony's whole length, its top level with the shower
 * door's (curb + 72″) to start.
 */
import type { Wall } from '../data/model';
import { GLASS, STD } from './library';

export type PonyCapKind = 'tile' | 'stone';

export const PONY_CAP: Record<PonyCapKind, { name: string; thick: number; over: number }> = {
  tile: { name: 'Tile', thick: 0.375, over: 0 },
  stone: { name: 'Stone', thick: 0.75, over: 0.5 },
};

/** The glass's thickness. */
export const PONY_GLASS = 0.375;

/** A new pony glass's top AFF: level with the shower door's top. */
export const glassTopStart = (): number => STD.curbHigh + GLASS.high;

/** What's on top of a pony wall: its cap (or none) and the glass, with the heights AFF. */
export interface PonyTop {
  h: number;
  cap: { kind: PonyCapKind; name: string; thick: number; over: number } | null;
  /** The cap's top (the pony's height with no cap). */
  capTop: number;
  /** The glass's top AFF, or null for no glass. */
  glassTop: number | null;
}

export function ponyTop(w: Pick<Wall, 'height' | 'cap' | 'glassTop'>): PonyTop | null {
  const h = w.height ?? 0;
  if (!(h > 0)) return null;
  const cap = w.cap === 'tile' || w.cap === 'stone' ? { kind: w.cap, ...PONY_CAP[w.cap] } : null;
  const capTop = h + (cap?.thick ?? 0);
  const glassTop = w.glassTop && w.glassTop > capTop + 1 ? w.glassTop : null;
  return { h, cap, capTop, glassTop };
}
