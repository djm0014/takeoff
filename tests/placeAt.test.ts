import { describe, expect, it } from 'vitest';
import { createJob } from '../src/data/model';
import { newPlanItem } from '../src/plan/items';
import { fitsWallToWall, nearestWall, placeAt } from '../src/plan/place';
import { toLocal } from '../src/plan/geometry';
import { ensureRoom, geometry, makeRectangle, roomWalls } from '../src/plan/room';

const room96x60 = () => {
  const doc = createJob();
  const room = ensureRoom(doc);
  makeRectangle(doc, room.id, 96, 60);
  return { doc, room, walls: roomWalls(doc, room.id) };
};

describe('pick the thing, then tap the wall (owner, Dec 7)', () => {
  it('finds the wall nearest a tap', () => {
    const { doc, room } = room96x60();
    const g = geometry(doc, room.id);
    for (const w of g.walls) {
      // A point a little into the room from the middle of each wall.
      const mid = { x: (w.start.x + w.end.x) / 2 + w.dirV.x * 6, y: (w.start.y + w.end.y) / 2 + w.dirV.y * 6 };
      expect(nearestWall(g, mid)).toBe(w.index);
    }
  });

  it('goes where the wall was tapped, tight to a corner when close to one', () => {
    const { doc, room, walls } = room96x60();
    const w = walls[0]!; // 96″
    const v = newPlanItem('vanity', w.id, 'new'); // 30″ wide
    doc.items.push(v);
    placeAt(doc, room.id, v, w.id, 48);
    expect(v.position).toBe(33);
    placeAt(doc, room.id, v, w.id, 20); // left end at 5″: within 12″ of the corner
    expect(v.position).toBe(0);
    placeAt(doc, room.id, v, w.id, 90);
    expect(v.position).toBe(66);
  });

  it('keeps a toilet 15″ off the corner', () => {
    const { doc, room, walls } = room96x60();
    const t = newPlanItem('toilet', walls[0]!.id, 'new');
    doc.items.push(t);
    placeAt(doc, room.id, t, walls[0]!.id, 10);
    expect(t.position + t.width / 2).toBe(15);
  });

  it('moves along the same wall when the tapped spot is taken', () => {
    const { doc, room, walls } = room96x60();
    const w = walls[0]!;
    const tub = newPlanItem('tub', w.id, 'new');
    doc.items.push(tub);
    placeAt(doc, room.id, tub, w.id, 5);
    expect(tub.position).toBe(0);
    const v = newPlanItem('vanity', w.id, 'new');
    doc.items.push(v);
    placeAt(doc, room.id, v, w.id, 30);
    expect(v.wallId).toBe(w.id);
    expect(v.position).toBeGreaterThanOrEqual(60);
  });

  it('uses the wall frame the drawing uses (left corner as faced from inside)', () => {
    const { doc, room } = room96x60();
    const g = geometry(doc, room.id);
    const w = g.walls[0]!;
    expect(toLocal(w, w.left).x).toBeCloseTo(0);
  });
});

describe('tub and shower wall to wall (owner, Dec 8)', () => {
  const setup = () => {
    const doc = createJob({ name: 't' });
    const room = ensureRoom(doc);
    makeRectangle(doc, room.id, 96, 60);
    const ws = roomWalls(doc, room.id);
    const short = ws.find((w) => w.length === 60)!;
    const long = ws.find((w) => w.length === 96)!;
    return { doc, room, short, long };
  };
  it('a tub on a 60″ wall between two walls fills it', () => {
    const { doc, room, short } = setup();
    const it = newPlanItem('tub', short.id, 'existing');
    it.width = 54;
    doc.items.push(it);
    placeAt(doc, room.id, it, short.id, 40);
    expect([it.position, it.width]).toEqual([0, 60]);
  });
  it('a shower on a 96″ wall is too long a wall: placed as usual', () => {
    const { doc, room, long } = setup();
    const it = newPlanItem('shower', long.id, 'existing');
    doc.items.push(it);
    placeAt(doc, room.id, it, long.id, 10);
    expect([it.position, it.width]).toEqual([0, 36]);
  });
  it('not with a door on that wall', () => {
    const { doc, room, short } = setup();
    const d = newPlanItem('door', short.id, 'existing');
    doc.items.push(d);
    const it = newPlanItem('tub', short.id, 'existing');
    doc.items.push(it);
    placeAt(doc, room.id, it, short.id, 40);
    expect(it.width).toBe(60);
    expect(fitsWallToWall(doc, room.id, it, short.id)).toBe(false);
  });
});
