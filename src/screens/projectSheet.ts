/**
 * Put a job in a project, move it, or take it out (owner, Dec 12: "link jobs in the same house to
 * each other"). Pick a project already on the phone, or name a new one (the house: blank uses the
 * job's address). Also renames a project on every one of its jobs.
 */
import type { Project } from '../data/model';
import { allProjects, newProject } from '../data/projects';
import { jobs, type JobSummary } from '../data/storage';
import { h, toast } from '../lib/dom';

/** Save a job's project (null: on its own). */
export async function setJobProject(jobId: string, project: Project | null): Promise<void> {
  const doc = await jobs().get(jobId);
  if (!doc) return;
  if (project) doc.job.project = { id: project.id, name: project.name };
  else delete doc.job.project;
  await jobs().save(doc);
}

/** Rename a project on each of its jobs. */
export async function renameProject(project: Project, name: string): Promise<void> {
  const list = await jobs().list();
  for (const j of list.filter((x) => x.project?.id === project.id)) {
    const doc = await jobs().get(j.id);
    if (!doc?.job.project) continue;
    doc.job.project.name = name;
    await jobs().save(doc);
  }
}

/** A small sheet from the bottom, the New job sheet's look. */
function sheet(title: string, ...body: (HTMLElement | null)[]): { close: () => void } {
  const panel = h(
    'div',
    { class: 'nj-sheet', role: 'dialog', 'aria-label': title },
    h('div', { class: 'nj-grab', 'aria-hidden': 'true' }),
    h('div', { class: 'row' }, h('h2', { style: 'margin:0' }, title), h('span', { class: 'spacer' }), h('button', { class: 'btn small-btn', type: 'button', onclick: () => close() }, 'Cancel')),
    ...body,
  );
  const layer = h('div', { class: 'nj-layer' }, panel);
  layer.addEventListener('click', (e) => e.target === layer && close());
  const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
  document.addEventListener('keydown', onKey);
  window.addEventListener('hashchange', close);
  function close() {
    layer.remove();
    document.removeEventListener('keydown', onKey);
    window.removeEventListener('hashchange', close);
  }
  document.body.append(layer);
  return { close };
}

/** `apply`: a screen holding the job open (the job home) sets it on its own copy and saves; else it's saved here. */
export async function openProjectSheet(job: JobSummary, onDone: () => void, apply?: (p: Project | null) => void): Promise<void> {
  const list = await jobs().list();
  const mine = list.find((j) => j.id === job.id) ?? job;
  const others = allProjects(list).filter((p) => p.id !== mine.project?.id);
  const name = h('input', { type: 'text', autocomplete: 'off', autocapitalize: 'words', placeholder: mine.address || 'Smith house', 'aria-label': 'New project name' });
  const done = async (p: Project | null, msg: string) => {
    s.close();
    try {
      if (apply) apply(p);
      else await setJobProject(job.id, p);
      toast(msg);
    } catch {
      toast('Could not save that.', 'error');
    }
    onDone();
  };
  const s = sheet(
    mine.project ? 'Project' : 'Add to a project',
    mine.project ? h('p', { class: 'muted', style: 'margin:0' }, `${mine.name} is in ${mine.project.name}.`) : h('p', { class: 'muted', style: 'margin:0' }, 'Jobs in the same house, like a kitchen and a bath.'),
    others.length ? h('div', { class: 'proj-pick' }, h('span', { class: 'small muted' }, mine.project ? 'Move it to' : 'Add it to'), ...others.map((p) => h('button', { class: 'btn', type: 'button', onclick: () => void done(p, `${mine.name} is in ${p.name}.`) }, p.name))) : null,
    h('label', { class: 'field' }, h('span', {}, 'New project (the house)'), name),
    h('button', { class: 'btn primary', type: 'button', onclick: () => { const p = newProject(name.value, mine); void done(p, `Made ${p.name}.`); } }, 'Make a new project'),
    mine.project ? h('button', { class: 'btn small-btn danger', type: 'button', onclick: () => void done(null, `${mine.name} is on its own.`) }, 'Take it out of the project') : null,
  );
}

export function openRenameProject(project: Project, onDone: () => void): void {
  const name = h('input', { type: 'text', autocomplete: 'off', autocapitalize: 'words', value: project.name, 'aria-label': 'Project name' });
  const save = async () => {
    const v = name.value.trim();
    if (!v) return name.focus();
    s.close();
    await renameProject(project, v).catch(() => toast('Could not save that.', 'error'));
    onDone();
  };
  name.addEventListener('keydown', (e) => e.key === 'Enter' && void save());
  const s = sheet('Rename project', h('label', { class: 'field' }, h('span', {}, 'Project name'), name), h('button', { class: 'btn primary', type: 'button', onclick: () => void save() }, 'Save'));
}
