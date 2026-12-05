/**
 * Wall screen: one wall at a time, with a tab for each kind of work on it:
 * Vanity (the old Vanity Wall Solver) and Tile (the old Niche Rough-In
 * Planner). Each tab is its own file; this file loads the wall and shows the
 * tabs.
 */
import type { JobDoc, Wall } from '../data/model';
import { jobs, type JobStore } from '../data/storage';
import { autosave, type Autosaver } from '../lib/autosave';
import { h, icon, toast } from '../lib/dom';
import { formatInches } from '../lib/inches';
import { VIEW_ICONS } from '../plan/icons';
import { keyPlanSvg } from '../plan/keyPlan';
import { roomWalls } from '../plan/room';
import { href, type WallTab } from '../router';
import { vanityItemOf } from '../vanity/bind';
import { topbar } from './shell';
import { renderTileTab } from './tileTab';
import { renderExistingTab } from './existingTab';
import { renderVanityTab } from './vanityTab';
import { renderDemoTab, renderFramingTab } from './wallViews';

/** What a tab gets to work with. */
export interface WallCtx {
  root: HTMLElement;
  doc: JobDoc;
  wall: Wall;
  /** Wall number in the walk. */
  number: number;
  jobId: string;
  bar: HTMLElement;
  /** The tab's own area, under the tab strip. */
  body: HTMLElement;
  saver: Autosaver;
  store: JobStore;
  /** Load the wall again and redraw the tab. */
  rerender: () => Promise<void>;
}

export type WallView = 'existing' | 'demo' | 'framing' | 'design';
const WALL_VIEWS: [WallView, string][] = [
  ['existing', 'Existing'],
  ['demo', 'Demo'],
  ['framing', 'Framing'],
  ['design', 'Design'],
];

/** The wall's Design part last opened (vanity or tile), else the one it has. */
export function designPart(doc: JobDoc, wall: Wall): 'vanity' | 'tile' {
  try {
    const v = localStorage.getItem(`wallPart:${wall.id}`);
    if (v === 'vanity' || v === 'tile') return v;
  } catch {
    /* fine without */
  }
  return defaultTab(doc, wall);
}
function rememberPart(wallId: string, part: WallTab) {
  try {
    localStorage.setItem(`wallPart:${wallId}`, part);
  } catch {
    /* fine without */
  }
}

/** A wall's name from what's on it: "Vanity wall", "Tub wall"… */
export function wallName(doc: JobDoc, wall: Wall, number: number): string {
  const on = doc.items.filter((i) => i.wallId === wall.id && i.status !== 'remove');
  if (on.some((i) => i.type === 'tub')) return 'Tub wall';
  if (on.some((i) => i.type === 'shower')) return 'Shower wall';
  if (on.some((i) => i.type === 'vanity')) return 'Vanity wall';
  if (on.some((i) => i.type === 'toilet')) return 'Toilet wall';
  if (on.some((i) => i.type === 'door')) return 'Door wall';
  if (on.some((i) => i.type === 'window')) return 'Window wall';
  return `Wall ${number}`;
}

/** The tab a wall opens on when the link doesn't say. */
export function defaultTab(doc: JobDoc, wall: Wall): 'vanity' | 'tile' {
  if (vanityItemOf(doc, wall.id)) return 'vanity';
  const wet = doc.items.some((i) => i.wallId === wall.id && (i.type === 'tub' || i.type === 'shower') && i.status !== 'remove');
  return wall.tileLayout || wet ? 'tile' : 'vanity';
}

