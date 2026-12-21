/**
 * Job home (owner, Dec 7, 2026: rebuilt around the floor plan; mock-up
 * reviewed with the owner's comments). It shows where the job stands and one
 * tap puts you in the right builder; nothing is edited here ("the home screen
 * isn't the best for editing"). Top to bottom: the floor plan drawing with
 * Existing / Demo / Design; on an empty room, "What's in the room now?" (tap
 * one: the floor plan opens in Build with it placed); Elevations, every wall,
 * even empty ones; Drawings; the punch list and parts; Add-ons (Survey, Tile
 * layout, Takeoff, Framing) greyed but tappable; job details.
 */
import { jobFileName, toJobFile } from '../data/jobfile';
import { PRESET_LABELS, type Job, type JobDoc, type Preset, type Wall } from '../data/model';
import { openNewJob } from './newJob';
import { jobs } from '../data/storage';
import { openProjectSheet } from './projectSheet';
import { inSet, jobSheets } from '../drawings/sheets';
import { downloadText, h, menuButton, toast } from '../lib/dom';
import { drawPlan } from '../plan/draw';
import { bulkheadLayer, designOn, drawExisting, existingOn, wetTileSvg, wetFixturesSvg } from '../plan/elevation';
import { isPlanItem, ITEM_NAMES, type PlanItemType } from '../plan/items';
import { wetTileOn } from '../plan/wetTile';
import { namedIcon } from '../plan/icons';
import { geometry, minorWall, roomWalls } from '../plan/room';
import { groupParts } from '../parts/parts';
import { groupPunch } from '../parts/punch';
import { wallGroups } from '../tile/group';
import { readVanity, vanityItemOf } from '../vanity/bind';
import { drawElevation } from '../vanity/draw';
import { solve } from '../vanity/solve';
import { drawWallItems, wallItemsOn, wallPts } from '../vanity/wallItems';
import { formatInches } from '../lib/inches';
import { go, href } from '../router';
import { wallName } from '../plan/wallNames';
import { topbar } from './shell';
import { openChecks } from './jobSummary';
import { setHandoff } from './handoff';
import { syncVanityLooks } from '../vanity/extras';

/** A design has been started: anything new in the job. */
const designStarted = (doc: JobDoc) => doc.items.some((i) => i.status === 'new');

const svgEl = (html: string): HTMLElement => {
  const d = h('div', { class: 'jh-draw' });
  d.innerHTML = html;
  return d;
};

/** The floor plan card: the drawing (tap → the floor plan), its checks, the three views. */
function planCard(doc: JobDoc): HTMLElement {
  const jobId = doc.job.id;
  const room = doc.rooms[0];
  const walls = room ? roomWalls(doc, room.id) : [];
  const design = designStarted(doc);
  const status = h('a', { class: 'jh-checks small', href: href({ name: 'plan', jobId, view: design ? 'design' : 'existing' }) });
  const head = h('div', { class: 'row' }, h('h2', {}, 'Floor plan'), h('span', { class: 'spacer' }), status);
  let g;
  try {
    g = room && walls.length ? geometry(doc, room.id) : null;
  } catch {
    g = null;
  }
  if (!room || !g || !g.closed) {
    return h(
      'section',
      { class: 'card stack jh-plan' },
      head,
      h('p', { class: 'muted', style: 'margin:0' }, walls.length ? `${walls.length} wall${walls.length === 1 ? '' : 's'} so far; the room isn’t closed yet.` : 'No room yet.'),
      h('a', { class: 'btn primary', href: href({ name: 'plan', jobId, view: 'existing' }) }, walls.length ? 'Keep drawing the room' : 'Draw the room'),
    );
  }
  const svg = drawPlan({ room: g, walls, items: doc.items, view: design ? 'design' : 'existing', zones: [], showDims: false, points: 'none', nextWall: false, labels: true });
  const pic = h('a', { class: 'jh-plan-pic plan-svg', href: href({ name: 'plan', jobId, view: design ? 'design' : 'existing' }), 'aria-label': 'Open the floor plan' }, svgEl(svg));
  const chip = (v: 'existing' | 'demo' | 'design', label: string, on: boolean) => h('a', { class: `jh-chip${on ? ' on' : ''}`, href: href({ name: 'plan', jobId, view: v }) }, label);
  // Checks: filled in just after the page shows (tile walls take a moment).
  setTimeout(() => {
    const groups = openChecks(doc);
    const bad = groups.reduce((n, x) => n + x.items.filter((i) => i[0] === 'bad').length, 0);
    const warn = groups.reduce((n, x) => n + x.items.filter((i) => i[0] === 'warn').length, 0);
    const first = groups.find((x) => x.items.length);
    if (first) status.setAttribute('href', first.link);
    status.replaceChildren(h('i', { class: `dot ${bad ? 'bad' : warn ? 'warn' : 'ok'}` }), bad ? `${bad} to fix` : warn ? `${warn} to look at` : 'Checks pass');
  }, 0);
  // Just the basics (owner, Dec 8: "let's just state the square footage. some rooms aren't going to be perfect
  // rectangles"): floor area and the ceiling, the one number the plan doesn't show.
  const line = `${(g.area / 144).toFixed(1)} sq ft · ${formatInches(room.ceilingHeight)} ceiling`;
  return h(
    'section',
    { class: 'card stack jh-plan' },
    head,
    pic,
    h('div', { class: 'row jh-views' }, chip('existing', 'Existing', !design), chip('demo', 'Demo', false), chip('design', 'Design', design)),
    line ? h('p', { class: 'small muted', style: 'margin:0' }, line) : null,
  );
}

