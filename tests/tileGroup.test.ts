import { describe, expect, it } from 'vitest';
import { createJob, type JobDoc } from '../src/data/model';
import { newPlanItem } from '../src/plan/items';
import { ensureRoom, makeRectangle, roomWalls } from '../src/plan/room';
import { readTile, writeTile } from '../src/tile/bind';
import { STEPS } from '../src/tile/fields';
import { courseKey, endStop, groupOf, wallGroups } from '../src/tile/group';
import { finW, layout } from '../src/tile/solve';

/** 5′ × 8′ room, 60″ × 30″ tub across wall 1, ceiling 96″. Walls 2 and 4 are the tub's end walls. */
function alcove(endLen = 96): { doc: JobDoc; w: ReturnType<typeof roomWalls> } {
  const doc = createJob();
  const room = ensureRoom(doc);
  makeRectangle(doc, room.id, 60, endLen);
  const w = roomWalls(doc, room.id);
  const tub = newPlanItem('tub', w[0]!.id, 'new');
  tub.height = 15;
  doc.items.push(tub);
  return { doc, w };
}

/** Lay a wall out the way the Tile tab does: finish setup, keep its first course. */
function layOut(doc: JobDoc, id: string) {
  const r = readTile(doc, id);
  r.ui.cur = STEPS.length - 1;
  const L = layout(r.S, r.ui.optIdx, r.ui)!;
  r.ui.courseP = L.r.p;
  r.ui.courseFor = courseKey(L.S);
  writeTile(doc, id, r.S, r.ui);
  return L;
}

describe('shower and tub wall groups', () => {
  it('finds the back wall and both end walls', () => {
    const { doc, w } = alcove();
    const g = wallGroups(doc);
    expect(g.length).toBe(1);
    expect(g[0]!.back.id).toBe(w[0]!.id);
    expect(g[0]!.ends.map((e) => e.wall.id).sort()).toEqual([w[1]!.id, w[3]!.id].sort());
    expect(groupOf(doc, w[1]!.id)?.role).toBe('end');
    expect(groupOf(doc, w[2]!.id)).toBeNull();
  });

  it('end walls stop 3″ past the tub, or tile the whole wall when under 6″ would be left', () => {
    const { doc, w } = alcove();
    const g = groupOf(doc, w[1]!.id)!;
    const stop = endStop(w[1]!, g.group.item, g.corner!, 3)!;
    expect(stop[1] - stop[0]).toBe(33);
    const { S, src } = readTile(doc, w[1]!.id);
    expect(src.group?.stop).toEqual(stop);
    // Finished tile width: corner tile face to the stop line.
    expect(finW(S)).toBeCloseTo(33 + 0.5 - (S.board + S.thinset + S.tileT), 4);
    // A 36″ end wall: 30 + 3 leaves 3″, so it's all tile.
    const small = alcove(36);
    expect(readTile(small.doc, small.w[1]!.id).src.group?.stop).toBeNull();
  });

  it('end walls take the back wall’s tile and line up with its courses', () => {
    const { doc, w } = alcove();
    // The back wall in 4 × 12, stacked.
    const b = readTile(doc, w[0]!.id);
    Object.assign(b.S, { tilePreset: 'custom', tileW: 12, tileH: 4, pattern: 'stack' });
    writeTile(doc, w[0]!.id, b.S, b.ui);
    const before = readTile(doc, w[1]!.id);
    expect(before.src.group?.follows).toBe(false);
    const LB = layOut(doc, w[0]!.id);

    const end = readTile(doc, w[1]!.id);
    expect(end.src.group?.follows).toBe(true);
    expect([end.S.tileW, end.S.tileH, end.S.pattern]).toEqual([12, 4, 'stack']);
    const LE = layout(end.S, 0, end.ui)!;
    // Same first course above the tub: the grout lines meet at the corner.
    expect(LE.r.p).toBeCloseTo(LB.r.p, 9);
    expect(LE.r.G.T0).toBeCloseTo(LB.r.G.T0, 9);

    // The end wall can't change the back wall's settings: a stray change on it is put back from the back wall.
    end.S.grout = 3 / 16;
    end.S.pattern = 'half';
    writeTile(doc, w[1]!.id, end.S, end.ui);
    expect(doc.walls.find((x) => x.id === w[0]!.id)!.tileLayout!.grout).toBe(1 / 8);
    const again = readTile(doc, w[1]!.id);
    expect([again.S.grout, again.S.pattern, again.src.group?.follows]).toEqual([1 / 8, 'stack', true]);

    // Set by hand: keeps its own pattern, and says when and why; courses still line up (same tile).
    again.S.ownTile = '2026-11-29';
    again.S.ownWhy = 'Accent wall';
    again.S.pattern = 'half';
    writeTile(doc, w[1]!.id, again.S, again.ui);
    const own = readTile(doc, w[1]!.id);
    expect([own.S.pattern, own.src.group?.own, own.src.group?.follows, own.S.ownWhy]).toEqual(['half', true, true, 'Accent wall']);
    expect(doc.walls.find((x) => x.id === w[0]!.id)!.tileLayout!.settings.pattern).toBe('stack');
  });
});
