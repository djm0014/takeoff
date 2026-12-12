/**
 * Measured to tile (owner, Dec 12, 2026): "I keep coming up about an inch to an
 * inch and a half short when closing a wall after measuring tile to tile in a
 * shower/tub. my hunch is that tile is usually proud of the drywall."
 *
 * Plan lengths are to the drywall face. A wall measured tile face to tile face
 * is short by the tile at each end, so the app adds it back: the box keeps what
 * the tape read, `Wall.length` is the tape plus the tile. How thick the tile
 * is comes from Bath settings (`settings/bath.ts`).
 */
import type { Wall } from '../data/model';
import { loadBath } from '../settings/bath';

export type TileEnds = 0 | 1 | 2;

export const tileEnds = (w: Wall): TileEnds => w.toTile?.ends ?? 0;
export const tileAdded = (w: Wall): number => (w.toTile ? w.toTile.ends * w.toTile.each : 0);
/** What the tape read. */
export const tapeLength = (w: Wall): number => (w.length > 0 ? Math.max(0, w.length - tileAdded(w)) : 0);

/** Type the tape's number: the wall's length adds the tile. */
export function setTape(w: Wall, tape: number): void {
  w.length = tape > 0 ? round16(tape + tileAdded(w)) : 0;
}

/**
 * Change the ends; the tape's number stays, the length follows. The tile is your
 * Bath settings thickness (owner, Dec 12: no thickness to tap on the wall), kept
 * on the wall so changing the setting later doesn't move walls already measured.
 */
export function setToTile(w: Wall, ends: TileEnds, each = w.toTile?.each ?? loadBath().tileEach): void {
  const tape = tapeLength(w);
  if (ends === 0) delete w.toTile;
  else w.toTile = { ends, each };
  if (tape > 0) setTape(w, tape);
}

const round16 = (v: number) => Math.round(v * 16) / 16;