/** An empty room: pick any thing to get started (owner, Dec 7). The floor plan opens in Build with it placed. */
function whatsIn(doc: JobDoc): HTMLElement | null {
  const room = doc.rooms[0];
  if (!room) return null;
  const walls = roomWalls(doc, room.id);
  try {
    if (!walls.length || !geometry(doc, room.id).closed) return null;
  } catch {
    return null;
  }
  const ids = new Set(walls.map((w) => w.id));
  if (doc.items.some((i) => ids.has(i.wallId) && isPlanItem(i))) return null;
  const btn = (t: PlanItemType) => {
    const b = h(
      'button',
      {
        class: 'add-tile',
        type: 'button',
        onclick: () => {
          setHandoff({ jobId: doc.job.id, add: t });
          go({ name: 'plan', jobId: doc.job.id, view: 'existing' });
        },
      },
      ITEM_NAMES[t],
    );
    b.prepend(Object.assign(h('span', { 'aria-hidden': 'true' }), { innerHTML: namedIcon(t) }));
    return b;
  };
  return h(
    'section',
    { class: 'card stack jh-whats' },
    h('h2', {}, 'What’s in the room now?'),
    h('p', { class: 'small muted', style: 'margin:0' }, 'Pick one to get started. The floor plan opens in Build with it placed, ready to slide or type its numbers.'),
    h('div', { class: 'add-grid' }, (['door', 'window', 'tub', 'shower', 'toilet', 'vanity'] as PlanItemType[]).map(btn)),
  );
}

/** A vanity wall's small Design elevation: the vanity layout's drawing, cropped to the wall face. */
function vanityThumb(doc: JobDoc, w: Wall): HTMLElement | null {
  try {
    const D = readVanity(doc, w.id);
    const R = solve(D);
    const wi = wallItemsOn(doc, w.id);
    const fs = Math.max(R.Wd, R.H) / 26;
    const base = drawElevation(D, R, 'elev', { dims: false, compact: true, mep: 'none', pts: wallPts(wi), under: wetTileSvg(doc, w, R.H, Math.max(R.Wd, R.H) / 26, true).svg + wetFixturesSvg(doc, w, R.H, true, { placed: true }) });
    const svg = base
      .replace(/viewBox="[^"]*"/, `viewBox="-3 -3 ${R.Wd + 6} ${R.H + 6}"`)
      .replace('</svg>', `${drawWallItems(wi, R.H, fs, null, 'none')}${bulkheadLayer(doc, w, R.H, fs, true, false, base)}</svg>`);
    const pic = svgEl(svg);
    pic.classList.add('ex-wrap');
    return pic;
  } catch {
    return null;
  }
}

