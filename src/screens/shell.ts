import { h, icon, ICONS } from '../lib/dom';
import { shortcutsButton } from './shortcuts';
import { applyTheme, loadTheme, nextTheme, THEME_LABELS } from '../lib/theme';

/**
 * The top bar every screen shares, the same spots every time (owner, Dec 12):
 * back at the left (to the screen above, not the last screen), the title (with the job's name
 * small above it on a job's screens), the screen's own extras, then the house (Home: the Jobs
 * list), shortcuts and dark mode, always last and in that order. The Jobs screen is Home: no house.
 */
export function topbar(title: string | Node, opts: { back?: string; job?: string; isHome?: boolean; actions?: HTMLElement[] } = {}): HTMLElement {
  let theme = loadTheme();
  const themeBtn = h(
    'button',
    { class: 'icon-btn', type: 'button', 'aria-label': THEME_LABELS[theme], title: THEME_LABELS[theme] },
    icon(ICONS.theme),
  );
  themeBtn.addEventListener('click', () => {
    theme = nextTheme(theme);
    applyTheme(theme);
    themeBtn.setAttribute('aria-label', THEME_LABELS[theme]);
    themeBtn.title = THEME_LABELS[theme];
  });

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
    themeBtn,
  );
}
