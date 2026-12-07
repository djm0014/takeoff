import { describe, expect, it } from 'vitest';
import { createJob } from '../src/data/model';
import { ensureRoom, geometry, makeRectangle, roomWalls, rotateRoom } from '../src/plan/room';

describe('rotate the plan 90°', () => {
  it('turns the room clockwise, walls and lengths unchanged; four turns come back', () => {
    const doc = createJob({ name: 't' });
    const room = ensureRoom(doc);
    makeRectangle(doc, room.id, 100, 60);
    const before = geometry(doc, room.id);
    const lengths = roomWalls(doc, room.id).map((w) => [w.number, w.length]);
    rotateRoom(doc, room.id);
    expect(room.startHeading).toBe(90);
    const after = geometry(doc, room.id);
    expect(after.closed).toBe(true);
    // each corner turned a quarter clockwise about the starting corner: (x, y) → (−y, x)
    before.inner.forEach((p, i) => {
      expect(after.inner[i]!.x).toBeCloseTo(-p.y);
      expect(after.inner[i]!.y).toBeCloseTo(p.x);
    });
    expect(roomWalls(doc, room.id).map((w) => [w.number, w.length])).toEqual(lengths);
    rotateRoom(doc, room.id);
    rotateRoom(doc, room.id);
    rotateRoom(doc, room.id);
    expect(room.startHeading).toBeUndefined();
  });

  it('notes pinned to the plan turn with it; wall notes stay', () => {
    const doc = createJob({ name: 't' });
    const room = ensureRoom(doc);
    makeRectangle(doc, room.id, 100, 60);
    const wallId = roomWalls(doc, room.id)[0]!.id;
    doc.drawNotes = [
      { anchor: { on: 'plan', x: 30, y: 20 } },
      { anchor: { on: 'wall', wallId, x: 12, aff: 48 } },
    ] as unknown as NonNullable<typeof doc.drawNotes>;
    rotateRoom(doc, room.id);
    expect(doc.drawNotes![0]!.anchor).toEqual({ on: 'plan', x: -20, y: 30 });
    expect(doc.drawNotes![1]!.anchor).toEqual({ on: 'wall', wallId, x: 12, aff: 48 });
  });
});
