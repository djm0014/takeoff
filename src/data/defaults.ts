/**
 * Defaults to accept (owner, Dec 5, 2026): "filled in heights that are a guess
 * should be labeled 'default' ... anything for that matter that is a default
 * should have a check mark next to it to indicate that it needs to be
 * accepted. just a visual reminder that the object was placed without an
 * actual measurement. once the user checks it, they have said, 'yes that will
 * do or I have measured it or I don't care but accept it for visual
 * purposes'."
 *
 * An item keeps the names of its numbers that are still guesses in
 * `Item.defaults`. Typing a number accepts it; so does its ✓. Items without
 * the field (everything made before this) count as accepted.
 */
import type { Item } from './model';
import { isPoint, pointInfo } from '../plan/points';

/** The number names a sheet uses: place along the wall, heights, size. */
export type DefaultKey = 'place' | 'height' | 'out' | 'head' | 'sill' | 'bottom' | 'width' | 'size' | 'top' | 'rim';

export const DEFAULT_LABEL: Record<DefaultKey, string> = {
  place: 'place along the wall',
  height: 'height',
  out: 'distance out',
  head: 'head height',
  sill: 'sill height',
  bottom: 'bottom height',
  width: 'width',
  size: 'size',
  top: 'top height',
  rim: 'rim height',
};

/** What's a guess on a thing just put on a wall (placed mid-wall, at its usual height). */
export function guessedKeys(it: Item): DefaultKey[] {
  if (isPoint(it)) return pointInfo(it).place === 'floor' ? ['place', 'out'] : ['place', 'height'];
  switch (it.type) {
    case 'accessory':
      return ['place', 'height'];
    case 'door':
      return ['place', 'head'];
    case 'window':
      return ['place', 'sill', 'head'];
    case 'mirror':
    case 'medicine-cabinet':
      return ['place', 'size', 'bottom'];
    default:
      return [];
  }
}

/** Mark a new thing's guessed numbers as defaults. */
export function markDefaults(it: Item, keys: DefaultKey[] = guessedKeys(it)): Item {
  if (keys.length) it.defaults = [...keys];
  return it;
}

export const isDefault = (it: Item, key: DefaultKey): boolean => !!it.defaults?.includes(key);
export const defaultCount = (it: Item): number => it.defaults?.length ?? 0;

/** Accept one number (typed, or its ✓). Returns true if it was a default. */
export function accept(it: Item, key: DefaultKey): boolean {
  if (!it.defaults?.includes(key)) return false;
  const left = it.defaults.filter((k) => k !== key);
  if (left.length) it.defaults = left;
  else delete it.defaults;
  return true;
}

/** Accept every default on a thing. */
export function acceptAll(it: Item): boolean {
  if (!it.defaults) return false;
  delete it.defaults;
  return true;
}
