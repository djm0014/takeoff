/**
 * Tile around a tub or shower as found (owner, Dec 11: "elevation of existing
 * should show tile for a shower automatically. it can be a simple square grid
 * of 4x4 tiles to illustrate the shower area and have the option to be demo'd
 * in the elevation").
 *
 * On the fixture's own wall, over its length; on an end wall it runs into at an
 * inside corner, over its depth. From the tub's rim (a shower: the floor) up to
 * `props.exTileTop` (to the ceiling to start, owner Dec 14: "should just automatically go to the
 * ceiling rather than the 72″ default"; never past it). Comes out in the
 * demo when `props.exTileOut` is set; with nothing set, it comes out with the
 * fixture.
 */
import type { Item, JobDoc, Wall } from '../data/model';
import { formatInches } from '../lib/inches';
import { endWall } from './points';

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
  /** Design: new tile (a new tub or shower, or the old tile coming out), drawn as subway; else the tile as found. */
  fresh?: boolean;
}

/** New tile in the design views (owner, Dec 18: "even a representation of tile in a subway style is good enough"): 3×6 running bond. */
export const SUBWAY = { w: 6, h: 3 };

/** The looks the placeholder tile can take (the fixture's `props.newTileLook`), to show what's going on the wall. */
export const TILE_LOOKS: { key: string; label: string; w: number; h: number; bond: boolean }[] = [
  { key: 'subway', label: 'Subway 3×6', w: 6, h: 3, bond: true },
  { key: 'subway12', label: 'Subway 4×12', w: 12, h: 4, bond: true },
  { key: 'square', label: 'Square 4×4', w: 4, h: 4, bond: false },
  { key: 'large', label: 'Large 12×24', w: 24, h: 12, bond: true },
];
export const tileLook = (fx: Item) => TILE_LOOKS.find((l) => l.key === fx.props.newTileLook) ?? TILE_LOOKS[0]!;
/** Where the new tile stops: the height set in its sheet, else the ceiling. */
export const newTileTop = (fx: Item, ceiling: number): number => Math.min(typeof fx.props.newTileTop === 'number' ? (fx.props.newTileTop as number) : ceiling, ceiling);

/** The tile's joints over a run, as a path in wall inches (y up from the floor). */
export function tileJoints(look: { w: number; h: number; bond: boolean }, a: number, b: number, lo: number, hi: number): string {
  let d = '';
  let row = 0;
  for (let y = lo; y < hi - 0.25; y += look.h, row++) {
    const top = Math.min(y + look.h, hi);
    if (top < hi - 0.25) d += `M${r2(a)} ${r2(top)}H${r2(b)}`;
    for (let x = a + (look.bond && row % 2 ? look.w / 2 : look.w); x < b - 0.25; x += look.w) d += `M${r2(x)} ${r2(y)}V${r2(top)}`;
  }
  return d;
}
const r2 = (v: number) => Math.round(v * 100) / 100;

/** Where the tile stops: the number typed in, else the ceiling. */
export const tileTop = (fx: Item, ceiling: number): number => Math.min(typeof fx.props.exTileTop === 'number' ? (fx.props.exTileTop as number) : ceiling, ceiling);
export const tileOut = (fx: Item): boolean => (typeof fx.props.exTileOut === 'boolean' ? (fx.props.exTileOut as boolean) : fx.status === 'remove');

/**
 * The tile on this wall, one run per tub or shower it belongs to: as found, or in the design (owner, Dec 18: "when I
 * add a shower in design, nothing shows in the shower walls ... something needs to fill the space"), where a new tub
 * or shower, or one whose old tile comes out, gets new tile over the same area.
 */
export function wetTileOn(doc: JobDoc, wall: Wall, ceiling: number, design = false): WetTile[] {
  const out: WetTile[] = [];
  for (const fx of doc.items) {
    if ((fx.type !== 'tub' && fx.type !== 'shower') || fx.status === (design ? 'remove' : 'new')) continue;
    const lo = fx.type === 'tub' ? (fx.height ?? TUB_RIM) : 0;
    // New tile goes to the ceiling; the old stops where it was found.
    const hi = design && (fx.status === 'new' || tileOut(fx)) ? newTileTop(fx, ceiling) : tileTop(fx, ceiling);
    if (hi <= lo) continue;
    const add = (a: number, b: number) => {
      const a2 = Math.max(0, a);
      const b2 = Math.min(wall.length, b);
      if (b2 - a2 > 0.5) out.push({ fixture: fx, a: a2, b: b2, lo, hi, out: tileOut(fx), fresh: design && (fx.status === 'new' || tileOut(fx)) });
    };
    if (fx.wallId === wall.id) add(fx.position, fx.position + fx.width);
    for (const side of ['left', 'right'] as const) {
      const e = endWall(doc, fx, side);
      if (e && e.wallId === wall.id) add(e.at - fx.depth / 2, e.at + fx.depth / 2);
    }
  }
  return out;
}

/**
 * The tile coming out on a wall, for the demo lists (owner, Dec 14: "the tiled wall around a shower is
 * going to be gut to the studs if tile is being removed ... only the tiled portion of the shower is getting
 * demo'd"): the tile and the board behind it, to the studs, over the tiled area only. Left out when the
 * whole wall is gutted or comes out (that covers it).
 */
export function tileDemoLines(doc: JobDoc, wall: Wall, ceiling: number): string[] {
  if (wall.demo === 'gut' || wall.demo === 'remove') return [];
  const f = (v: number) => formatInches(v);
  return wetTileOn(doc, wall, ceiling)
    .filter((t) => t.out)
    .map(
      (t) =>
        `Tile out, gut to the studs behind it: ${f(t.b - t.a)} wide × ${f(t.hi - t.lo)} tall ` +
        `(${f(t.a)} to ${f(t.b)} from the left corner, ${t.lo ? `${f(t.lo)}` : 'floor'} to ${f(t.hi)} AFF)`,
    );
}
