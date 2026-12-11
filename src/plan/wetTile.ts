/**
 * Tile around a tub or shower as found (owner, Dec 11: "elevation of existing
 * should show tile for a shower automatically. it can be a simple square grid
 * of 4x4 tiles to illustrate the shower area and have the option to be demo'd
 * in the elevation").
 *
 * On the fixture's own wall, over its length; on an end wall it runs into at an
 * inside corner, over its depth. From the tub's rim (a shower: the floor) up to
 * `props.exTileTop` (72″ to start, never past the ceiling). Comes out in the
 * demo when `props.exTileOut` is set; with nothing set, it comes out with the
 * fixture.
 */
import type { Item, JobDoc, Wall } from '../data/model';
import { endWall } from './points';

export const WET_TILE_TOP = 72;
/** A tub's rim when not measured (as `EXISTING.tubRim` in elevation.ts). */
const TUB_RIM = 15;
export const WET_TILE_GRID = 4;

export interface WetTile {
  fixture: Item;
  /** Along the wall from its left corner. */
  a: number;
  b: number;
  /** AFF. */
  lo: number;
  hi: number;
  out: boolean;
}

export const tileTop = (fx: Item): number => (typeof fx.props.exTileTop === 'number' ? (fx.props.exTileTop as number) : WET_TILE_TOP);
export const tileOut = (fx: Item): boolean => (typeof fx.props.exTileOut === 'boolean' ? (fx.props.exTileOut as boolean) : fx.status === 'remove');

/** The tile on this wall as found, one run per tub or shower it belongs to. */
export function wetTileOn(doc: JobDoc, wall: Wall, ceiling: number): WetTile[] {
  const out: WetTile[] = [];
  for (const fx of doc.items) {
    if ((fx.type !== 'tub' && fx.type !== 'shower') || fx.status === 'new') continue;
    const lo = fx.type === 'tub' ? (fx.height ?? TUB_RIM) : 0;
    const hi = Math.min(tileTop(fx), ceiling);
    if (hi <= lo) continue;
    const add = (a: number, b: number) => {
      const a2 = Math.max(0, a);
      const b2 = Math.min(wall.length, b);
      if (b2 - a2 > 0.5) out.push({ fixture: fx, a: a2, b: b2, lo, hi, out: tileOut(fx) });
    };
    if (fx.wallId === wall.id) add(fx.position, fx.position + fx.width);
    for (const side of ['left', 'right'] as const) {
      const e = endWall(doc, fx, side);
      if (e && e.wallId === wall.id) add(e.at - fx.depth / 2, e.at + fx.depth / 2);
    }
  }
  return out;
}
