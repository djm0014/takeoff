/** Which view a wall opens on (no screen code here, so it can be tested on its own). */
import type { JobDoc, Wall } from '../data/model';
import { readTile } from '../tile/bind';
import { STEPS as TILE_STEPS } from '../tile/fields';
import { partialTile } from '../tile/group';
import { vanityItemOf } from '../vanity/bind';
import { tileBuilderOn } from '../settings/tileBuilder';

/** The tab a wall opens on when the link doesn't say. */
export function defaultTab(doc: JobDoc, wall: Wall): 'vanity' | 'tile' | 'design' {
  if (vanityItemOf(doc, wall.id)) return 'vanity';
  // The tile builder only when it's switched on (Settings → Tile builder (preview), Dec 18): else the wall itself, its
  // tile drawn in.
  if (!tileBuilderOn()) return 'design';
  // Tiled only part way (a tub's end wall, Dec 7): the whole wall, with the tile run on it.
  if (partialTile(doc, wall)) return 'design';
  const wet = doc.items.some((i) => i.wallId === wall.id && (i.type === 'tub' || i.type === 'shower') && i.status !== 'remove');
  // A tub or shower wall opens on its tile layout once the layout's set up; until then, the wall itself with its tile
  // drawn in (owner, Dec 18: "when I add a shower in design, nothing shows in the shower walls"); tap the tile for the layout.
  if (wet && !tileFinished(doc, wall)) return 'design';
  return wall.tileLayout || wet ? 'tile' : 'design';
}

/** The tile tab's setup finished on this wall (as the drawings' tile sheet needs). */
function tileFinished(doc: JobDoc, wall: Wall): boolean {
  if (!wall.tileLayout) return false;
  try {
    return readTile(doc, wall.id).ui.cur >= TILE_STEPS.length - 1;
  } catch {
    return false;
  }
}
