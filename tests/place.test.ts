import { describe, expect, it } from 'vitest';
import { createJob } from '../src/data/model';
import { runChecks } from '../src/plan/checks';
import { newPlanItem } from '../src/plan/items';
import { placeFree } from '../src/plan/place';
import { ensureRoom, geometry, makeRectangle, roomWalls } from '../src/plan/room';

describe('new items go in the first open spot (UX review, Dec 2)', () => {
  it('puts a tub, a toilet and a vanity where none of them overlap', () => {
    const doc = createJob();
    const room = ensureRoom(doc);
    makeRectangle(doc, room.id, 96, 60);
    const w1 = roomWalls(doc, room.id)[0]!;
    for (const t of ['tub', 'toilet', 'vanity'] as const) {
      const it = newPlanItem(t, w1.id, 'new');
      doc.items.push(it);
      expect(placeFree(doc, room.id, it, w1.id)).toBe(true);
    }
    const { checks } = runChecks({ room: geometry(doc, room.id), walls: roomWalls(doc, room.id), items: doc.items });
    expect(checks.filter((c) => /overlap|runs into|runs past/.test(c.text))).toEqual([]);
    // The tub goes tight to the corner; the toilet's centerline 15″ off a corner or after the tub.
    expect(doc.items[0]!.position).toBe(0);
  });

  it('leaves mirrors where they were put (they hang over things)', () => {
    const doc = createJob();
    const room = ensureRoom(doc);
    makeRectangle(doc, room.id, 96, 60);
    const w1 = roomWalls(doc, room.id)[0]!;
    const m = newPlanItem('mirror', w1.id, 'new');
    const at = m.position;
    expect(placeFree(doc, room.id, m)).toBe(false);
    expect(m.position).toBe(at);
  });
});