/** One wall's small elevation: Design once a design is started, else Existing; "Empty" when nothing's on it. */
function wallCard(doc: JobDoc, w: Wall, n: number, ceiling: number, design: boolean): HTMLElement {
  // Tile alone counts as something on the wall (Dec 18: a shower's end wall showed "Empty").
  const on = [...(design ? designOn(doc, w) : existingOn(doc, w)), ...wetTileOn(doc, w, ceiling, design).map((t) => t.fixture)];
  let pic: HTMLElement;
  // A vanity wall in Design: the vanity layout's own drawing, so its mirror and lights show (owner, Dec 13:
  // "the mirror doesn't appear in the quick reference elevation").
  const vanity = on.length && design && vanityItemOf(doc, w.id) ? vanityThumb(doc, w) : null;
  if (!on.length) pic = h('div', { class: 'jh-wall-empty' }, 'Empty');
  else if (vanity) pic = vanity;
  else {
    try {
      const d = drawExisting(doc, w, ceiling, { design, mep: 'none', plates: true });
      // crop to the wall face: the labels under it made the wall small
      const W = Math.max(w.length, 12), H = Math.max(ceiling, 60);
      const vb = `-3 -3 ${W + 6} ${H + 6}`;
      pic = svgEl(`<svg class="ex-svg" viewBox="${vb}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Wall ${n}">${d.svg}</svg>`);
      pic.classList.add('ex-wrap');
    } catch {
      pic = h('div', { class: 'jh-wall-empty' }, `Wall ${n}`);
    }
  }
  return h(
    'a',
    { class: 'jh-wall', href: href({ name: 'wall', jobId: doc.job.id, wallId: w.id, ...(design ? {} : { tab: 'existing' as const }) }) },
    pic,
    h('b', {}, wallName(doc, w)),
    h('span', {}, wallName(doc, w) === `Wall ${n}` ? formatInches(w.length) : `Wall ${n} · ${formatInches(w.length)}`),
  );
}

/** Elevations (owner, Dec 7: "let the title be 'Elevations'"): every wall, even empty ones. */
function elevationsCard(doc: JobDoc): HTMLElement | null {
  const room = doc.rooms[0];
  if (!room) return null;
  const walls = roomWalls(doc, room.id);
  if (!walls.length) return null;
  const design = designStarted(doc);
  const shown = walls.filter((w) => !minorWall(doc, w)).length;
  return h(
    'section',
    { class: 'card stack jh-elev' },
    h('div', { class: 'row' }, h('h2', {}, 'Elevations'), h('span', { class: 'spacer' }), h('span', { class: 'small muted' }, `${shown} wall${shown === 1 ? '' : 's'} · ${design ? 'Design' : 'Existing'}`)),
    h('div', { class: 'jh-walls' }, walls.map((w, k) => (minorWall(doc, w) ? null : wallCard(doc, w, k + 1, room.ceilingHeight, design)))),
  );
}

/** Drawings: one button with the sheet count (sheets left out don't count). */
function drawingsBtn(doc: JobDoc): HTMLElement {
  const label = h('span', {}, 'Drawings');
  // Orange once the room is drawn; before that Draw the room is the screen's one orange (owner, Dec 12: one per screen).
  let drawn = false;
  try {
    const room = doc.rooms[0];
    drawn = !!room && geometry(doc, room.id).closed;
  } catch {
    drawn = false;
  }
  const a = h('a', { class: `btn${drawn ? ' primary' : ''} jh-drawings`, href: href({ name: 'drawings', jobId: doc.job.id }) }, label, h('span', {}, 'PDF ›'));
  setTimeout(() => {
    try {
      const n = jobSheets(doc).filter((s) => inSet(doc, s)).length;
      if (n) label.textContent = `Drawings · ${n} sheet${n === 1 ? '' : 's'}`;
    } catch {
      /* the plain label stays */
    }
  }, 0);
  return a;
}

/** The punch list and parts to order, with what's open. */
function listCards(doc: JobDoc): HTMLElement {
  const jobId = doc.job.id;
  const pg = groupParts(doc.parts ?? []);
  const open = groupPunch(doc.punch ?? []).open.length;
  const card = (link: string, n: number, title: string, sub: string, hot: boolean) =>
    h('a', { class: `card jh-list${hot ? ' hot' : ''}`, href: link }, h('span', { class: 'jh-n' }, n ? String(n) : '+'), h('b', {}, title), h('span', { class: 'small muted' }, sub));
  return h(
    'div',
    { class: 'jh-lists' },
    card(href({ name: 'punch', jobId }), open, 'Punch list', open ? 'open' : 'Nothing on it', open > 0),
    card(href({ name: 'parts', jobId }), pg.today.length || pg.later.length, 'Parts to order', pg.today.length ? `today${pg.later.length ? ` · ${pg.later.length} can wait` : ''}` : pg.later.length ? 'can wait' : 'Nothing to order', pg.today.length > 0),
  );
}

