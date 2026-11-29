/**
 * Job home: the job's details and a card for each screen. The screens fill in
 * milestone by milestone; for now the job details save automatically.
 */
import { jobFileName, toJobFile } from '../data/jobfile';
import { PRESET_LABELS, type Job, type JobDoc, type Preset, type Wall } from '../data/model';
import { geometry, roomWalls } from '../plan/room';
import { jobs } from '../data/storage';
import { downloadText, h, menuButton, toast } from '../lib/dom';
import { go, href } from '../router';
import { topbar } from './shell';
import { surveySummary } from './surveyScreen';
import { openChecks, roomLine } from './jobSummary';
import { loadPrices } from '../takeoff/prices';
import { readSettings, takeoff } from '../takeoff/takeoff';
import { money } from './takeoffScreen';

const SCREENS: { title: string; blurb: string; milestone: number }[] = [
  { title: 'Sheets', blurb: 'Printable drawings and schedules.', milestone: 5 },
];

/** The job at a glance: the room in one line, then every screen's open checks. Filled in just after the page shows (tile walls take a moment to check). */
function summaryCard(doc: JobDoc): HTMLElement {
  const body = h('div', { class: 'stack' }, h('p', { class: 'small muted', style: 'margin:0' }, 'Checking…'));
  const count = h('span', { class: 'small muted' }, '');
  const card = h('section', { class: 'card stack summary' }, h('div', { class: 'row' }, h('h2', {}, 'Summary'), h('span', { class: 'spacer' }), count), body);
  setTimeout(() => {
    const groups = openChecks(doc);
    const bad = groups.reduce((n, g) => n + g.items.filter((i) => i[0] === 'bad').length, 0);
    const warn = groups.reduce((n, g) => n + g.items.filter((i) => i[0] === 'warn').length, 0);
    count.textContent = bad || warn ? [bad ? `${bad} to fix` : '', warn ? `${warn} to look at` : ''].filter(Boolean).join(' · ') : 'Nothing open';
    const line = roomLine(doc);
    body.replaceChildren(
      ...(line ? [h('p', { style: 'margin:0;font-weight:600' }, line)] : []),
      ...groups.map((g) =>
        h(
          'div',
          { class: 'sum-group' },
          h('a', { class: 'sum-head', href: g.link }, h('span', {}, g.title), g.note ? h('span', { class: 'small muted' }, g.note) : h('span', { class: 'small muted' }, `${g.items.length} open`)),
          g.items.length ? h('ul', { class: 'checks' }, g.items.map(([lvl, t]) => h('li', {}, h('i', { class: `dot ${lvl}` }), h('span', {}, t)))) : null,
        ),
      ),
    );
  }, 0);
  return card;
}

function takeoffCard(doc: JobDoc): HTMLElement {
  const status = h('span', { class: 'status' }, 'Figuring…');
  // Tile walls take a moment to count: fill in just after the page shows.
  setTimeout(() => {
    try {
      const t = takeoff(doc, readSettings(doc), loadPrices());
      status.textContent = t.lines.length ? `${t.lines.length} item${t.lines.length === 1 ? '' : 's'} · ${money(t.total)}` : 'Start the floor plan first';
    } catch {
      status.textContent = 'Open to see';
    }
  }, 0);
  return h(
    'a',
    { class: 'card screen-card link-card', href: href({ name: 'takeoff', jobId: doc.job.id }) },
    h('h3', {}, 'Takeoff'),
    h('p', { class: 'small muted', style: 'margin:0' }, 'Board, drywall, waterproofing, tile and setting materials, with prices.'),
    status,
  );
}

function surveyCard(doc: JobDoc): HTMLElement {
  const s = surveySummary(doc);
  const bad = s.flags.filter((f) => f[0] === 'bad').length;
  const status = !doc.survey
    ? 'Not started'
    : `${s.answered} of ${s.total} answered · ${s.flags.length} flag${s.flags.length === 1 ? '' : 's'}${bad ? ` (${bad} serious)` : ''}`;
  return h(
    'a',
    { class: 'card screen-card link-card', href: href({ name: 'survey', jobId: doc.job.id }) },
    h('h3', {}, 'Site survey'),
    h('p', { class: 'small muted', style: 'margin:0' }, 'Field checklist, flags, fan size and a report to copy.'),
    h('span', { class: 'status' }, status),
  );
}

