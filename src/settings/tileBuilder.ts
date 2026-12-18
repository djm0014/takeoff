/**
 * The tile builder, kept out of the way until it's ready (owner, Dec 18: "because the tile builder isn't something
 * that needs to be worked out 100% by the launch we just need a placeholder ... how can we do that and keep the tile
 * builder out of the workflow of the app but still accessible for design and testing?"). Off: tub and shower walls
 * show placeholder tile you set in a small sheet; the tile builder's buttons are hidden. On (Settings → Tile builder
 * (preview)): it's back where it was. Kept on this phone.
 */
const KEY = 'tileBuilder';

export function tileBuilderOn(): boolean {
  try {
    return localStorage.getItem(KEY) === 'on';
  } catch {
    return false;
  }
}

export function setTileBuilder(on: boolean): void {
  try {
    localStorage.setItem(KEY, on ? 'on' : 'off');
  } catch {
    /* private mode */
  }
}