/** Add-ons (owner, Dec 7): kept and working, greyed at the bottom, still tappable. */
function addOns(doc: JobDoc): HTMLElement {
  const jobId = doc.job.id;
  const room = doc.rooms[0];
  const walls = room ? roomWalls(doc, room.id) : [];
  let tileWall: string | undefined;
  try {
    tileWall = wallGroups(doc)[0]?.back.id ?? walls.find((w) => w.tileLayout)?.id;
  } catch {
    tileWall = walls.find((w) => w.tileLayout)?.id;
  }
  const link = (label: string, to: string) => h('a', { class: 'jh-addon', href: to }, label);
  return h(
    'section',
    { class: 'jh-addons' },
    h('span', { class: 'small muted' }, 'Add-ons'),
    h(
      'div',
      { class: 'row' },
      link('Survey', href({ name: 'survey', jobId })),
      tileWall
        ? link('Tile layout', href({ name: 'wall', jobId, wallId: tileWall, tab: 'tile' }))
        : h('button', { class: 'jh-addon', type: 'button', onclick: () => toast('Add a tub or shower first; its walls get the tile layout.') }, 'Tile layout'),
      link('Takeoff', href({ name: 'takeoff', jobId })),
      link('Framing', href({ name: 'plan', jobId, view: 'framing' })),
    ),
  );
}

