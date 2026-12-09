import { describe, expect, it } from 'vitest';
import { createJob } from '../src/data/model';
import { newPlanItem } from '../src/plan/items';
import { newPoint } from '../src/plan/points';
import { mepGroups, sizeOf, tally, thingRows, wallLength, wallRows } from '../src/plan/readout';
import { addPartition, ensureRoom, makeRectangle, roomWalls } from '../src/plan/room';

function job() {
  const doc = createJob({ name: 't' });
  const r = ensureRoom(doc);
  makeRectangle(doc, r.id, 132, 60);
  const [w1, w2, w3] = roomWalls(doc, r.id);
  return { doc, r, w1: w1!, w2: w2!, w3: w3! };
}

describe('floor plan readout (owner, Dec 9)', () => {
  it('walls: number, what is on it, points, length; a partition end left out', () => {
    const { doc, r, w1, w3 } = job();
    const t = newPlanItem('toilet', w3.id, 'existing');
    doc.items.push(t, newPoint('outlet', w3.id, 'existing', 10, 42), newPoint('outlet', w3.id, 'existing', 40, 42), newPoint('switch', w3.id, 'existing', 50, 48));
    addPartition(doc, w1.id, 57, 36);
    const rows = wallRows(doc, r.id, 'existing');
    expect(rows).toHaveLength(7);
    const toilet = rows.find((x) => x.title === 'Toilet')!;
    expect(toilet.sub).toBe('2 outlets, switch');
    expect(toilet.end).toBe(`11' 0"`);
    expect(rows.find((x) => x.tag === '2')!.title).toBe('Wall 2');
  });

  it('sizes are written one way', () => {
    const { w1 } = job();
    expect(sizeOf(newPlanItem('tub', w1.id, 'existing'))).toBe('60″ × 30″');
    expect(sizeOf(newPlanItem('door', w1.id, 'existing'))).toBe('30″');
    expect(sizeOf(newPlanItem('toilet', w1.id, 'existing'))).toBe('12″ RI');
  });

  it('in the room: a tub wall to wall, in order; design hides what comes out', () => {
    const { doc, r, w2 } = job();
    const tub = newPlanItem('tub', w2.id, 'existing');
    tub.width = 60;
    const old = newPlanItem('vanity', w2.id, 'remove');
    doc.items.push(old, tub);
    expect(thingRows(doc, r.id, 'existing').map((x) => x.title)).toEqual(['Tub', 'Vanity']);
    expect(thingRows(doc, r.id, 'existing')[0]!.sub).toBe('Wall 2 · wall to wall · drain left');
    expect(thingRows(doc, r.id, 'design').map((x) => x.title)).toEqual(['Tub']);
  });

  it('MEP: grouped by trade with where each one is', () => {
    const { doc, r, w3 } = job();
    doc.items.push(newPoint('valve', w3.id, 'existing', 30, 48), newPoint('outlet', w3.id, 'existing', 10, 42));
    const g = mepGroups(doc, r.id, 'existing');
    expect(g.map((x) => x.title)).toEqual(['Electrical', 'Plumbing']);
    expect(g[1]!.rows[0]!.sub).toBe('Wall 3 · 30″ from the left · 48″ AFF');
  });

  it('plain words', () => {
    expect(tally(['Light box', 'Light box', 'Switch', 'Switch', 'Sink hot supply', 'Sink hot supply'])).toBe('2 light boxes, 2 switches, 2 sink hot supplies');
    expect(wallLength(14)).toBe('14″');
  });
});
