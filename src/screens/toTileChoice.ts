/**
 * "To tile" under a wall's length (owner, Dec 12, 2026): none, one end, or both
 * ends measured to the tile face, and how thick the tile is at an end. Taps
 * keep the number pad up (they don't take focus off the length box).
 */
import type { Wall } from '../data/model';
import { h } from '../lib/dom';
import { formatInches } from '../lib/inches';
import { setToTile, TILE_EACH, tileAdded, tileEnds, type TileEnds } from '../plan/toTile';

export function toTileChoice(w: Wall, onChange: () => void): HTMLElement {
  const wrap = h('div', { class: 'to-tile' });
  const btn = (label: string, on: boolean, run: () => void, aria?: string) => {
    const b = h('button', { type: 'button', class: 'tt-btn', 'aria-pressed': String(on), ...(aria ? { 'aria-label': aria } : {}) }, label);
    b.addEventListener('pointerdown', (e) => e.preventDefault());
    b.addEventListener('click', () => {
      run();
      paint();
      onChange();
    });
    return b;
  };
  const paint = () => {
    const ends = tileEnds(w);
    const ends3: [TileEnds, string][] = [
      [0, 'None'],
      [1, 'One end'],
      [2, 'Both ends'],
    ];
    wrap.replaceChildren(
      h(
        'div',
        { class: 'tt-row' },
        h('span', { class: 'tt-label' }, 'To tile'),
        ...ends3.map(([n, label]) => btn(label, ends === n, () => setToTile(w, n), `Measured to tile: ${label.toLowerCase()}`)),
      ),
      ...(ends
        ? [
            h(
              'div',
              { class: 'tt-row' },
              h('span', { class: 'tt-label' }, 'Tile each'),
              ...TILE_EACH.map((t) => btn(formatInches(t), w.toTile!.each === t, () => setToTile(w, ends, t), `Tile ${formatInches(t)} thick at each end`)),
            ),
            h('p', { class: 'tt-note' }, `+ ${formatInches(tileAdded(w))} tile${w.length > 0 ? ` = ${formatInches(w.length, { feet: w.length >= 24 })} to the drywall` : ''}`),
          ]
        : []),
    );
  };
  paint();
  return wrap;
}
