import { describe, expect, it } from 'vitest';
import { allProjects, homeEntries, newProject, sameProject } from '../src/data/projects';
import type { JobSummary } from '../src/data/storage';

const job = (id: string, updatedAt: string, project?: { id: string; name: string }, address = ''): JobSummary => ({ id, name: id, client: '', address, updatedAt, ...(project ? { project } : {}) });
const house = { id: 'p1', name: 'Henderson house' };

// Newest first, as the store gives them.
const list = [
  job('bath', '2026-12-12T10:00:00Z', house, '12 Oak St'),
  job('powder', '2026-12-11T10:00:00Z'),
  job('kitchen', '2026-12-10T10:00:00Z', house),
  job('lee', '2026-12-09T10:00:00Z', { id: 'p2', name: 'Lee house' }),
];

describe('projects on Home', () => {
  it('groups a house’s jobs, placed by its newest job', () => {
    const e = homeEntries(list);
    expect(e.map((x) => (x.kind === 'job' ? x.job.id : x.project.name))).toEqual(['Henderson house', 'powder', 'Lee house']);
    const h = e[0]!;
    expect(h.kind === 'project' && h.jobs.map((j) => j.id)).toEqual(['bath', 'kitchen']);
    expect(h.kind === 'project' && h.address).toBe('12 Oak St');
  });
  it('lists projects and the other jobs in one', () => {
    expect(allProjects(list).map((p) => p.id)).toEqual(['p1', 'p2']);
    expect(sameProject(list, 'kitchen').map((j) => j.id)).toEqual(['bath']);
    expect(sameProject(list, 'powder')).toEqual([]);
  });
  it('names a new project for the house when left blank', () => {
    expect(newProject('  ', { address: '12 Oak St', client: 'Henderson' }).name).toBe('12 Oak St');
    expect(newProject('', { address: '', client: 'Henderson' }).name).toBe('Henderson');
    expect(newProject('Gomez house').name).toBe('Gomez house');
  });
});