export async function renderJobHome(root: HTMLElement, jobId: string): Promise<void> {
  const store = jobs();
  let doc: JobDoc | null;
  try {
    doc = await store.get(jobId);
  } catch (err) {
    doc = null;
    toast(err instanceof Error ? err.message : 'Could not open that job.', 'error');
  }
  if (!doc) {
    root.replaceChildren(
      topbar('Job not found', { back: href({ name: 'jobs' }) }),
      h('main', {}, h('p', { class: 'empty' }, 'That job is not saved on this phone.')),
    );
    return;
  }
  syncVanityLooks(doc); // the vanity builder's sink type on the plan's vanity (owner, Dec 19)
  let current: JobDoc = doc;

  // The project's name small above the job's (owner, Dec 12: jobs in the same house linked).
  const titleName = h('span', {}, current.job.name);
  const titleProj = h('small', {}, current.job.project?.name ?? '');
  const title = h('h1', { class: current.job.project ? 'tb-two jh-title' : 'jh-title' }, current.job.project ? titleProj : null, titleName);
  const savedNote = h('span', { class: 'saved-note', 'aria-live': 'polite' }, '');

  // Save shortly after typing stops, so every keystroke isn't a write.
  let timer: ReturnType<typeof setTimeout> | undefined;
  let pending: Promise<unknown> = Promise.resolve();
  function scheduleSave() {
    savedNote.textContent = 'Saving…';
    clearTimeout(timer);
    timer = setTimeout(() => {
      pending = store
        .save(current)
        .then((saved) => {
          current = saved;
          savedNote.textContent = 'Saved';
        })
        .catch(() => {
          savedNote.textContent = 'Not saved';
          toast('Could not save. Export the job file to keep a copy.', 'error');
        });
    }, 400);
  }
  // Flush a pending save if the user leaves the screen.
  window.addEventListener(
    'hashchange',
    () => {
      if (timer) {
        clearTimeout(timer);
        void pending.then(() => store.save(current));
      }
    },
    { once: true },
  );

  function textField(label: string, key: keyof Job, attrs: Record<string, string> = {}): HTMLElement {
    const input = h('input', { type: 'text', value: String(current.job[key] ?? ''), ...attrs });
    input.addEventListener('input', () => {
      (current.job[key] as string) = input.value;
      if (key === 'name') titleName.textContent = input.value || 'Untitled job';
      scheduleSave();
    });
    return h('label', { class: 'field' }, h('span', {}, label), input);
  }

  const presetSelect = h(
    'select',
    {},
    (Object.keys(PRESET_LABELS) as Preset[]).map((p) =>
      h('option', { value: p, selected: p === current.job.preset }, PRESET_LABELS[p]),
    ),
  );
  presetSelect.addEventListener('change', () => {
    current.job.preset = presetSelect.value as Preset;
    scheduleSave();
  });

  const notes = h('textarea', {}, current.job.notes);
  notes.addEventListener('input', () => {
    current.job.notes = notes.value;
    scheduleSave();
  });

  /** The other jobs in this job's project, a tap away, or a way to start one. */
  const sameHouse = h('section', { class: 'card stack jh-house', hidden: true });
  async function paintHouse() {
    const p = current.job.project;
    title.className = p ? 'tb-two jh-title' : 'jh-title';
    titleProj.textContent = p?.name ?? '';
    if (p && !titleProj.isConnected) title.prepend(titleProj);
    if (!p) titleProj.remove();
    if (!p) {
      sameHouse.hidden = true;
      return;
    }
    // From this screen's copy, not the saved one: a project just picked may not be saved yet.
    const others = (await store.list()).filter((j) => j.id !== current.job.id && j.project?.id === p.id);
    sameHouse.hidden = false;
    sameHouse.replaceChildren(
      h('div', { class: 'row' }, h('h2', {}, p.name), h('span', { class: 'spacer' }), h('button', { class: 'btn small-btn', type: 'button', onclick: () => void openProject() }, 'Project')),
      others.length
        ? h('div', { class: 'jh-house-jobs' }, ...others.map((j) => h('a', { class: 'btn', href: href({ name: 'job', jobId: j.id }) }, j.name || 'Untitled job')))
        : h('p', { class: 'muted', style: 'margin:0' }, 'No other jobs in this project yet.'),
      h('button', { class: 'btn small-btn', type: 'button', onclick: () => openNewJob({ project: p }) }, 'New job in this project'),
    );
  }
  const openProject = () =>
    openProjectSheet({ id: current.job.id, name: current.job.name, client: current.job.client, address: current.job.address, updatedAt: current.job.updatedAt, ...(current.job.project ? { project: current.job.project } : {}) }, () => void paintHouse(), (p) => {
      if (p) current.job.project = { ...p };
      else delete current.job.project;
      scheduleSave();
    });

  const more = menuButton('Job actions', [
    { label: current.job.project ? 'Project…' : 'Add to a project…', run: () => void openProject() },
    { label: 'Export file', run: () => downloadText(jobFileName(current), toJobFile(current)) },
    {
      label: 'Duplicate',
      run: async () => {
        await pending;
        const copy = await store.duplicate(current.job.id);
        go({ name: 'job', jobId: copy.job.id });
      },
    },
    {
      label: 'Delete',
      danger: true,
      run: async () => {
        if (!confirm(`Delete "${current.job.name}" from this phone?`)) return;
        clearTimeout(timer);
        timer = undefined;
        await store.remove(current.job.id);
        go({ name: 'jobs' });
      },
    },
  ]);

  const bar = topbar(current.job.name, { back: href({ name: 'jobs' }), actions: [more] });
  bar.querySelector('h1')?.replaceWith(title);

  // Job details live behind the Details button (owner, Nov 30).
  const details = h(
    'section',
    { class: 'card stack', hidden: true },
    h('div', { class: 'row' }, h('h2', {}, 'Job details'), h('span', { class: 'spacer' }), savedNote),
    h(
      'div',
      { class: 'form-grid' },
      textField('Job name', 'name', { autocomplete: 'off' }),
      textField('Client', 'client', { autocomplete: 'off' }),
      textField('Address', 'address', { autocomplete: 'street-address' }),
      textField('Contractor', 'contractor', { autocomplete: 'organization' }),
      textField('Date', 'date', { type: 'date' }),
      h('label', { class: 'field' }, h('span', {}, 'Who it is for'), presetSelect),
    ),
    h('label', { class: 'field' }, h('span', {}, 'Notes'), notes),
  );


  const detailsBtn = h(
    'button',
    {
      class: 'btn',
      type: 'button',
      'aria-expanded': 'false',
      onclick: () => {
        details.hidden = !details.hidden;
        detailsBtn.setAttribute('aria-expanded', String(!details.hidden));
        detailsBtn.textContent = details.hidden ? 'Job details' : 'Hide job details';
        if (!details.hidden) details.scrollIntoView({ block: 'start', behavior: 'smooth' });
      },
    },
    'Job details',
  );

  const main = h(
    'main',
    { class: 'stack job-home' },
    sameHouse,
    planCard(current),
    whatsIn(current),
    elevationsCard(current),
    drawingsBtn(current),
    listCards(current),
    addOns(current),
    detailsBtn,
    details,
  );

  root.replaceChildren(bar, main);
  void paintHouse();
}
