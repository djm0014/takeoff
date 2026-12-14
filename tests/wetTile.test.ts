import { describe, expect, it } from 'vitest';
import { createJob } from '../src/data/model';
import { newPlanItem } from '../src/plan/items';
import { ensureRoom, makeRectangle, roomWalls } from '../src/plan/room';
import { drawExisting } from '../src/plan/elevation';
import { wetTileOn } from '../src/plan/wetTile';

/** 5′ × 8′ bath: a 60″ tub across wall 1, corner to corner. */
function bath() {
  const doc = createJob();
  const room = ensureRoom(doc);
  makeRectangle(doc, room.id, 60, 96);
  const w = roomWalls(doc, room.id);
  const tub = newPlanItem('tub', w[0]!.id, 'existing');
  tub.height = 15;
  doc.items.push(tub);
  return { doc, w, tub };
}

describe('tile around a tub or shower as found (owner, Dec 11)', () => {
  it('covers the back wall from the rim to the ceiling, and each end wall over the tub depth', () => {
    const { doc, w, tub } = bath();
    expect(wetTileOn(doc, w[0]!, 96).map((t) => [t.a, t.b, t.lo, t.hi])).toEqual([[0, 60, 15, 96]]);
    const ends = [w[1]!, w[3]!].flatMap((x) => wetTileOn(doc, x, 96).map((t) => [x.number, t.b - t.a]));
    expect(ends).toEqual([
      [2, tub.depth],
      [4, tub.depth],
    ]);
    expect(wetTileOn(doc, w[2]!, 96)).toEqual([]);
  });

  it('stops at the ceiling and follows its own height', () => {
    const { doc, w, tub } = bath();
    tub.props.exTileTop = 84;
    expect(wetTileOn(doc, w[0]!, 80)[0]!.hi).toBe(80);
    expect(wetTileOn(doc, w[0]!, 96)[0]!.hi).toBe(84);
  });

  it('comes out with the tub unless marked on its own', () => {
    const { doc, w, tub } = bath();
    expect(wetTileOn(doc, w[0]!, 96)[0]!.out).toBe(false);
    tub.status = 'remove';
    expect(wetTileOn(doc, w[0]!, 96)[0]!.out).toBe(true);
    tub.props.exTileOut = false;
    expect(wetTileOn(doc, w[0]!, 96)[0]!.out).toBe(false);
  });

  it('is drawn on the existing elevation, not on a new tub', () => {
    const { doc, w, tub } = bath();
    expect(drawExisting(doc, w[0]!, 96).svg).toContain('data-wet');
    tub.status = 'new';
    expect(drawExisting(doc, w[0]!, 96).svg).not.toContain('data-wet');
  });
});
