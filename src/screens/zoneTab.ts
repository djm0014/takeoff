/**
 * The vanity zone detail screen (owner, Dec 22; docs/details-plan.md step 2): tap the vanity on its wall, and the
 * stretch around it opens zoomed in and fully dimensioned. Viewing only for now; editing moves here in step 3, until
 * then "Edit in the vanity builder" opens it.
 */
import { h } from '../lib/dom';
import { panZoom } from '../lib/panzoom';
import { drawVanityZone, ZONE_REACH, type ZoneStop } from '../plan/vanityZone';
import { href } from '../router';
import type { WallCtx } from './wallScreen';

const side = (s: ZoneStop) => (s.what ? s.what.toLowerCase() : `${ZONE_REACH}″ past it`);

export function renderZoneTab(ctx: WallCtx): void {
  const { doc, wall, jobId, body } = ctx;
  const room = doc.rooms.find((r) => r.id === wall.roomId) ?? doc.rooms[0]!;
  const d = drawVanityZone(doc, wall, room.ceilingHeight);
  const back = h('a', { class: 'btn', href: href({ name: 'wall', jobId, wallId: wall.id, tab: 'design' }) }, 'Whole wall');
  if (!d) {
    body.replaceChildren(h('main', {}, h('p', { class: 'empty' }, 'No vanity on this wall.'), back));
    return;
  }
  const wrap = h('div', { class: 'plan-svg ex-plan dz-wrap' });
  wrap.innerHTML = `<svg class="ex-svg dz-svg" viewBox="${d.vb}" role="img" aria-label="Vanity zone, wall ${ctx.number}">${d.svg}</svg>`;
  const svg = wrap.querySelector('svg');
  if (svg) panZoom(svg);
  const z = d.zone;
  body.replaceChildren(
    wrap,
    h(
      'section',
      { class: 'card stack dz-card' },
      h('div', { class: 'row' }, h('h2', {}, 'Vanity zone'), h('span', { class: 'spacer' }), h('span', { class: 'small muted' }, `Left: ${side(z.left)} · Right: ${side(z.right)}`)),
      h('p', { class: 'small muted', style: 'margin:0' }, 'Out to the nearest thing on each side, or 24″ past the vanity when nothing is closer. Heights are AFF.'),
      h('div', { class: 'row' }, back, h('a', { class: 'btn primary', href: href({ name: 'wall', jobId, wallId: wall.id, tab: 'vanity' }) }, 'Edit in the vanity builder')),
    ),
  );
}
