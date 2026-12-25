import { describe, expect, it } from 'vitest';
import { createJob } from '../src/data/model';
import { curbRun, newPlanItem } from '../src/plan/items';
import { addPartition, ensureRoom, makeRectangle, roomWalls } from '../src/plan/room';
import { curbOpening, fitCurb, fullCurb } from '../src/plan/curb';
import { endSpan } from '../src/plan/points';
import { libraryOf } from '../src/plan/library';

/**
 * 8′ × 5′ bath: wall 1 the 60″ left wall, a 48″ × 36″ shower on it from the bottom corner; a 24″ pony wall comes off
 * the bottom wall (wall 4) along the shower's front, leaving a 24″ opening.
 */
function bath(pony = true) {
  const doc = createJob();
  const room = ensureRoom(doc);
  makeRectangle(doc, room.id, 60, 96);
  const w = roomWalls(doc, room.id);
  const sh = newPlanItem('shower', w[0]!.id, 'new');
  sh.position = 0;
  sh.width = 48;
  sh.depth = 36;
  doc.items.push(sh);
  // Wall 4 runs right to left as faced from inside: its left corner is 96″ from wall 1. Near face at 36″ out.
  if (pony) addPartition(doc, w[3]!.id, 96 - 36 - 4.5, 24);
  return { doc, sh };
}

describe('a shower curb across the opening only (owner, Dec 25: "the curb then becomes the width of the opening like a threshold")', () => {
  it('full width to start', () => {
    const { sh } = bath();
    expect(curbRun(sh)).toEqual({ a: 0, b: 48 });
  });

  it('fits to the opening a pony wall leaves along the front', () => {
    const { doc, sh } = bath();
    expect(curbOpening(doc, sh)).toEqual({ a: 24, b: 48 });
    expect(fitCurb(doc, sh)).toBe(true);
    expect(curbRun(sh)).toEqual({ a: 24, b: 48 });
    // The glass stands in the opening; the curb only there on the plan and from the room.
    const top = libraryOf('shower')!.top(sh, 60);
    expect(top).toContain('x="24"');
    fullCurb(sh);
    expect(curbRun(sh)).toEqual({ a: 0, b: 48 });
  });

  it('no pony wall: nothing to fit to', () => {
    const { doc, sh } = bath(false);
    expect(fitCurb(doc, sh)).toBe(false);
  });

  it('the end wall the pony wall covers gets no curb past the pan', () => {
    const { doc, sh } = bath();
    const before = endSpan(doc, sh, 'left');
    fitCurb(doc, sh);
    const after = endSpan(doc, sh, 'left');
    expect(before!.b - before!.a).toBe(40);
    expect(after!.b - after!.a).toBe(36);
  });
});
