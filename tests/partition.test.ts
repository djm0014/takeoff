import { describe, expect, it } from 'vitest';
import { createJob, type JobDoc } from '../src/data/model';
import { newPlanItem } from '../src/plan/items';
import { fitsWallToWall, placeAt } from '../src/plan/place';
import { jobSheets } from '../src/drawings/sheets';
import { addPartition, ensureRoom, geometry, makeRectangle, minorWall, roomWalls } from '../src/plan/room';

function room(ccw = false) {
  const doc: JobDoc = createJob({ name: 't' });
  const r = ensureRoom(doc);
  makeRectangle(doc, r.id, 132, 60);
  if (ccw) for (const w of roomWalls(doc, r.id)) w.turn = -90;
  const back = roomWalls(doc, r.id)[0]!; // 132″
  return { doc, r, back };
}

describe('add a partition (owner, Dec 9)', () => {
  for (const ccw of [false, true]) {
    it(`splits the wall into five real walls, room still closed (${ccw ? 'walked left' : 'walked right'})`, () => {
      const { doc, r, back } = room(ccw);
      const res = addPartition(doc, back.id, 57, 36, 4.5);
      if ('error' in res) throw new Error(res.error);
      const g = geometry(doc, r.id);
      expect(g.closed).toBe(true);
      expect(g.problems).toEqual([]);
      expect(roomWalls(doc, r.id)).toHaveLength(8);
      const [lb, sl, end, sr, rb] = res.walls;
      expect([lb!.length, sl!.length, end!.length, sr!.length, rb!.length]).toEqual([57, 36, 4.5, 36, 70.5]);
      expect(lb!.id).toBe(back.id);
      // Both back walls have inside corners at both ends.
      for (const w of [lb!, rb!]) {
        const wg = g.walls[w.number - 1]!;
        expect([wg.leftCorner, wg.rightCorner]).toEqual(['inside', 'inside']);
      }
      const eg = g.walls[end!.number - 1]!;
      expect([eg.leftCorner, eg.rightCorner]).toEqual(['outside', 'outside']);
      // Area: 132×60 less the partition's footprint.
      expect(g.area).toBeCloseTo(132 * 60 - 36 * 4.5, 6);
    });
  }

  it('things on the wall stay put, on the back wall they sit on', () => {
    const { doc, r, back } = room();
    const shower = newPlanItem('shower', back.id, 'existing');
    shower.position = 2;
    shower.width = 50;
    const tub = newPlanItem('tub', back.id, 'existing');
    tub.position = 64;
    tub.width = 60;
    doc.items.push(shower, tub);
    const res = addPartition(doc, back.id, 57, 36);
    if ('error' in res) throw new Error(res.error);
    const [lb, , , , rb] = res.walls;
    expect([shower.wallId, shower.position]).toEqual([lb!.id, 2]);
    expect([tub.wallId, tub.position]).toEqual([rb!.id, 64 - 61.5]);
    // Auto fit works on both back walls now.
    placeAt(doc, r.id, shower, lb!.id, 20);
    placeAt(doc, r.id, tub, rb!.id, 20);
    expect([shower.position, shower.width]).toEqual([0, 57]);
    expect([tub.position, tub.width]).toEqual([0, 70.5]);
    expect(fitsWallToWall(doc, r.id, tub, rb!.id)).toBe(true);
  });

  it('the 4 1/2″ end has no elevation unless something is on it', () => {
    const { doc, back } = room();
    const res = addPartition(doc, back.id, 57, 36);
    if ('error' in res) throw new Error(res.error);
    const end = res.walls[2]!;
    expect(minorWall(doc, end)).toBe(true);
    expect(minorWall(doc, res.walls[1]!)).toBe(false);
    expect(jobSheets(doc).some((s) => s.wallId === end.id)).toBe(false);
  });

  it("won't go past the wall's ends", () => {
    const { doc, back } = room();
    expect('error' in addPartition(doc, back.id, 130, 36)).toBe(true);
    expect('error' in addPartition(doc, back.id, 0, 36)).toBe(true);
    expect('error' in addPartition(doc, back.id, 57, 0)).toBe(true);
  });
});
