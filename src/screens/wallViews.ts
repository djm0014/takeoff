/**
 * The wall screen's Demo and Framing views (owner, Dec 5, 2026: elevations
 * "linked like the plans are", with Existing, Demo, Framing and Design at the
 * bottom). Demo marks what comes off this wall, the same marks as the floor
 * plan's Demo view; Framing draws the wall's studs, openings and blocking.
 */
import type { Item } from '../data/model';
import { h, toast } from '../lib/dom';
import { drawExisting } from '../plan/elevation';
import { itemName } from '../plan/items';
import { isPoint, pointInfo } from '../plan/points';
import { drawWallFraming } from '../plan/wallFraming';
import { href } from '../router';
import type { WallCtx } from './wallScreen';

const SVGNS = 'http://www.w3.org/2000/svg';
const nameOf = (it: Item) => (isPoint(it) ? pointInfo(it).name : itemName(it));

function svgEl(label: string): SVGSVGElement {
  const svg = document.createElementNS(SVGNS, 'svg');
  svg.setAttribute('class', 'ex-svg');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', label);
  return svg;
}

const WALL_DEMO: [string, string][] = [
  ['', 'Stays'],
  ['gut', 'Gut to the studs'],
  ['remove', 'Wall comes out'],
];

export function renderDemoTab(c: WallCtx): void {
  const { doc, wall, number, saver } = c;
  const room = doc.rooms.find((r) => r.id === wall.roomId) ?? doc.rooms[0]!;
  const svg = svgEl(`Wall ${number}, demo`);
  // Marking needs Build, as on the floor plan (Dec 3: "Build is building; the rest is viewing").
  let build = false;
  const buildBtn = h('button', { type: 'button', class: 'tool-btn' });
  const hint = h('p', { class: 'small muted', style: 'margin:0' });
  const wallChips = h('div', { class: 'chips', role: 'group', 'aria-label': 'This wall' });
  const list = h('div', { class: 'stack' });

  const changed = () => {
    saver.schedule();
    redraw();
  };
  function redraw() {
    const d = drawExisting(doc, wall, room.ceilingHeight, { demo: true, plates: true });
    svg.setAttribute('viewBox', d.vb);
    svg.innerHTML = d.svg;
    svg.classList.toggle('marking', build);
    buildBtn.textContent = build ? 'Done' : 'Build';
    buildBtn.setAttribute('aria-pressed', String(build));
    hint.textContent = build ? 'Tap a fixture or point to mark it coming out (points are capped); tap again to keep it.' : 'Build to mark what comes off this wall.';
    wallChips.replaceChildren(
      ...WALL_DEMO.map(([k, label]) =>
        h(
          'button',
          {
            type: 'button',
            class: 'chip',
            'aria-pressed': String((wall.demo ?? '') === k),
            disabled: !build,
            onclick: () => {
              wall.demo = (k || null) as typeof wall.demo;
              changed();
            },
          },
          label,
        ),
      ),
    );
    const out = doc.items.filter((i) => i.wallId === wall.id && i.status === 'remove');
    const rows: string[] = [];
    if (wall.demo === 'gut') rows.push('Gut the wall to the studs');
    if (wall.demo === 'remove') rows.push('The wall itself comes out');
    for (const it of out) rows.push(isPoint(it) ? `Cap the ${nameOf(it).toLowerCase()}` : `${nameOf(it)} comes out`);
    list.replaceChildren(rows.length ? h('ul', { class: 'checks' }, rows.map((r) => h('li', {}, h('i', { class: 'dot bad' }), h('span', {}, r)))) : h('p', { class: 'small muted', style: 'margin:0' }, 'Nothing marked on this wall yet.'));
  }
  buildBtn.addEventListener('click', () => {
    build = !build;
    redraw();
  });
  // A tap (click), never pointerdown: nothing redraws under a finger.
  svg.addEventListener('click', (e) => {
    if (!build) return;
    const g = (e.target as Element).closest('[data-id]');
    const it = g && doc.items.find((i) => i.id === g.getAttribute('data-id'));
    if (!it || it.status === 'new') return;
    it.status = it.status === 'remove' ? 'existing' : 'remove';
    toast(it.status === 'remove' ? (isPoint(it) ? `${nameOf(it)}: cap it` : `${nameOf(it)}: comes out`) : `${nameOf(it)}: stays`);
    changed();
  });

  c.body.replaceChildren(
    h(
      'section',
      { class: 'card stack' },
      h('div', { class: 'row' }, h('h2', {}, 'Demo'), h('span', { class: 'spacer' }), buildBtn),
      hint,
      h('div', { class: 'ex-wrap' }, svg),
      h('div', { class: 'stack' }, h('span', { class: 'small muted' }, `Wall ${number}`), wallChips),
    ),
    h('section', { class: 'card stack' }, h('h2', {}, 'Comes out on this wall'), list),
  );
  redraw();
}

export function renderFramingTab(c: WallCtx): void {
  const { doc, wall, number, jobId } = c;
  const room = doc.rooms.find((r) => r.id === wall.roomId) ?? doc.rooms[0]!;
  const svg = svgEl(`Wall ${number}, framing`);
  const d = drawWallFraming(doc, wall, room.ceilingHeight);
  svg.setAttribute('viewBox', d.vb);
  svg.innerHTML = d.svg;
  c.body.replaceChildren(
    h(
      'section',
      { class: 'card stack' },
      h('h2', {}, 'Framing'),
      h('p', { class: 'small muted', style: 'margin:0' }, `16″ on center${wall.firstStud !== null ? ` from the first stud at ${wall.firstStud}″` : ' from the left corner'}. New framing in orange.`),
      h('div', { class: 'ex-wrap' }, svg),
    ),
    h(
      'section',
      { class: 'card stack' },
      h('h2', {}, 'Framing to do'),
      d.todo.length ? h('ul', { class: 'checks' }, d.todo.map((t) => h('li', {}, h('i', { class: 'dot ans' }), h('span', {}, t)))) : h('p', { class: 'small muted', style: 'margin:0' }, 'No new openings or blocking on this wall.'),
      wall.tileLayout ? h('a', { class: 'btn small-btn', href: href({ name: 'wall', jobId, wallId: wall.id, tab: 'tile' }) }, 'Niche and furring framing: Tile, then Framing') : null,
    ),
  );
}
