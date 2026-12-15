/**
 * Minimize on the wall screens (owner, Dec 10: "the elevation view needs to have the minimize button that functions
 * just like in plan mode. it is also essentially an info screen and build mode takes care of edits"). The drawing
 * shrinks to a small one that stays pinned; tap again for the size it was. Kept as you go wall to wall and view to
 * view; Build always shows the drawing full size. While small, MEP and Dims are hidden and off ("the drawing is too
 * small to be of any use with them turned on").
 */
import { h, icon, ICONS } from '../lib/dom';

const KEY = 'bathroom-tools:wall-small';

export function wallSmall(): boolean {
  // The arrows are gone for now (owner, Dec 15: "drop the arrows in view mode"): never small.
  return false;
}
function setWallSmall(v: boolean): void {
  try {
    sessionStorage.setItem(KEY, v ? '1' : '0');
  } catch {
    /* fine without: it just won't follow you to the next wall */
  }
}

/** The small drawing's height in portrait, as the floor plan's. */
export const smallHeight = (): number => Math.max(100, Math.round(window.innerHeight * 0.17));

/** The button at the drawing's bottom right. `changed` redraws and lays out the screen. */
export function wallMinButton(changed: () => void): { el: HTMLButtonElement; paint(build: boolean, pinned: HTMLElement): void } {
  const el = h('button', { class: 'min-btn', type: 'button' }) as HTMLButtonElement;
  el.addEventListener('click', () => {
    setWallSmall(!wallSmall());
    changed();
  });
  return {
    el,
    paint(build, pinned) {
      const small = !build && wallSmall();
      pinned.dataset.small = String(small);
      el.replaceChildren(icon(small ? ICONS.restore : ICONS.minimize));
      el.setAttribute('aria-label', small ? 'Make the drawing full size again' : 'Make the drawing small');
    },
  };
}
