import { describe, expect, it } from 'vitest';
import { createJob, type Item } from '../src/data/model';
import { newPlanItem } from '../src/plan/items';
import { defaultPoints } from '../src/plan/points';
import { ensureRoom, makeRectangle, roomWalls } from '../src/plan/room';
import { findStep, jobSteps, nextPart, nextStep } from '../src/screens/jobSteps';

describe('Job Planning Progress', () => {
  it('lists the steps in job order and continues to the first one not done', () => {
    const doc = createJob({ name: 'Steps' });
    const steps = jobSteps(doc);
    expect(steps.map((s) => s.title)).toEqual(['Survey', 'Floor plan', 'Elevations', 'Takeoff', 'Drawings']);
    expect(nextStep(steps)?.key).toBe('survey');
  });

  it('marks Existing Conditions, Demo and Design done as the job moves along', () => {
    const doc = createJob({ name: 'Steps' });
    const room = ensureRoom(doc);
    makeRectangle(doc, room.id, 60, 96);
    const w = roomWalls(doc, room.id);
    const toilet = newPlanItem('toilet', w[1]!.id, 'existing');
    doc.items.push(toilet);
    expect(findStep(jobSteps(doc), 'existing')!.done).toBe(false); // no plumbing points yet
    doc.items.push(...defaultPoints(doc, toilet, 'existing'));
    expect(findStep(jobSteps(doc), 'existing')!.done).toBe(true);
    toilet.status = 'remove';
    const s = jobSteps(doc);
    expect(findStep(s, 'demo')).toMatchObject({ done: true, status: '1 out' });
    const nt: Item = { ...structuredClone(toilet), id: 'nt', status: 'new' };
    doc.items.push(nt);
    expect(findStep(jobSteps(doc), 'design')!.done).toBe(true);
    expect(findStep(jobSteps(doc), 'existing')!.link).toBe(`#/job/${doc.job.id}/plan/existing`);
  });

  it('groups the floor plan and the elevations, and continues to the first part not done', () => {
    const doc = createJob({ name: 'Steps' });
    const steps = jobSteps(doc);
    const plan = steps.find((s) => s.key === 'plan')!;
    expect(plan.parts!.map((p) => p.title)).toEqual(['Existing Conditions', 'Demo', 'Design']);
    expect(plan).toMatchObject({ done: false, status: '0 of 3 parts done', link: `#/job/${doc.job.id}/plan/existing` });
    const el = steps.find((s) => s.key === 'elevations')!;
    expect(el.parts!.map((p) => p.title)).toEqual(['Vanity Wall Layout', 'Tile Layout and Planning']);
    expect(el).toMatchObject({ done: false, link: null, status: 'Add a vanity, tub or shower in Design' });
    expect(nextPart(plan)?.key).toBe('existing');
  });
});
