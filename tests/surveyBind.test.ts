import { describe, expect, it } from 'vitest';
import { createJob } from '../src/data/model';
import { newPlanItem } from '../src/plan/items';
import { ensureRoom, makeRectangle, roomWalls } from '../src/plan/room';
import { forCalc, fromPlan, readSurvey, startPlan, writeSurvey } from '../src/survey/bind';
import { calc } from '../src/survey/survey';

describe('survey on the job record', () => {
  it('keeps answers and writes shared ones where they live', () => {
    const doc = createJob({ name: 'T' });
    const { D, src } = readSurvey(doc);
    Object.assign(D, { homeowner: 'Smith', year: '1962', len: '96', wid: '60', mTub: '22', suspect: ['vinyl'], bath: 'tub', photos: ['walls'] });
    writeSurvey(doc, D, src);
    expect(doc.job.client).toBe('Smith');
    expect(doc.survey!.yearBuilt).toBe(1962);
    expect(doc.survey!.moisture).toEqual({ tub: 22 });
    expect(doc.survey!.hazards).toEqual(['Old vinyl floor']);
    expect(doc.survey!.photos).toEqual({ 'Each wall': true });
    expect(doc.survey!.answers.homeowner).toBeUndefined();
    const back = readSurvey(doc).D;
    expect(back).toMatchObject({ homeowner: 'Smith', year: '1962', len: '96', wid: '60', bath: 'tub' });
  });

  it('ceiling height is the room’s', () => {
    const doc = createJob({ name: 'T' });
    ensureRoom(doc);
    const { D, src } = readSurvey(doc);
    expect(D.ceil).toBe('96');
    D.ceil = "8' 6";
    writeSurvey(doc, D, src);
    expect(doc.rooms[0]!.ceilingHeight).toBe(102);
  });

  it('room size and existing fixtures come from the floor plan', () => {
    const doc = createJob({ name: 'T' });
    const room = ensureRoom(doc);
    makeRectangle(doc, room.id, 60, 96);
    const walls = roomWalls(doc, room.id);
    const tub = newPlanItem('tub', walls[0]!.id, 'existing');
    doc.items.push(tub);
    tub.props.drain = 'right';
    const { D, src } = readSurvey(doc);
    expect(src.plan).toBe(true);
    expect(D.len).toBe('96');
    expect(D.wid).toBe('60');
    expect(D.tubLen).toBe('60');
    expect(D.drain).toBe('right');
    expect(fromPlan(src, 'len')).toBe(true);
    expect(fromPlan(src, 'vanity')).toBe(false);
    writeSurvey(doc, D, src);
    expect(doc.survey!.answers.len).toBeUndefined();
    expect(doc.survey!.answers.drain).toBeUndefined();
  });

  it('starts the floor plan from the survey size', () => {
    const doc = createJob({ name: 'T' });
    expect(startPlan(doc, { len: '96', wid: '60' })).toBe(true);
    expect(readSurvey(doc).src.plan).toBe(true);
    expect(startPlan(doc, { len: '90', wid: '60' })).toBe(false);
  });

  it('reads feet and inches for the old math', () => {
    const r = calc(forCalc({ len: "8'", wid: "5' 0" }));
    expect(r.area).toBeCloseTo(40);
  });
});
