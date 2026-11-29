import { describe, expect, it } from 'vitest';
import { createJob } from '../src/data/model';
import { newPlanItem } from '../src/plan/items';
import { ensureRoom, makeRectangle, roomWalls } from '../src/plan/room';
import { drawPlan } from '../src/plan/draw';
import { runChecks } from '../src/plan/checks';
import { geometry } from '../src/plan/room';
import { HANDHELD_OFFSET, defaultPoints, newPoint, pointsOf } from '../src/plan/points';

/** 5′ × 8′ bath: 60″ tub across wall 1 (drain left), toilet and vanity on wall 2. */
function bath() {
  const doc = createJob();
  const room = ensureRoom(doc);
  makeRectangle(doc, room.id, 60, 96);
  const w = roomWalls(doc, room.id);
  const tub = newPlanItem('tub', w[0]!.id, 'existing');
  tub.height = 15;
  const toilet = newPlanItem('toilet', w[1]!.id, 'existing');
  toilet.position = 40;
  const vanity = newPlanItem('vanity', w[1]!.id, 'existing');
  vanity.position = 60;
  doc.items.push(tub, toilet, vanity);
  return { doc, w, tub, toilet, vanity };
}

describe('plumbing and electrical points', () => {
  it('a toilet brings its flange (at the rough-in) and supply (8″ AFF, 6″ left)', () => {
    const { doc, toilet } = bath();
    const pts = defaultPoints(doc, toilet, 'existing');
    expect(pts.map((p) => [p.props.kind, p.position, p.depth, p.elevation])).toEqual([
      ['flange', 50, 12, null],
      ['toiletSupply', 44, 0, 8],
    ]);
    expect(pts.every((p) => p.props.of === toilet.id && p.status === 'existing')).toBe(true);
  });

  it('a vanity brings its drain and supplies, 4″ each side of center', () => {
    const { doc, vanity } = bath();
    expect(defaultPoints(doc, vanity, 'existing').map((p) => [p.props.kind, p.position, p.elevation])).toEqual([
      ['sinkDrain', 75, 18],
      ['sinkHot', 71, 21],
      ['sinkCold', 79, 21],
    ]);
  });

  it('a tub brings its drain, and valve, spout and head on the wall at its drain end', () => {
    const { doc, w, tub } = bath();
    const pts = defaultPoints(doc, tub, 'existing');
    expect(pts[0]).toMatchObject({ wallId: w[0]!.id, position: 7, depth: 15 });
    // Drain at the left: the left end runs into wall 4, 15″ (half the tub's depth) from its right corner.
    const valve = pts.find((p) => p.props.kind === 'valve')!;
    expect(valve.wallId).toBe(w[3]!.id);
    expect(valve.position).toBe(w[3]!.length - 15);
    expect(pts.map((p) => [p.props.kind, p.elevation])).toEqual([
      ['tubDrain', null],
      ['valve', 28],
      ['spout', 19],
      ['head', 80],
    ]);
  });

  it('points stay when their fixture comes out, and draw on the plan', () => {
    const { doc, toilet } = bath();
    doc.items.push(...defaultPoints(doc, toilet, 'existing'));
    toilet.status = 'remove';
    expect(pointsOf(doc, toilet).every((p) => p.status === 'existing')).toBe(true);
    const room = doc.rooms[0]!;
    const svg = drawPlan({ room: geometry(doc, room.id), walls: roomWalls(doc, room.id), items: doc.items, view: 'design', zones: [] });
    expect((svg.match(/class="drag pt /g) ?? []).length).toBe(2);
    // Points aren't fixtures: no clearance checks on them, but one past the end of a wall is caught.
    const g = geometry(doc, room.id);
    const before = runChecks({ room: g, walls: roomWalls(doc, room.id), items: doc.items }).checks.length;
    doc.items.push(newPoint('outlet', toilet.wallId, 'existing', 500, 42));
    expect(runChecks({ room: g, walls: roomWalls(doc, room.id), items: doc.items }).checks.length).toBe(before + 1);
  });

  it('a handheld sits 6″ off the head line', () => {
    expect(HANDHELD_OFFSET).toBe(6);
  });
});
