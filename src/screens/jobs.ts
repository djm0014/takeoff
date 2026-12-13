/**
 * Home (owner, Dec 12: "home is now the jobs list"): parts to order today from every job and the
 * running list, then the jobs, most recent first, each on its own card with a small plan, its punch
 * list and its parts. New, open, rename, duplicate, export, import, delete.
 */
import { jobFileName, toJobFile } from '../data/jobfile';
import { backupDue, lastBackup } from '../data/backup';
import { backUpNow, backupLine, restoreFromFile } from './backup';
import type { JobDoc } from '../data/model';
import { homeEntries } from '../data/projects';
import { jobs, type JobSummary } from '../data/storage';
import { openProjectSheet, openRenameProject } from './projectSheet';
import { downloadText, h, icon, ICONS, menuButton, toast } from '../lib/dom';
import { groupParts, listLine, type Part } from '../parts/parts';
import { groupPunch } from '../parts/punch';
import { drawPlan } from '../plan/draw';
import { geometry, roomWalls } from '../plan/room';
import { loadRunning } from '../parts/running';
import { go, href } from '../router';
import { NOTEPAD } from './partsScreen';
import { topbar } from './shell';
import { openNewJob } from './newJob';

// The old tools stay at ./legacy/ (docs/legacy-tools.md); no links here since the switch-over (UX review, Dec 2).

/** When this copy of the app was built, in the phone's own time, and its commit. */
export function buildLabel(): string {
  if (typeof __BUILD__ === 'undefined') return 'dev';
  const d = new Date(__BUILD__.at);
  return `${d.toLocaleString(undefined, { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' })} · ${__BUILD__.sha}`;
}

/** "Changed today", "Changed yesterday", "Changed Dec 3". */
function formatUpdated(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const day = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((day(new Date()) - day(d)) / 86400000);
  if (diff <= 0) return 'Changed today';
  if (diff === 1) return 'Changed yesterday';
  return `Changed ${d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', ...(d.getFullYear() !== new Date().getFullYear() ? { year: 'numeric' } : {}) })}`;
}

/** A small plan of the job's room, so jobs are told apart at a glance; blank until the room is closed. */
function planThumb(doc: JobDoc | null): HTMLElement {
  const box = h('span', { class: 'hc-thumb plan-svg', 'aria-hidden': 'true' });
  const room = doc?.rooms[0];
  if (!doc || !room) return box;
  try {
    const g = geometry(doc, room.id);
    if (!g.closed) return box;
    const design = doc.items.some((i) => i.status === 'new');
    box.innerHTML = drawPlan({ room: g, walls: roomWalls(doc, room.id), items: doc.items, view: design ? 'design' : 'existing', zones: [], showDims: false, points: 'none', nextWall: false, labels: false });
  } catch {
    /* a room that won't draw just shows blank */
  }
  return box;
}

/** Parts to order today, from every job and the running list (owner, Dec 12: lists "tied to jobs but still visible on the home page"). */
function todayCard(rows: { part: Part; from: string; to: string }[]): HTMLElement | null {
  if (!rows.length) return null;
  const MAX = 6;
  return h(
    'section',
    { class: 'card today-card' },
    h('div', { class: 'row' }, h('h2', {}, 'Order today'), h('span', { class: 'spacer' }), h('span', { class: 'today-n' }, String(rows.length))),
    h(
      'ul',
      {},
      ...rows.slice(0, MAX).map((r) => h('li', {}, h('a', { href: r.to }, h('b', {}, r.part.text), h('span', {}, r.from)))),
    ),
    rows.length > MAX ? h('p', { class: 'small muted', style: 'margin:6px 0 0' }, `${rows.length - MAX} more on the lists below`) : null,
  );
}

/** The running list (parts not tied to a job): yellow and dashed, above the jobs, so it doesn't read as a job. */
function runningCard(): HTMLElement {
  return h(
    'a',
    { class: 'running-card', href: href({ name: 'parts' }) },
    icon(NOTEPAD),
    h('span', { class: 'rc-body' }, h('b', {}, 'Running list'), h('span', {}, listLine(loadRunning()))),
    icon(ICONS.plus),
  );
}