function floorPlanCard(doc: JobDoc): HTMLElement {
  const room = doc.rooms[0];
  const walls = room ? roomWalls(doc, room.id) : [];
  let status = 'Not started';
  if (room && walls.length) {
    const g = geometry(doc, room.id);
    const ids = new Set(walls.map((w) => w.id));
    const items = doc.items.filter((it) => ids.has(it.wallId) && it.type !== 'point').length;
    status = g.closed
      ? `${walls.length} walls · ${(g.area / 144).toFixed(1)} sq ft · ${items} item${items === 1 ? '' : 's'}`
      : `${walls.length} walls · room not closed yet`;
  }
  return h(
    'a',
    { class: 'card screen-card link-card', href: href({ name: 'plan', jobId: doc.job.id }) },
    h('h3', {}, 'Floor plan'),
    h('p', { class: 'small muted', style: 'margin:0' }, 'Room, walls, doors, windows and fixtures.'),
    h('span', { class: 'status' }, status),
  );
}

function vanityCard(doc: JobDoc): HTMLElement {
  const room = doc.rooms[0];
  const walls = room ? roomWalls(doc, room.id) : [];
  const withVanity = walls.filter((w) => doc.items.some((i) => i.wallId === w.id && i.type === 'vanity' && i.status !== 'remove'));
  return h(
    'div',
    { class: 'card screen-card' },
    h('h3', {}, 'Vanity wall'),
    h('p', { class: 'small muted', style: 'margin:0' }, 'Centerlines, mirror, lights, outlets, cabinet.'),
    withVanity.length
      ? h(
          'div',
          { class: 'row', style: 'margin-top:8px' },
          withVanity.map((w) => h('a', { class: 'btn small-btn', href: href({ name: 'wall', jobId: doc.job.id, wallId: w.id }) }, `Wall ${w.number}`)),
        )
      : h('span', { class: 'status' }, walls.length ? 'Add a vanity in the floor plan' : 'Start the floor plan first'),
  );
}

function tileCard(doc: JobDoc): HTMLElement {
  const room = doc.rooms[0];
  const walls = room ? roomWalls(doc, room.id) : [];
  const wet = (w: Wall) => doc.items.some((i) => i.wallId === w.id && (i.type === 'tub' || i.type === 'shower') && i.status !== 'remove');
  const tiled = walls.filter((w) => w.tileLayout || wet(w));
  return h(
    'div',
    { class: 'card screen-card' },
    h('h3', {}, 'Tile and niche'),
    h('p', { class: 'small muted', style: 'margin:0' }, 'Tile layout with no slivers, niche rough-in, framing, sheets A-1 and A-2.'),
    tiled.length
      ? h(
          'div',
          { class: 'row', style: 'margin-top:8px' },
          tiled.map((w) => h('a', { class: 'btn small-btn', href: href({ name: 'wall', jobId: doc.job.id, wallId: w.id, tab: 'tile' }) }, `Wall ${w.number}`)),
        )
      : h('span', { class: 'status' }, walls.length ? 'Open any wall from the floor plan, or add a tub or shower' : 'Start the floor plan first'),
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
  let current: JobDoc = doc;

  const title = h('h1', {}, current.job.name);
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
      if (key === 'name') title.textContent = input.value || 'Untitled job';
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

  const more = menuButton('Job actions', [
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

  const main = h(
    'main',
    { class: 'stack' },
    summaryCard(current),
    h(
      'section',
      { class: 'card stack' },
      h('div', { class: 'row' }, h('h2', {}, 'Job'), h('span', { class: 'spacer' }), savedNote),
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
    ),
    h('h2', { style: 'margin-top:24px' }, 'Screens'),
    h(
      'div',
      { class: 'screen-grid' },
      surveyCard(current),
      floorPlanCard(current),
      vanityCard(current),
      tileCard(current),
      takeoffCard(current),
      SCREENS.map((s) =>
        h(
          'div',
          { class: 'card screen-card' },
          h('h3', {}, s.title),
          h('p', { class: 'small muted', style: 'margin:0' }, s.blurb),
          h('span', { class: 'status' }, `Coming in milestone ${s.milestone}`),
        ),
      ),
    ),
  );

  root.replaceChildren(bar, main);
}
