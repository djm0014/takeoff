import { describe, expect, it } from 'vitest';
import { createJob } from '../src/data/model';
import { newPlanItem } from '../src/plan/items';
import { ensureRoom, makeRectangle, roomWalls } from '../src/plan/room';
import { HANDHELD_OFFSET, defaultPoints, kindOf, moveValve, newPoint, pointsOf, valveSpotOf, valveSpots } from '../src/plan/points';

/** 5′ × 8′ bath with a 36″ × 36″ shower in wall 1's left corner. */
function bath() {
  const doc = createJob();
  const room = ensureRoom(doc);
  makeRectangle(doc, room.id, 60, 96);
  const w = roomWalls(doc, room.id);
  const shower = newPlanItem('shower', w[0]!.id, 'existing');
  shower.position = 0;
  shower.width = 36;
  shower.depth = 36;
  doc.items.push(shower);
  doc.items.push(...defaultPoints(doc, shower, 'existing'));
  return { doc, w, shower };
}

describe('valve and head wall (owner, Dec 11)', () => {
  it('offers the back wall and the end wall the shower runs into', () => {
    const { doc, shower, w } = bath();
    const spots = valveSpots(doc, shower);
    expect(spots.map((s) => s.key)).toEqual(['back', 'left']);
    expect(spots[0]).toMatchObject({ wallId: w[0]!.id, at: 18 });
    expect(valveSpotOf(doc, shower)).toBe('back');
  });

  it('moves the valve, head and handheld together, centered on the shower there', () => {
    const { doc, shower } = bath();
    const hh = newPoint('handheld', shower.wallId, 'existing', 18 + HANDHELD_OFFSET, 60, shower.id);
    doc.items.push(hh);
    const left = valveSpots(doc, shower).find((s) => s.key === 'left')!;
    moveValve(doc, shower, left);
    const set = pointsOf(doc, shower).filter((p) => ['valve', 'head', 'handheld'].includes(kindOf(p)));
    expect(set.every((p) => p.wallId === left.wallId)).toBe(true);
    expect(set.find((p) => kindOf(p) === 'valve')!.position).toBe(left.at);
    expect(set.find((p) => kindOf(p) === 'head')!.position).toBe(left.at);
    expect(hh.position).toBe(left.at + HANDHELD_OFFSET);
    // The drain stays on the floor where it was.
    expect(pointsOf(doc, shower).find((p) => kindOf(p) === 'showerDrain')!.wallId).toBe(shower.wallId);
    expect(valveSpotOf(doc, shower)).toBe('left');
  });
});
