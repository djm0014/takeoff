/**
 * Projects (owner, Dec 12): jobs in the same house linked together, "like a larger remodel that
 * has a kitchen and a bath". A project is just an id and a name kept on each of its jobs
 * (`Job.project`), so a job file carries it and nothing else needs saving.
 */
import { newId, type Project } from './model';
import type { JobSummary } from './storage';

export type HomeEntry =
  | { kind: 'job'; job: JobSummary }
  | { kind: 'project'; project: Project; address: string; client: string; jobs: JobSummary[] };

/**
 * Home's order: jobs on their own and projects, each placed by its most recently changed job.
 * A project's jobs are newest first inside it. `list` comes newest first (the store sorts it).
 */
export function homeEntries(list: JobSummary[]): HomeEntry[] {
  const out: HomeEntry[] = [];
  const byProject = new Map<string, Extract<HomeEntry, { kind: 'project' }>>();
  for (const job of list) {
    const p = job.project;
    if (!p) {
      out.push({ kind: 'job', job });
      continue;
    }
    let e = byProject.get(p.id);
    if (!e) {
      e = { kind: 'project', project: { ...p }, address: '', client: '', jobs: [] };
      byProject.set(p.id, e);
      out.push(e);
    }
    e.jobs.push(job);
    e.address ||= job.address;
    e.client ||= job.client;
  }
  return out;
}

/** Every project on the phone, most recently worked on first. */
export function allProjects(list: JobSummary[]): Project[] {
  return homeEntries(list).flatMap((e) => (e.kind === 'project' ? [e.project] : []));
}

/** The other jobs in this job's project, newest first. */
export function sameProject(list: JobSummary[], jobId: string): JobSummary[] {
  const me = list.find((j) => j.id === jobId);
  if (!me?.project) return [];
  return list.filter((j) => j.id !== jobId && j.project?.id === me.project!.id);
}

/** A new project, named for the house: what was typed, else the job's address or client. */
export function newProject(name: string, from?: Pick<JobSummary, 'address' | 'client'>): Project {
  return { id: newId(), name: name.trim() || from?.address?.trim() || from?.client?.trim() || 'New project' };
}