export async function renderJobs(root: HTMLElement): Promise<void> {
  const store = jobs();
  const listEl = h('ul', { class: 'job-list' });
  const main = h('main', {});

  const newJob = () => openNewJob();

  function jobRow(job: JobSummary, doc: JobDoc | null, first: boolean): HTMLElement {
    const meta = [job.client, job.address].filter(Boolean).join(' · ');
    const punch = doc ? groupPunch(doc.punch ?? []).open.length : 0;
    const pg = groupParts(doc?.parts ?? []);
    const chip = (to: string, label: string, n: number, sub: string) =>
      h('a', { class: `hc-chip${n ? ' has' : ''}`, href: to }, h('b', {}, label), h('span', {}, sub));
    return h(
      'li',
      { class: `card job-card${first ? ' latest' : ''}` },
      h(
        'div',
        { class: 'hc-top' },
        h(
          'button',
          { class: 'open', type: 'button', onclick: () => go({ name: 'job', jobId: job.id }) },
          planThumb(doc),
          h(
            'span',
            { class: 'hc-text' },
            first ? h('span', { class: 'hc-tag' }, 'Last worked on') : null,
            h('span', { class: 'name' }, job.name || 'Untitled job'),
            meta ? h('span', { class: 'meta' }, meta) : null,
            h('span', { class: 'meta' }, formatUpdated(job.updatedAt)),
          ),
        ),
      menuButton(`More for ${job.name}`, [
        {
          label: job.project ? 'Project…' : 'Add to a project…',
          run: () => void openProjectSheet(job, () => void refresh()),
        },
        {
          label: 'Rename',
          run: async () => {
            const doc = await store.get(job.id);
            if (!doc) return;
            const name = prompt('Job name', doc.job.name);
            if (name === null || !name.trim()) return;
            doc.job.name = name.trim();
            await store.save(doc);
            await refresh();
          },
        },
        {
          label: 'Duplicate',
          run: async () => {
            const copy = await store.duplicate(job.id);
            toast(`Made "${copy.job.name}"`);
            await refresh();
          },
        },
        {
          label: 'Export file',
          run: async () => {
            const doc = await store.get(job.id);
            if (doc) downloadText(jobFileName(doc), toJobFile(doc));
          },
        },
        {
          label: 'Delete',
          danger: true,
          run: async () => {
            if (!confirm(`Delete "${job.name}" from this phone? Export it first if you might need it.`)) return;
            await store.remove(job.id);
            toast(`Deleted "${job.name}"`);
            await refresh();
          },
        },
      ]),
      ),
      h(
        'div',
        { class: 'hc-lists' },
        chip(href({ name: 'punch', jobId: job.id }), 'Punch list', punch, punch ? `${punch} open` : 'Nothing open'),
        chip(href({ name: 'parts', jobId: job.id }), 'Parts', pg.today.length, pg.today.length ? `${pg.today.length} today${pg.later.length ? ` · ${pg.later.length} can wait` : ''}` : pg.later.length ? `${pg.later.length} can wait` : 'Nothing to order'),
      ),
    );
  }

  async function refresh() {
    let list: JobSummary[];
    try {
      list = await store.list();
    } catch {
      listEl.replaceChildren(
        h('li', { class: 'empty' }, 'Saved jobs could not be opened. Private browsing can block saving on this phone.'),
      );
      return;
    }
    if (list.length === 0) {
      listEl.replaceChildren(
        h('li', { class: 'empty' }, h('p', {}, 'No jobs yet.'), h('p', { class: 'small' }, 'Start a new job, or restore from a backup.')),
      );
      return;
    }
    const docs = await Promise.all(list.map((j) => store.get(j.id).catch(() => null)));
    allDocs = docs.filter((d): d is JobDoc => !!d);
    paintBackup();
    const today = [
      ...groupParts(loadRunning()).today.map((part) => ({ part, from: 'Running list', to: href({ name: 'parts' }) })),
      ...list.flatMap((j, i) => groupParts(docs[i]?.parts ?? []).today.map((part) => ({ part, from: j.name || 'Untitled job', to: href({ name: 'parts', jobId: j.id }) }))),
    ];
    const t = todayCard(today);
    if (t) todaySlot.replaceChildren(t);
    else todaySlot.replaceChildren();
    const docOf = new Map(list.map((j, i) => [j.id, docs[i] ?? null]));
    const latest = list[0]?.id;
    listEl.replaceChildren(
      ...homeEntries(list).map((e) =>
        e.kind === 'job'
          ? jobRow(e.job, docOf.get(e.job.id) ?? null, e.job.id === latest)
          : h(
              'li',
              { class: 'proj-block' },
              h(
                'div',
                { class: 'proj-head' },
                h('span', { class: 'proj-text' }, h('span', { class: 'proj-tag' }, 'Project'), h('b', {}, e.project.name), h('span', { class: 'meta' }, [e.client, e.address !== e.project.name ? e.address : '', `${e.jobs.length} job${e.jobs.length === 1 ? '' : 's'}`].filter(Boolean).join(' · '))),
                menuButton(`More for ${e.project.name}`, [
                  { label: 'New job in this project', run: () => openNewJob({ project: e.project }) },
                  { label: 'Rename project', run: () => openRenameProject(e.project, () => void refresh()) },
                ]),
              ),
              h('ul', { class: 'job-list' }, ...e.jobs.map((j) => jobRow(j, docOf.get(j.id) ?? null, j.id === latest))),
            ),
      ),
    );
  }

  const todaySlot = h('div');
  // Back up (owner, Dec 13): a reminder above the jobs when the last backup is over a week old.
  let allDocs: JobDoc[] = [];
  const backupSlot = h('div');
  const backupNote = h('p', { class: 'small muted', style: 'margin:10px 0 0' });
  const backUp = () => backUpNow(allDocs, paintBackup);
  function paintBackup() {
    backupNote.textContent = `${backupLine()}. Jobs are saved only on this phone and work with no signal. A backup is one file with every job, your settings and the running list: save it to Files or iCloud Drive.`;
    backupSlot.replaceChildren(
      backupDue(allDocs.length, lastBackup())
        ? h(
            'section',
            { class: 'card backup-due' },
            h('h2', {}, 'Back up your jobs'),
            h('p', {}, `${backupLine()}. Jobs live only on this phone: deleting the app's icon deletes them.`),
            h('button', { class: 'btn primary', type: 'button', onclick: backUp }, 'Back up now'),
          )
        : '',
    );
  }
  main.append(
    h('button', { class: 'btn primary block', type: 'button', onclick: newJob, style: 'margin-bottom:14px' }, icon(ICONS.plus), 'New job'),
    todaySlot,
    backupSlot,
    runningCard(),
    h('h2', { class: 'home-h' }, 'Jobs'),
    listEl,
    h(
      'div',
      { class: 'row wrap', style: 'margin-top:24px; gap:8px' },
      h('button', { class: 'btn', type: 'button', onclick: backUp }, 'Back up all jobs'),
      h('button', { class: 'btn', type: 'button', onclick: () => void restoreFromFile(() => void refresh()) }, 'Restore from a file'),
    ),
    backupNote,
  );

  main.append(h('p', { class: 'small muted', 'data-build': '' }, `Version: ${buildLabel()}`));
  root.replaceChildren(topbar('Home', { isHome: true }), main);
  await refresh();
}

