/**
 * The "default ✓" mark in an edit sheet (owner, Dec 5, 2026): a number that's
 * still a guess shows "default" with an open orange ✓; tapping the ✓ accepts
 * it ("yes that will do or I have measured it or I don't care"). Typing the
 * number accepts it too (the sheets call `accept` as they write).
 */
import { accept, DEFAULT_LABEL, isDefault, type DefaultKey } from '../data/defaults';
import type { Item } from '../data/model';
import { h, icon } from '../lib/dom';

export const CHECK = 'M5 12.5l4.5 4.5L19 7';

export function defaultChip(it: Item, key: DefaultKey, done: () => void): HTMLElement | null {
  if (!isDefault(it, key)) return null;
  return h(
    'button',
    {
      type: 'button',
      class: 'def-chip',
      'aria-label': `Default ${DEFAULT_LABEL[key]}: tap to accept it`,
      onclick: (e: Event) => {
        e.preventDefault();
        accept(it, key);
        done();
      },
    },
    h('span', { class: 'def-ring', 'aria-hidden': 'true' }, icon(CHECK)),
    'default',
  );
}

/** A number box's head: its name, then "default ✓" while it's a guess. Not a <label>, so the ✓ can't steal a tap meant for the box. */
export function boxHead(label: string, chip: HTMLElement | null): HTMLElement {
  return h('span', { class: 'nb-head' }, h('span', { class: 'nb-name' }, label), chip);
}