export async function renderWallScreen(root: HTMLElement, jobId: string, wallId: string, tab?: WallTab): Promise<void> {
  const store = jobs();
  let loaded: JobDoc | null = null;
  try {
    loaded = await store.get(jobId);
  } catch {
    toast('Could not open that job.', 'error');
  }
  const wall = loaded?.walls.find((w) => w.id === wallId);
  if (!loaded || !wall) {
    root.replaceChildren(
      topbar('Wall not found', { back: href(loaded ? { name: 'plan', jobId } : { name: 'jobs' }) }),
      h('main', {}, h('p', { class: 'empty' }, 'That wall is not in this job.')),
    );
    return;
  }
  const doc: JobDoc = loaded;
  const number = roomWalls(doc, wall.roomId).findIndex((w) => w.id === wall.id) + 1;
  const which = tab ?? defaultTab(doc, wall);

  const savedNote = h('span', { class: 'saved-note', 'aria-live': 'polite' }, '');
  const saver = autosave(store, () => doc, (t) => (savedNote.textContent = t));
  const bar = topbar(`Wall ${number}`, { back: href({ name: 'plan', jobId, view: which === 'vanity' || which === 'tile' ? 'design' : which }), home: href({ name: 'job', jobId }), actions: [savedNote] });
  // Linked like the floor plan (owner, Dec 5): Existing, Demo, Framing, Design along the bottom; Design is the vanity
  // or the tile drawing, with a switch between them. The arrows and the key plan go from wall to wall in the same view.
  const walls = roomWalls(doc, wall.roomId);
  const design = which === 'vanity' || which === 'tile';
  const view: WallView = design ? 'design' : (which as WallView);
  if (design) rememberPart(wallId, which);
  const tabFor = (w: Wall, v: WallView): WallTab => (v === 'design' ? designPart(doc, w) : v);
  const prev = walls[(number - 2 + walls.length) % walls.length]!;
  const next = walls[number % walls.length]!;
  const arrow = (w: Wall, d: string, label: string) =>
    h('a', { class: 'wall-step', href: href({ name: 'wall', jobId, wallId: w.id, tab: tabFor(w, view) }), 'aria-label': label }, icon(d));
  const keyBtn = h('div', { class: 'key-btn', role: 'group', 'aria-label': 'Key plan: tap a wall to go to it' });
  keyBtn.innerHTML = keyPlanSvg(doc, wall.roomId, wallId);
  keyBtn.addEventListener('click', (e) => {
    const t = (e.target as Element).closest('[data-wall]');
    const w = t && walls.find((x) => x.id === t.getAttribute('data-wall'));
    if (w && w.id !== wallId) location.hash = href({ name: 'wall', jobId, wallId: w.id, tab: tabFor(w, view) });
  });
  const wallNav = h(
    'div',
    { class: 'wall-nav' },
    walls.length > 1 ? arrow(prev, 'M15 5l-7 7 7 7', `Wall ${prev.number}`) : null,
    h('div', { class: 'wall-title' }, h('small', {}, `Wall ${number} of ${walls.length} · ${formatInches(wall.length)}`), h('strong', {}, wallName(doc, wall, number))),
    walls.length > 1 ? arrow(next, 'M9 5l7 7-7 7', `Wall ${next.number}`) : null,
    keyBtn,
  );
  const partSwitch = design
    ? h(
        'nav',
        { class: 'chips part-switch', 'aria-label': 'Design' },
        (
          [
            ['vanity', 'Vanity'],
            ['tile', 'Tile'],
          ] as [WallTab, string][]
        ).map(([t, label]) => h('a', { class: 'chip', href: href({ name: 'wall', jobId, wallId, tab: t }), 'aria-current': t === which ? 'page' : null }, label)),
      )
    : null;
  const tabs = h('div', { class: 'wall-tabs' }, wallNav, partSwitch);
  const nav = h(
    'nav',
    { class: 'plan-nav', 'aria-label': 'Wall view' },
    WALL_VIEWS.map(([v, label]) => {
      const a = h('a', { href: href({ name: 'wall', jobId, wallId, tab: tabFor(wall, v) }), 'aria-current': v === view ? 'page' : null }, label);
      const ic = h('span', { 'aria-hidden': 'true' });
      ic.innerHTML = VIEW_ICONS[v];
      a.prepend(ic);
      return a;
    }),
  );
  const body = h('div', {});
  const main = h('main', { class: 'plan-main' }, tabs, body);
  root.replaceChildren(bar, main, nav);

  const ctx: WallCtx = { root, doc, wall, number, jobId, bar, body, saver, store, rerender: () => renderWallScreen(root, jobId, wallId, which) };
  if (which === 'tile') renderTileTab(ctx);
  else if (which === 'existing') renderExistingTab(ctx);
  else if (which === 'demo') renderDemoTab(ctx);
  else if (which === 'framing') renderFramingTab(ctx);
  else renderVanityTab(ctx);
}
