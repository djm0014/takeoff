import { h, icon, ICONS } from '../lib/dom';
import { shortcutsButton } from './shortcuts';
import { menuButton } from './menu';

/**
 * The top bar every screen shares, the same spots every time (owner, Dec 12):
 * back at the left (to the screen above, not the last screen), the title (with the job's name
 * small above it on a job's screens), the screen's own extras, then the house (Home: the Jobs
 * list), shortcuts (the bolt: lists only) and the menu (☰: Settings, light or dark…), always last and in that order. The Jobs screen is Home: no house.
 */
export function topbar(
  title: string | Node,
  opts: { back?: string; job?: string; isHome?: boolean; actions?: HTMLElement[]; /** Before the title (the wall screen's key plan). */ lead?: HTMLElement; /** Tap the title for a menu (owner, Dec 16: Plan / Elevation). */ onTitle?: (anchor: HTMLElement) => void } = {},
): HTMLElement {
  const inner = opts.job && typeof title === 'string' ? [h('small', {}, opts.job), h('span', {}, title)] : [title];
  if (opts.onTitle) {
    const b = h('button', { class: 'tb-title', type: 'button', 'aria-haspopup': 'menu', 'aria-label': `${typeof title === 'string' ? title : 'This drawing'}: switch between plan and elevations` }, ...inner, h('span', { class: 'tb-caret', 'aria-hidden': 'true' }, '▾')) as HTMLButtonElement;
    b.addEventListener('click', () => opts.onTitle!(b));
    return h(
      'header',
      { class: 'topbar' },
      opts.back ? h('a', { class: 'icon-btn', href: opts.back, 'aria-label': 'Back' }, icon(ICONS.back)) : null,
      opts.lead ?? null,
      h('h1', { class: opts.job && typeof title === 'string' ? 'tb-two' : '' }, b),
      ...(opts.actions ?? []),
      opts.isHome ? null : h('a', { class: 'icon-btn tb-home', href: '#/', 'aria-label': 'Home: all jobs', title: 'Home' }, icon(ICONS.home)),
      shortcutsButton(),
      menuButton(),
    );
  }
  return h(
    'header',
    { class: 'topbar' },
    opts.back ? h('a', { class: 'icon-btn', href: opts.back, 'aria-label': 'Back' }, icon(ICONS.back)) : null,
    opts.job && typeof title === 'string'
      ? h('h1', { class: 'tb-two' }, h('small', {}, opts.job), h('span', {}, title))
      : h('h1', {}, title),
    ...(opts.actions ?? []),
    opts.isHome ? null : h('a', { class: 'icon-btn tb-home', href: '#/', 'aria-label': 'Home: all jobs', title: 'Home' }, icon(ICONS.home)),
    shortcutsButton(),
    menuButton(),
  );
}
