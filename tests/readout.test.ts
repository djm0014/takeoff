import { describe, expect, it } from 'vitest';
import { createJob } from '../src/data/model';
import { newPlanItem } from '../src/plan/items';
import { newPoint } from '../src/plan/points';
import { mepGroups, sizeOf, tally, thingRows, wallLength, wallRows } from '../src/plan/readout';
import { addVanity, freshVanityWall, keepVanityOutlet, readVanity, vanityOutletPoint, writeVanity } from '../src/vanity/bind';
import { setDetail, setDetailed } from '../src/plan/pointDetail';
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
    const toilet = rows.find((x) => x.title === 'Toilet wall')!;
    expect(toilet.sub).toBe('Toilet · 2 outlets, switch');
    expect(toilet.end).toBe(`11' 0"`);
    expect(rows.find((x) => x.tag === '2')!.title).toBe('Partition');
    expect(rows.filter((x) => x.title === 'Partition')).toHaveLength(2);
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

  it('a new vanity wall starts with the mirror and lights only (owner, Dec 13)', () => {
    const { doc, w1 } = job();
    addVanity(doc, w1);
    const D = readVanity(doc, w1.id);
    expect([D.mir, D.lt, D.rec, D.cab, D.bid, D.wo]).toEqual(['mirror', 'bar', 'none', 'none', 'none', 'none']);
  });
  it('a vanity placed where the old one came out starts its setup over (owner, Dec 13)', () => {
    const { doc, w1 } = job();
    const old = addVanity(doc, w1);
    writeVanity(doc, w1.id, { ...readVanity(doc, w1.id), qdone: '1', rec: 'R', mir: 'rec' });
    old.status = 'remove';
    const it = newPlanItem('vanity', w1.id, 'new');
    doc.items.push(it);
    freshVanityWall(doc, w1, it);
    const D = readVanity(doc, w1.id);
    expect([D.qdone, D.mir, D.rec]).toEqual(['', 'mirror', 'none']);
  });
  it('MEP: the vanity outlet is just an outlet, "by the vanity" only to find it (owner, Dec 9, Dec 11)', () => {
    const { doc, r, w1 } = job();
    addVanity(doc, w1);
    // A new vanity starts without its outlet (owner, Dec 13): pick it.
    writeVanity(doc, w1.id, { ...readVanity(doc, w1.id), rec: 'R' });
    const row = () => mepGroups(doc, r.id, 'design')[0]!.rows.find((x) => x.open === `vanity:${w1.id}`)!;
    expect(row().title).toBe('Outlet (new)');
    expect(row().sub).toMatch(/^Wall 1 · by the vanity · /);
    expect(mepGroups(doc, r.id, 'existing')).toEqual([]);
    const D = readVanity(doc, w1.id);
    const pt = vanityOutletPoint(D, w1.id)!;
    setDetailed(pt, true);
    setDetail(pt, 'gangs', '2');
    setDetail(pt, 'type', 'gfci');
    keepVanityOutlet(D, pt);
    writeVanity(doc, w1.id, D);
    expect(row().title).toBe('2-gang GFCI outlet (new)');
    expect(wallRows(doc, r.id, 'design')[0]!.sub).toBe('Vanity · Outlet');
    writeVanity(doc, w1.id, { ...readVanity(doc, w1.id), rec: 'none' });
    expect(mepGroups(doc, r.id, 'design')).toEqual([]);
  });

  it('MEP: the bidet and wall outlets are outlets too, each with its own details (owner, Dec 11)', () => {
    const { doc, r, w1 } = job();
    // The bidet outlet goes with a toilet on the wall (owner, Dec 13).
    const t = newPlanItem('toilet', w1.id, 'existing');
    t.position = 90;
    doc.items.push(t);
    addVanity(doc, w1);
    writeVanity(doc, w1.id, { ...readVanity(doc, w1.id), rec: 'R', bid: 'yes', bidx: '20', bidh: '14', wo: 'yes', wox: '50', woh: '16' });
    const rows = mepGroups(doc, r.id, 'design')[0]!.rows;
    expect(rows.map((x) => x.title)).toEqual(['Outlet (new)', 'Outlet (new)', 'Outlet (new)']);
    expect(rows.map((x) => x.sub.split(' · ')[1])).toEqual(expect.arrayContaining(['by the toilet (bidet)', 'by the vanity', '50″ from the left']));
    expect(wallRows(doc, r.id, 'design')[0]!.sub).toBe('Vanity, toilet · 3 outlets');
    const D = readVanity(doc, w1.id);
    const pt = vanityOutletPoint(D, w1.id, 'bid')!;
    setDetailed(pt, true);
    setDetail(pt, 'type', 'gfci');
    keepVanityOutlet(D, pt, 'bid');
    writeVanity(doc, w1.id, D);
    expect(mepGroups(doc, r.id, 'design')[0]!.rows.map((x) => x.title)).toContain('GFCI outlet (new)');
    expect(vanityOutletPoint(readVanity(doc, w1.id), w1.id, 'rec')!.props.detailed).toBeFalsy();
  });

  it('no bidet outlet without a toilet on the wall (owner, Dec 13)', () => {
    const { doc, w1 } = job();
    addVanity(doc, w1);
    writeVanity(doc, w1.id, { ...readVanity(doc, w1.id), bid: 'yes' });
    expect(vanityOutletPoint(readVanity(doc, w1.id), w1.id, 'bid')).toBeNull();
  });

  it('plain words', () => {
    expect(tally(['Light box', 'Light box', 'Switch', 'Switch', 'Sink hot supply', 'Sink hot supply'])).toBe('2 light boxes, 2 switches, 2 sink hot supplies');
    expect(wallLength(14)).toBe('14″');
  });
});
