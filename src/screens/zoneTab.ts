/**
 * The vanity zone detail screen (owner, Dec 22; docs/details-plan.md step 2): tap the vanity on its wall, and the
 * stretch around it opens zoomed in and dimensioned, as big as the screen allows (owner: "I just want the max sized
 * view of the vanity so I can easily see key dimensions"). Lines turns the dashed lines to the heights on and off;
 * Build opens the vanity builder until editing moves here (step 3).
 */
import { h } from '../lib/dom';
import { panZoom } from '../lib/panzoom';
import { drawVanityZone } from '../plan/vanityZone';
import { href } from '../router';
import type { WallCtx } from './wallScreen';

const LINES_KEY = 'zoneLines';

function linesOn(): boolean {
  try {
    return localStorage.getItem(LINES_KEY) !== 'off';
  } catch {
    return true;
  }
}

export function renderZoneTab(ctx: WallCtx): void {
  const { doc, wall, jobId, body } = ctx;
  const room = doc.rooms.find((r) => r.id === wall.roomId) ?? doc.rooms[0]!;
  let lines = linesOn();
  const wrap = h('div', { class: 'plan-svg ex-plan dz-wrap' });
  const linesBtn = h('button', {
    type: 'button',
    class: 'tool-btn',
    'aria-pressed': String(lines),
    onclick: () => {
      lines = !lines;
      linesBtn.setAttribute('aria-pressed', String(lines));
      try {
        localStorage.setItem(LINES_KEY, lines ? 'on' : 'off');
      } catch {
        /* this time only */
      }
      paint();
    },
  }, 'Lines');
  const buildBtn = h('a', { class: 'tool-btn dz-build', href: href({ name: 'wall', jobId, wallId: wall.id, tab: 'vanity' }) }, 'Build');
  const tools = h('div', { class: 'plan-tools' }, linesBtn, buildBtn);
  function paint() {
    const d = drawVanityZone(doc, wall, room.ceilingHeight, { lines });
    if (!d) {
      wrap.replaceChildren(h('p', { class: 'empty' }, 'No vanity on this wall.'));
      return;
    }
    wrap.innerHTML = `<svg class="ex-svg dz-svg" viewBox="${d.vb}" role="img" aria-label="Vanity zone, wall ${ctx.number}: ${d.zone.left.what || '24″'} to ${d.zone.right.what || '24″'}">${d.svg}</svg>`;
    const svg = wrap.querySelector('svg');
    if (svg) panZoom(svg);
  }
  paint();
  body.replaceChildren(h('section', { class: 'card plan-card dz-card' }, tools, wrap));
}
