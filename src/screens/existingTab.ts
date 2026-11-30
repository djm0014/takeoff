/**
 * The wall screen's "Existing" tab (existing → demo → design, step 4): the
 * wall's existing elevation, the measurements that place its plumbing and
 * electrical (saved on the same items the floor plan uses, so each is entered
 * once), and the changes the design makes on this wall.
 */
import type { Item } from '../data/model';
import { h } from '../lib/dom';
import { formatInches, parseInches } from '../lib/inches';
import { keypadAttrs } from '../lib/keypad';
import { planChanges } from '../plan/changes';
import { EXISTING, drawExisting, existingOn } from '../plan/elevation';
import { itemName, toiletCenter } from '../plan/items';
import { POINTS, isPoint, kindOf } from '../plan/points';
import { href } from '../router';
import type { WallCtx } from './wallScreen';

const SVGNS = 'http://www.w3.org/2000/svg';

export function renderExistingTab(c: WallCtx): void {
  const { doc, wall, number, jobId, saver } = c;
  const room = doc.rooms.find((r) => r.id === wall.roomId) ?? doc.rooms[0]!;
  const svg = document.createElementNS(SVGNS, 'svg');
  svg.setAttribute('class', 'ex-svg');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', `Wall ${number}, existing`);
  const changesEl = h('div', { class: 'stack' });

  const redraw = () => {
    const d = drawExisting(doc, wall, room.ceilingHeight);
    svg.setAttribute('viewBox', d.vb);
    svg.innerHTML = d.svg;
    const list = planChanges(doc).list.filter((x) => x.wallId === wall.id);
    changesEl.replaceChildren(
      ...(list.length
        ? [h('ul', { class: 'checks' }, list.map((x) => h('li', {}, h('i', { class: `dot ${x.action === 'reuse' ? 'ok' : x.action === 'check' ? 'bad' : x.action === 'new' ? 'ans' : 'warn'}` }), h('span', {}, x.text))))]
        : [h('p', { class: 'small muted', style: 'margin:0' }, 'No new fixtures on this wall in the design yet. Add them in the floor plan’s Design view or the Vanity tab.')]),
    );
  };
  const changed = () => {
    saver.schedule();
    redraw();
  };

  /** An inch field writing straight to an item: saved where the floor plan keeps it. */
  const field = (label: string, value: number, set: (v: number) => void) => {
    const input = h('input', { type: 'text', autocomplete: 'off', value: value ? formatInches(value, { mark: false }) : '', ...keypadAttrs({ nudge: true }) });
    input.addEventListener('input', () => {
      const v = input.value.trim() === '' ? 0 : parseInches(input.value);
      input.setAttribute('aria-invalid', String(v === null || v < 0));
      if (v !== null && v >= 0) {
        set(v);
        changed();
      }
    });
    return h('label', { class: 'field' }, h('span', {}, label), input);
  };

  function itemFields(it: Item): HTMLElement[] {
    if (isPoint(it)) {
      const info = POINTS[kindOf(it)];
      return [
        field('From left corner', it.position, (v) => (it.position = v)),
        info.place === 'floor' ? field('Out from the wall', it.depth, (v) => (it.depth = v)) : field('Height AFF', it.elevation ?? 0, (v) => (it.elevation = v)),
      ];
    }
    switch (it.type) {
      case 'vanity':
        return [field('Top AFF', it.height ?? EXISTING.vanityTop, (v) => (it.height = v)), field('Left edge from left corner', it.position, (v) => (it.position = v)), field('Width', it.width, (v) => (it.width = v))];
      case 'tub':
        return [field('Rim AFF', it.height ?? EXISTING.tubRim, (v) => (it.height = v))];
      case 'toilet':
        return [field('Centerline from left corner', toiletCenter(it), (v) => (it.position = v - it.width / 2))];
      case 'window':
        return [field('Sill AFF', it.elevation ?? EXISTING.windowSill, (v) => (it.elevation = v)), field('Height', it.height ?? EXISTING.windowHead - EXISTING.windowSill, (v) => (it.height = v))];
      case 'mirror':
      case 'medicine-cabinet':
        return [
          field('Centerline from left corner', it.position + it.width / 2, (v) => (it.position = v - it.width / 2)),
          field('Width', it.width, (v) => {
            const cl = it.position + it.width / 2;
            it.width = v;
            it.position = cl - v / 2;
          }),
          field('Height', it.height ?? 30, (v) => (it.height = v)),
          field('Bottom AFF', it.elevation ?? 40, (v) => (it.elevation = v)),
        ];
      default:
        return [];
    }
  }

  const items = existingOn(doc, wall).sort((a, b) => (isPoint(a) ? 1 : 0) - (isPoint(b) ? 1 : 0) || a.position - b.position);
  const rows = items
    .map((it) => {
      const fs = itemFields(it);
      if (!fs.length) return null;
      const name = isPoint(it) ? POINTS[kindOf(it)].name : itemName(it);
      return h('div', { class: 'subcard stack' }, h('h3', { style: 'margin:0' }, name + (it.status === 'remove' ? (isPoint(it) ? ' (cap)' : ' (comes out)') : '')), h('div', { class: 'form-grid' }, fs));
    })
    .filter((x): x is HTMLDivElement => !!x);

  c.body.replaceChildren(
    h(
      'section',
      { class: 'card stack' },
      h('h2', {}, `Wall ${number}, existing`),
      h('p', { class: 'small muted', style: 'margin:0' }, 'Facing the wall from inside the room. What comes out is dashed. Centerlines show where the drain, mirror and light box are now.'),
      h('div', { class: 'ex-wrap' }, svg),
    ),
    h(
      'section',
      { class: 'card stack' },
      h('h2', {}, 'Measurements'),
      h(
        'p',
        { class: 'small muted', style: 'margin:0' },
        'Heights and centerlines as they are now. They’re the same numbers the floor plan uses, so each is entered once. ',
        h('a', { href: href({ name: 'plan', jobId }) }, 'Add or move items in the floor plan'),
        '.',
      ),
      rows.length ? rows : h('p', { class: 'note' }, 'Nothing on this wall yet. Add the existing fixtures in the floor plan, then Place plumbing points.'),
    ),
    h('section', { class: 'card stack' }, h('h2', {}, 'Changes on this wall'), changesEl),
  );
  redraw();
}
