/**
 * The menu (owner, Dec 12): a ☰ button at the end of every top bar opens a panel from the left
 * with everything that isn't a list to jot on: Home, this job's screens, recent jobs, the running
 * list, Settings, light or dark, and (coming with sync) account and profile. A button, not a swipe
 * from the left edge: that's the phone's own back ("left-edge would compete"). The bolt stays for
 * the lists.
 */
import type { JobDoc } from '../data/model';
import { jobs, type JobSummary } from '../data/storage';
import { backUpNow, backupLine, loadAllJobs } from './backup';
import { h, icon } from '../lib/dom';
import { applyTheme, loadTheme, type ThemeChoice } from '../lib/theme';
import { href, parseRoute, type Route } from '../router';

export const MENU_ICON = 'M4 6.5h16M4 12h16M4 17.5h16';
const CLOSE = 'M6 6l12 12M18 6L6 18';

/** Which of the menu's rows the current screen is, to mark it. */
function here(r: Route): string {
  switch (r.name) {
    case 'jobs':
      return 'home';
    case 'job':
      return 'job';
    case 'plan':
      return 'plan';
    case 'wall':
      return 'plan';
    case 'drawings':
      return 'drawings';
    case 'parts':
      return r.jobId ? 'parts' : 'running';
    case 'settings':
      return 'settings';
    default:
      return r.name;
  }
}

/** "today", "yesterday", "Dec 3". */
function when(iso: string): string {
  const d = new Date(iso);
  if (isNaN(+d)) return '';
  const day = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((day(new Date()) - day(d)) / 86400000);
  if (diff <= 0) return 'today';
  if (diff === 1) return 'yesterday';
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function menuButton(): HTMLElement {
  const btn = h('button', { class: 'icon-btn menu-btn', type: 'button', 'aria-label': 'Menu', title: 'Menu', 'aria-expanded': 'false' }, icon(MENU_ICON));
  btn.addEventListener('click', () => openMenu(btn));
  return btn;
}

function openMenu(btn: HTMLElement) {
  document.querySelector('.nav-wrap')?.remove();
  const route = parseRoute(location.hash);
  const jobId = 'jobId' in route ? route.jobId : undefined;
  const cur = here(route);

  const panel = h('nav', { class: 'nav-panel', 'aria-label': 'Menu' });
  const wrap = h('div', { class: 'nav-wrap' }, h('div', { class: 'nav-scrim', onclick: () => close() }), panel);
  const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
  function close() {
    wrap.classList.remove('open');
    btn.setAttribute('aria-expanded', 'false');
    document.removeEventListener('keydown', onKey);
    window.removeEventListener('hashchange', close);
    setTimeout(() => wrap.remove(), 200);
  }
  document.addEventListener('keydown', onKey);
  window.addEventListener('hashchange', close);

  const row = (key: string, title: string, to: string, sub?: string) =>
    h(
      'a',
      { class: `nav-row${key === cur ? ' on' : ''}`, href: to, 'aria-current': key === cur ? 'page' : null, onclick: () => close() },
      h('b', {}, title),
      sub ? h('span', {}, sub) : null,
    );
  const group = (title: string | null, ...rows: (HTMLElement | null)[]) =>
    h('div', { class: 'nav-group' }, title ? h('div', { class: 'nav-label' }, title) : null, ...rows);

  const jobGroup = h('div');
  const recent = h('div');
  if (jobId) {
    jobGroup.append(
      group(
        'This job',
        row('job', 'Job home', href({ name: 'job', jobId })),
        row('plan', 'Floor plan and walls', href({ name: 'plan', jobId })),
        row('drawings', 'Drawings', href({ name: 'drawings', jobId })),
        row('punch', 'Punch list', href({ name: 'punch', jobId })),
        row('parts', 'Parts to order', href({ name: 'parts', jobId })),
        row('survey', 'Site survey', href({ name: 'survey', jobId })),
        row('takeoff', 'Takeoff', href({ name: 'takeoff', jobId })),
      ),
    );
  }
  void jobs()
    .list()
    .then((list: JobSummary[]) => {
      const mine = list.find((j) => j.id === jobId);
      if (mine) jobGroup.querySelector('.nav-label')!.textContent = mine.name || 'This job';
      // The same house's other jobs first (owner, Dec 12: projects), then the most recent others.
      const house = mine?.project ? list.filter((j) => j.id !== jobId && j.project?.id === mine.project!.id) : [];
      if (house.length) recent.append(group(`Also in ${mine!.project!.name}`, ...house.map((j) => row(`job:${j.id}`, j.name || 'Untitled job', href({ name: 'job', jobId: j.id }), `Changed ${when(j.updatedAt)}`))));
      const others = [...list]
        .filter((j) => j.id !== jobId && !house.includes(j))
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
        .slice(0, 3);
      if (others.length) recent.append(group('Recent jobs', ...others.map((j) => row(`job:${j.id}`, j.name || 'Untitled job', href({ name: 'job', jobId: j.id }), `Changed ${when(j.updatedAt)}`))));
    }, () => {});

  // Light or dark, as the old button cycled it, now all three at once.
  let theme = loadTheme();
  const seg = h('div', { class: 'seg nav-theme', role: 'group', 'aria-label': 'Light or dark' });
  const paintSeg = () =>
    seg.replaceChildren(
      ...(['auto', 'light', 'dark'] as ThemeChoice[]).map((t) =>
        h('button', { type: 'button', 'aria-pressed': String(theme === t), onclick: () => { theme = t; applyTheme(t); paintSeg(); } }, t === 'auto' ? 'Match phone' : t === 'light' ? 'Light' : 'Dark'),
      ),
    );
  paintSeg();

  // Back up all jobs (owner, Dec 13): the jobs are read now so the tap can open the share sheet.
  let all: JobDoc[] | null = null;
  void loadAllJobs().then((d) => (all = d), () => (all = []));
  const backupRow = h(
    'button',
    {
      class: 'nav-row',
      type: 'button',
      onclick: () => {
        if (!all) return;
        backUpNow(all);
        close();
      },
    },
    h('b', {}, 'Back up all jobs'),
    h('span', {}, `${backupLine()} · save it to Files or iCloud Drive`),
  );

  panel.append(
    h('div', { class: 'nav-head' }, h('b', {}, 'Menu'), h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Close menu', onclick: () => close() }, icon(CLOSE))),
    group(null, row('home', 'Home', href({ name: 'jobs' }), 'All jobs')),
    jobGroup,
    recent,
    group(null, row('running', 'Running list', href({ name: 'parts' }), 'Not tied to a job')),
    group(null, backupRow),
    group(null, row('settings', 'Settings', href({ name: 'settings' }), 'Title block, paper and scale, line weights')),
    h('div', { class: 'nav-group' }, h('div', { class: 'nav-label' }, 'Light or dark'), seg),
    h('div', { class: 'nav-group' }, h('div', { class: 'nav-row off', 'aria-disabled': 'true' }, h('b', {}, 'Account and profile'), h('span', {}, 'Comes with sync'))),
  );

  btn.setAttribute('aria-expanded', 'true');
  document.body.append(wrap);
  requestAnimationFrame(() => wrap.classList.add('open'));
}
