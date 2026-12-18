import { describe, expect, it } from 'vitest';
import { createJob } from '../src/data/model';
import { ensureRoom, geometry, makeRectangle, roomWalls } from '../src/plan/room';
import { newPlanItem } from '../src/plan/items';
import { toPlan } from '../src/plan/geometry';
import { pick } from '../src/plan/pick';
import { fitBulkheads } from '../src/plan/bulkheads';

/** 5′ × 8′ bath: wall 1 is 60″. A vanity on wall 2 and a bulkhead along it, 24″ out. */
function bath() {
  const doc = createJob();
  const room = ensureRoom(doc);
  makeRectangle(doc, room.id, 60, 96);
  const w = roomWalls(doc, room.id);
  const v = newPlanItem('vanity', w[1]!.id, 'existing');
  v.position = 30;
  const b = newPlanItem('bulkhead', w[1]!.id, 'existing');
  doc.items.push(v, b);
  fitBulkheads(doc, room.id);
  const g = geometry(doc, room.id);
  const inp = { room: g, walls: w, items: doc.items, view: 'existing' as const, pointsOk: null, fs: 4 };
  return { doc, w, g, v, b, inp };
}

describe('what a tap meant (owner, Dec 18)', () => {
  it('inside the vanity is the vanity, even against its wall, with no question', () => {
    const { g, v, inp } = bath();
    const r = pick(inp, toPlan(g.walls[1]!, 45, 4), 3);
    expect(r.best?.kind === 'item' && r.best.id).toBe(v.id);
    expect(r.close).toEqual([]);
  });

  it('near a wall, with nothing there, is the wall', () => {
    const { g, inp } = bath();
    const r = pick(inp, toPlan(g.walls[3]!, 48, 1), 3);
    expect(r.best).toMatchObject({ kind: 'wall', index: 3 });
  });

  it('a bulkhead only by its outline; where it crosses the vanity, it asks', () => {
    const { g, b, v, inp } = bath();
    // In the middle of the room under the bulkhead, away from its outline: nothing.
    expect(pick(inp, toPlan(g.walls[1]!, 15, 12), 3).best).toBeNull();
    // On its outline, clear of the vanity: the bulkhead.
    const out = pick(inp, toPlan(g.walls[1]!, 10, 24), 3);
    expect(out.best?.kind === 'item' && out.best.id).toBe(b.id);
    // Where its outline runs past the vanity's front edge: which one?
    const both = pick(inp, toPlan(g.walls[1]!, 45, 22.5), 3);
    expect(both.close.map((c) => (c.kind === 'item' ? c.id : c.kind)).sort()).toEqual([b.id, v.id].sort());
  });

  it('with MEP on, only that trade’s points', async () => {
    const { newPoint } = await import('../src/plan/points');
    const { doc, g, w, inp } = bath();
    const out = newPoint('outlet', w[1]!.id, 'existing', 20, 42);
    doc.items.push(out);
    const r = pick({ ...inp, items: doc.items, pointsOk: () => true }, toPlan(g.walls[1]!, 20, 2.2), 3);
    expect(r.best?.kind === 'item' && r.best.id).toBe(out.id);
    expect(pick({ ...inp, items: doc.items, pointsOk: () => true }, toPlan(g.walls[1]!, 45, 4), 3).best).toBeNull();
  });
});
