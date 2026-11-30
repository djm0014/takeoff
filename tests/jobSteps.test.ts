import { describe, expect, it } from 'vitest';
import { createJob, type Item } from '../src/data/model';
import { newPlanItem } from '../src/plan/items';
import { defaultPoints } from '../src/plan/points';
import { ensureRoom, makeRectangle, roomWalls } from '../src/plan/room';
import { jobSteps, nextStep } from '../src/screens/jobSteps';

describe('Job Planning Progress', () => {
  it('lists the steps in job order and continues to the first one not done', () => {
    const doc = createJob({ name: 'Steps' });
    const steps = jobSteps(doc);
    expect(steps.map((s) => s.title)).toEqual(['Survey', 'Existing Conditions', 'Demo', 'Design', 'Tile Layout and Planning', 'Vanity Wall Layout', 'Takeoff', 'Drawings']);
    expect(nextStep(steps)?.key).toBe('survey');
  });

  it('marks Existing Conditions, Demo and Design done as the job moves along', () => {
    const doc = createJob({ name: 'Steps' });
    const room = ensureRoom(doc);
    makeRectangle(doc, room.id, 60, 96);
    const w = roomWalls(doc, room.id);
    const toilet = newPlanItem('toilet', w[1]!.id, 'existing');
    doc.items.push(toilet);
    expect(jobSteps(doc).find((s) => s.key === 'existing')!.done).toBe(false); // no plumbing points yet
    doc.items.push(...defaultPoints(doc, toilet, 'existing'));
    expect(jobSteps(doc).find((s) => s.key === 'existing')!.done).toBe(true);
    toilet.status = 'remove';
    const s = jobSteps(doc);
    expect(s.find((x) => x.key === 'demo')).toMatchObject({ done: true, status: '1 out' });
    const nt: Item = { ...structuredClone(toilet), id: 'nt', status: 'new' };
    doc.items.push(nt);
    expect(jobSteps(doc).find((x) => x.key === 'design')!.done).toBe(true);
    expect(jobSteps(doc).find((x) => x.key === 'existing')!.link).toBe(`#/job/${doc.job.id}/plan/existing`);
  });
});
