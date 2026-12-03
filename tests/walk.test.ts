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

describe('the room keeps the way it was drawn (owner, Dec 2)', () => {
  it('closes with wall 1 drawn to the right, and draws it that way', () => {
    const doc = createJob();
    const room = ensureRoom(doc);
    room.startHeading = 90;
    for (const [l, t] of [[96, 90], [60, 90], [96, 90], [60, 90]] as const) {
      const w = insertWall(doc, room.id);
      w.length = l;
      w.turn = t;
    }
    const g = geometry(doc, room.id);
    expect(g.closed).toBe(true);
    expect(g.problems).toEqual([]);
    // Wall 1 runs to the right from the start.
    expect(g.walls[0]!.end.x).toBeCloseTo(96);
    expect(g.walls[0]!.end.y).toBeCloseTo(0);
  });
});

import { closeHere, lineUp } from '../src/plan/walk';
describe('closing the room without guessing (owner, Dec 3)', () => {
  it('lines the wall up with the start so one wall straight across closes it', () => {
    // Up 96, right 60, down 80 (measured short): line up says 96.
    const { walls } = walk([[96, 90], [60, 90], [80, 0]]);
    expect(lineUp(walls)).toBe(96);
    walls[2]!.length = 96;
    expect(closing(walls)).toEqual({ side: 'right', length: 60, back: 90 });
  });
  it('offers no line-up for a wall running across wall 1', () => {
    const { walls } = walk([[96, 90], [60, 90], [96, 90], [40, 0]]);
    expect(lineUp(walls)).toBeNull();
  });
  it('closes here when the last wall points right at the start', () => {
    // Up 96, right 60, down 96, then left 50 drawn short: it runs on to the start, 60.
    const { walls } = walk([[96, 90], [60, 90], [96, 90], [50, 0]]);
    expect(closeHere(walls)).toEqual({ length: 60, back: 90 });
    // Off the line (the down wall measured 95): no close here.
    walls[2]!.length = 95;
    expect(closeHere(walls)).toBeNull();
  });
});

import { gapFixes } from '../src/plan/walk';
describe('closing a room opened by an edit (owner, Dec 3)', () => {
  it('offers each wall that can take up the gap, one way at a time', () => {
    // 96 × 60, wall 3 changed to 84: open by 12″ up and down.
    const { doc, room, walls } = walk([[96, 90], [60, 90], [84, 90], [60, 90]]);
    const fixes = gapFixes(geometry(doc, room.id), walls);
    expect(fixes.map((f) => [f.number, f.to])).toEqual([[1, 84], [3, 96]]);
    walls[2]!.length = 96;
    expect(geometry(doc, room.id).closed).toBe(true);
    expect(gapFixes(geometry(doc, room.id), walls)).toEqual([]);
  });
});
