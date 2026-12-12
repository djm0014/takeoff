/**
 * Measured to tile (owner, Dec 12, 2026): "I keep coming up about an inch to an
 * inch and a half short when closing a wall after measuring tile to tile in a
 * shower/tub. my hunch is that tile is usually proud of the drywall."
 *
 * Plan lengths are to the drywall face. A wall measured tile face to tile face
 * is short by the tile at each end, so the app adds it back: the box keeps what
 * the tape read, `Wall.length` is the tape plus the tile.
 */
import type { Wall } from '../data/model';

export type TileEnds = 0 | 1 | 2;

/** Tile thicknesses offered for one end, inches. */
export const TILE_EACH = [3 / 8, 1 / 2, 5 / 8, 3 / 4, 1];
const KEY = 'toTileEach';

export const tileEnds = (w: Wall): TileEnds => w.toTile?.ends ?? 0;
export const tileAdded = (w: Wall): number => (w.toTile ? w.toTile.ends * w.toTile.each : 0);
/** What the tape read. */
export const tapeLength = (w: Wall): number => (w.length > 0 ? Math.max(0, w.length - tileAdded(w)) : 0);

/** Type the tape's number: the wall's length adds the tile. */
export function setTape(w: Wall, tape: number): void {
  w.length = tape > 0 ? round16(tape + tileAdded(w)) : 0;
}

/** Change the ends or the thickness; the tape's number stays, the length follows. */
export function setToTile(w: Wall, ends: TileEnds, each = w.toTile?.each ?? lastEach()): void {
  const tape = tapeLength(w);
  if (ends === 0) delete w.toTile;
  else w.toTile = { ends, each };
  if (ends) saveEach(each);
  if (tape > 0) setTape(w, tape);
}

/** The thickness last picked on this phone (½″ to start). */
export function lastEach(): number {
  try {
    const v = Number(localStorage.getItem(KEY));
    return v > 0 ? v : 1 / 2;
  } catch {
    return 1 / 2;
  }
}
function saveEach(v: number): void {
  try {
    localStorage.setItem(KEY, String(v));
  } catch {
    /* private window */
  }
}

const round16 = (v: number) => Math.round(v * 16) / 16;
