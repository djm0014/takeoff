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
import { partialTile } from '../tile/group';
import { viewHead, type ViewHead } from './buildRail';
import { topbar } from './shell';
import { renderTileTab } from './tileTab';
import { renderExistingTab } from './existingTab';
import { renderVanityTab } from './vanityTab';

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
  /** Landscape Build's view header: tap it to jump to another view of this wall and keep building (owner, Dec 5). */
  viewHead: ViewHead<WallView>;
  /** Open in Build: the last view was left from Build through the view header. */
  startBuild: boolean;
}

/** Set when the view header jumps views in Build, read once by the next view. */
const BUILD_KEY = 'wallBuild';
function takeBuild(): boolean {
  try {
    const on = sessionStorage.getItem(BUILD_KEY) === '1';
    sessionStorage.removeItem(BUILD_KEY);
    return on;
  } catch {
    return false;
  }
}

export type WallView = 'existing' | 'demo' | 'framing' | 'design';
const WALL_VIEWS: [WallView, string][] = [
  ['existing', 'Existing'],
  ['demo', 'Demo'],
  ['framing', 'Framing'],
  ['design', 'Design'],
];

/** What Design opens on a wall: the vanity drawing when it has a vanity, the tile on a tub or shower wall or one with
 * a tile layout (owner, Dec 5: no Vanity / Tile switch; the vanity's tool row has a Tile button), else the wall as it
 * stays with what's added (owner, Dec 7: "all walls should show up in design with their existing objects"). */
export function designPart(doc: JobDoc, wall: Wall): 'vanity' | 'tile' | 'design' {
  return defaultTab(doc, wall);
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
export function defaultTab(doc: JobDoc, wall: Wall): 'vanity' | 'tile' | 'design' {
  if (vanityItemOf(doc, wall.id)) return 'vanity';
  // Tiled only part way (a tub's end wall, Dec 7): the whole wall, with the tile run on it.
  if (partialTile(doc, wall)) return 'design';
  const wet = doc.items.some((i) => i.wallId === wall.id && (i.type === 'tub' || i.type === 'shower') && i.status !== 'remove');
  return wall.tileLayout || wet ? 'tile' : 'design';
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
  // Linked like the floor plan (owner, Dec 5): Existing, Demo, Framing, Design along the bottom; Design is the vanity
  // drawing (Tile from its tool row) or, on a wall with no vanity, the tile. The arrows and the key plan go from wall to wall in the same view.
  const walls = roomWalls(doc, wall.roomId);
  const design = which === 'vanity' || which === 'tile' || which === 'design';
  const view: WallView = design ? 'design' : (which as WallView);
  const tabFor = (w: Wall, v: WallView): WallTab => (v === 'design' ? designPart(doc, w) : v);
  const prev = walls[(number - 2 + walls.length) % walls.length]!;
  const next = walls[number % walls.length]!;
  // The arrows sit at the screen's edges beside the drawing, no box (owner, Dec 5), so the drawing keeps its width.
  const arrow = (w: Wall, d: string, label: string, side: string) =>
    h('a', { class: `wall-step ${side}`, href: href({ name: 'wall', jobId, wallId: w.id, tab: tabFor(w, view) }), 'aria-label': label }, icon(d));
  // The top bar carries the wall (owner, Dec 5: the header above the drawing took room from it): the key plan small,
  // the wall's name and size. Tapping the key plan opens it big, to tap a wall without fighting a small target.
  const keyBtn = h('button', { class: 'key-btn', type: 'button', 'aria-label': 'Key plan: open it to pick a wall' });
  keyBtn.innerHTML = keyPlanSvg(doc, wall.roomId, wallId);
  const bigKey = h('div', { class: 'key-big' });
  bigKey.innerHTML = keyPlanSvg(doc, wall.roomId, wallId);
  const keyPop = h(
    'div',
    { class: 'key-pop', hidden: true, role: 'dialog', 'aria-label': 'Pick a wall' },
    h('div', { class: 'key-card' }, h('div', { class: 'row' }, h('strong', {}, 'Tap a wall to go to it'), h('span', { class: 'spacer' }), h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Close', onclick: () => (keyPop.hidden = true) }, icon('M6 6l12 12M18 6L6 18'))), bigKey),
  );
  keyBtn.addEventListener('click', () => (keyPop.hidden = false));
  keyPop.addEventListener('click', (e) => {
    const t = (e.target as Element).closest('[data-wall]');
    const w = t && walls.find((x) => x.id === t.getAttribute('data-wall'));
    if (w && w.id !== wallId) location.hash = href({ name: 'wall', jobId, wallId: w.id, tab: tabFor(w, view) });
    else if (!(e.target as Element).closest('.key-card')) keyPop.hidden = true;
  });
  const title = h('div', { class: 'wall-head' }, keyBtn, h('div', { class: 'wall-title' }, h('strong', {}, wallName(doc, wall, number)), h('small', {}, `Wall ${number} of ${walls.length} · ${formatInches(wall.length)}`)));
  const bar = topbar(title, { back: href({ name: 'plan', jobId, view: design ? 'design' : (which as 'existing' | 'demo' | 'framing') }), home: href({ name: 'job', jobId }), actions: [savedNote] });
  const tabs = h(
    'div',
    { class: 'wall-tabs' },
    walls.length > 1 ? arrow(prev, 'M15 4l-8 8 8 8', `Wall ${prev.number}`, 'left') : null,
    walls.length > 1 ? arrow(next, 'M9 4l8 8-8 8', `Wall ${next.number}`, 'right') : null,
    keyPop,
  );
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

  // The floor plan's view header, for the walls (design rule 3): in Build, jump views without leaving Build.
  const vh = viewHead<WallView>(
    WALL_VIEWS.map(([v, name]) => ({ key: v, name, icon: VIEW_ICONS[v] })),
    (v) => {
      if (v === view) return;
      try {
        if (document.documentElement.classList.contains('build-mode')) sessionStorage.setItem(BUILD_KEY, '1');
      } catch {
        /* lands in viewing */
      }
      location.hash = href({ name: 'wall', jobId, wallId, tab: tabFor(wall, v) });
    },
    `Wall ${number}`,
  );
  vh.paint(view);
  const ctx: WallCtx = { root, doc, wall, number, jobId, bar, body, saver, store, rerender: () => renderWallScreen(root, jobId, wallId, which), viewHead: vh, startBuild: takeBuild() };
  if (which === 'tile') renderTileTab(ctx);
  else if (which === 'existing' || which === 'demo' || which === 'framing' || which === 'design') renderExistingTab(ctx, which);
  else renderVanityTab(ctx);
}
