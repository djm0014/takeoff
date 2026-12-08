import { describe, expect, it } from 'vitest';
import { createJob } from '../src/data/model';
import { inSet, jobSheets, setInSet } from '../src/drawings/sheets';
import { newPoint } from '../src/plan/points';
import { ensureRoom, makeRectangle, roomWalls } from '../src/plan/room';

const job = () => {
  const doc = createJob({ name: 't' });
  const room = ensureRoom(doc);
  makeRectangle(doc, room.id, 96, 60);
  return doc;
};
const kinds = (doc: ReturnType<typeof job>) => jobSheets(doc).filter((s) => inSet(doc, s)).map((s) => s.kind);

describe('the printed set', () => {
  it('leaves the plumbing and electrical plans out while they have nothing on them', () => {
    const doc = job();
    expect(kinds(doc)).not.toContain('plumbing');
    expect(kinds(doc)).not.toContain('electrical');
    expect(kinds(doc)).toContain('plan');
  });
  it('puts a plan in once its trade has a point', () => {
    const doc = job();
    doc.items.push(newPoint('outlet', roomWalls(doc, doc.rooms[0]!.id)[0]!.id, 'existing', 20, 18));
    expect(kinds(doc)).toContain('electrical');
    expect(kinds(doc)).not.toContain('plumbing');
  });
  it('an empty sheet can be put back in by hand, and taken out again', () => {
    const doc = job();
    const p3 = jobSheets(doc).find((s) => s.kind === 'plumbing')!;
    setInSet(doc, p3, true);
    expect(kinds(doc)).toContain('plumbing');
    setInSet(doc, p3, false);
    expect(kinds(doc)).not.toContain('plumbing');
    expect(doc.sheetsOn).toBeUndefined();
  });
  it('a sheet left out by hand stays out', () => {
    const doc = job();
    const p1 = jobSheets(doc).find((s) => s.kind === 'plan')!;
    setInSet(doc, p1, false);
    expect(kinds(doc)).not.toContain('plan');
    setInSet(doc, p1, true);
    expect(kinds(doc)).toContain('plan');
  });
});
