import { describe, expect, it } from 'vitest';
import { createJob } from '../src/data/model';
import { newPlanItem } from '../src/plan/items';
import { ensureRoom, makeRectangle, roomWalls } from '../src/plan/room';
import { readVanity } from '../src/vanity/bind';
import { checks, solve } from '../src/vanity/solve';

/** 10′ × 8′ bath; a 30″ vanity on wall 1 at `at`. */
function bath(at: number) {
  const doc = createJob();
  const room = ensureRoom(doc);
  room.ceilingHeight = 96;
  makeRectangle(doc, room.id, 120, 96);
  const w = roomWalls(doc, room.id)[0]!;
  const v = newPlanItem('vanity', w.id, 'new');
  v.position = at;
  v.width = 30;
  doc.items.push(v);
  return { doc, w };
}
const sinkLine = (doc: ReturnType<typeof bath>['doc'], wallId: string) => {
  const D = readVanity(doc, wallId);
  return checks(D, solve(D)).find((c) => c[1].startsWith('Sink centerline'))!;
};

describe('the sink centerline measures to the nearest thing (details-plan step 4)', () => {
  it('nothing beside it: to the corner, as before', () => {
    const { doc, w } = bath(2);
    expect(sinkLine(doc, w.id)[1]).toContain('17″ from the side wall');
  });

  it('a tub beside it on the same wall: to the tub', () => {
    const { doc, w } = bath(62);
    const t = newPlanItem('tub', w.id, 'new');
    t.position = 0;
    t.width = 60;
    doc.items.push(t);
    // The sink is 77″ from the corner but 17″ from the tub.
    const c = sinkLine(doc, w.id);
    expect(c[0]).toBe('warn');
    expect(c[1]).toContain('17″ from the tub');
    expect(c[2]?.[0]?.[0]).toContain('away from the tub');
  });

  it('a door beside it does not count', () => {
    const { doc, w } = bath(62);
    const d = newPlanItem('door', w.id, 'existing');
    d.position = 20;
    doc.items.push(d);
    expect(sinkLine(doc, w.id)[1]).not.toContain('door');
  });
});
