import { h, icon, ICONS } from '../lib/dom';
import { shortcutsButton } from './shortcuts';
import { applyTheme, loadTheme, nextTheme, THEME_LABELS } from '../lib/theme';

/** The top bar every screen shares. */
/** `home`: a one-tap way back to the job home from screens deeper than the floor plan (owner, Nov 30). */
export function topbar(title: string | Node, opts: { back?: string; home?: string; actions?: HTMLElement[] } = {}): HTMLElement {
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
    h('h1', {}, title),
    ...(opts.actions ?? []),
    opts.home ? h('a', { class: 'icon-btn', href: opts.home, 'aria-label': 'Job home', title: 'Job home' }, icon(ICONS.home)) : null,
    shortcutsButton(),
    themeBtn,
  );
}
