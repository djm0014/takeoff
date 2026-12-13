/**
 * Bath settings (owner, Dec 12, 2026): numbers you use on every bath, kept on
 * this phone. "Kitchen settings" will sit beside it later, and "My numbers"
 * (the Key Dimensions checks and starting numbers) goes here when it's built.
 *
 * Tile on existing walls: "there isn't a way to truly know the thickness unless
 * you remove the tile so people probably just use a standard number." A wall
 * measured to tile adds this much at each tiled end.
 */
export interface BathSettings {
  /** Existing tile, face to drywall, at one end of a wall (inches). */
  tileEach: number;
}

export const BATH_STANDARD: BathSettings = { tileEach: 1 / 2 };
const KEY = 'bathSettings';

export function loadBath(): BathSettings {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<BathSettings> | null;
    const each = Number(v?.tileEach);
    return { tileEach: each > 0 && each <= 3 ? each : BATH_STANDARD.tileEach };
  } catch {
    return { ...BATH_STANDARD };
  }
}

export function saveBath(s: BathSettings): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* private window */
  }
}
