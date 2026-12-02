import { describe, expect, it } from 'vitest';
import { createJob } from '../src/data/model';
import { ensureRoom, geometry, insertWall, roomWalls } from '../src/plan/room';
import { closing, walkPath, walkSvg } from '../src/plan/walk';

const walk = (steps: [number, number][]) => {
  const doc = createJob();
  const room = ensureRoom(doc);
  for (const [len, turn] of steps) {
    const w = insertWall(doc, room.id);
    w.length = len;
    w.turn = turn;
  }
  return { doc, room, walls: roomWalls(doc, room.id) };
};

describe('walking the room on the drawing (owner, Dec 2)', () => {
  it('goes up from the start, then the way each arrow turns', () => {
    const { walls } = walk([[96, 90], [60, 90], [96, 90]]);
    const { pts } = walkPath(walls);
    expect(pts.map((p) => p.map((v) => Math.round(v)))).toEqual([[0, 0], [0, -96], [60, -96], [60, 0]]);
  });

  it('offers to close the room when one wall gets back to the start, square into wall 1', () => {
    const { doc, room, walls } = walk([[96, 90], [60, 90], [96, 0]]);
    const c = closing(walls)!;
    expect(c).toEqual({ side: 'right', length: 60, back: 90 });
    walls[2]!.turn = 90;
    const w = insertWall(doc, room.id);
    w.length = c.length;
    w.turn = c.back;
    expect(geometry(doc, room.id).closed).toBe(true);
  });

  it('closes an L-shaped room the same way', () => {
    // Up 96, right 36, right 30, left 24, right 66 ... back along the bottom.
    const { walls } = walk([[96, 90], [36, 90], [30, -90], [24, 90], [66, 0]]);
    expect(closing(walls)).toEqual({ side: 'right', length: 60, back: 90 });
  });

  it('has no close arrow until a wall can get straight back', () => {
    const { walls } = walk([[96, 90], [60, 90], [40, 0]]);
    expect(closing(walls)).toBeNull();
    expect(walkSvg(walls)).toContain('data-turn="left"');
    expect(walkSvg(walls)).toContain('data-turn="right"');
    expect(walkSvg(walls)).not.toContain('data-turn="close"');
  });
});
