import { describe, expect, it } from 'vitest';
import { createJob } from '../src/data/model';
import { geometry } from '../src/plan/room';
import { ensureRoom, makeRectangle, roomWalls } from '../src/plan/room';
import { newPlanItem } from '../src/plan/items';
import { distance, measureTargets, secondPoint, snapPoint, studToStud } from '../src/plan/measure';

/** 5′ × 8′ bath: wall 1 is 60″, so it's 96″ across to wall 3. */
function bath() {
  const doc = createJob();
  const room = ensureRoom(doc);
  makeRectangle(doc, room.id, 60, 96);
  const w = roomWalls(doc, room.id);
  const g = geometry(doc, room.id);
  return { doc, w, g };
}

describe('measure on the plan (owner, Dec 15)', () => {
  it('snaps to corners first, then wall faces, else where tapped', () => {
    const { doc, w, g } = bath();
    const t = measureTargets(g, w, doc.items, 'existing');
    const c = g.inner[1]!;
    expect(snapPoint(t, { x: c.x + 1, y: c.y + 1 }, 3)).toEqual({ p: c, kind: 'corner' });
    const mid = { x: (g.walls[0]!.start.x + g.walls[0]!.end.x) / 2, y: (g.walls[0]!.start.y + g.walls[0]!.end.y) / 2 };
    const n = g.walls[0]!.dirV;
    const s = snapPoint(t, { x: mid.x + n.x * 2, y: mid.y + n.y * 2 }, 3);
    expect(s.kind).toBe('face');
    expect(s.wall).toBe(0);
    const center = { x: mid.x + n.x * 30, y: mid.y + n.y * 30 };
    expect(snapPoint(t, center, 3).kind).toBe('free');
  });

  it('from a wall face, holds square and stops on the facing wall: face to face', () => {
    const { doc, w, g } = bath();
    const t = measureTargets(g, w, doc.items, 'existing');
    const w0 = g.walls[0]!;
    const a = snapPoint(t, { x: (w0.start.x + w0.end.x) / 2, y: (w0.start.y + w0.end.y) / 2 }, 3);
    // Finger a little off square and short of the far wall.
    const far = { x: a.p.x + w0.dirV.x * 94 + w0.dirU.x * 4, y: a.p.y + w0.dirV.y * 94 + w0.dirU.y * 4 };
    const b = secondPoint(t, a, far, 3);
    expect(b.kind).toBe('face');
    expect(distance(a, b)).toBeCloseTo(96, 6);
    // Stud to stud adds each wall's finish.
    w[0]!.finishThickness = 0.5;
    w[2]!.finishThickness = 0.5;
    expect(studToStud(a, b, w)).toBeCloseTo(97, 6);
  });

  it('stops on a fixture edge it crosses', () => {
    const { doc, w, g } = bath();
    const shower = newPlanItem('shower', w[1]!.id, 'existing');
    shower.position = 0;
    shower.width = 36;
    shower.depth = 32; // the pan; its 4″ curb takes the edge to 36″ (Dec 24)
    doc.items.push(shower);
    const t = measureTargets(g, w, doc.items, 'existing');
    const w1 = g.walls[1]!;
    const a = snapPoint(t, { x: w1.start.x + w1.dirU.x * 18, y: w1.start.y + w1.dirU.y * 18 }, 3);
    expect(a.kind).toBe('face');
    const b = secondPoint(t, a, { x: a.p.x + w1.dirV.x * 37, y: a.p.y + w1.dirV.y * 37 }, 3);
    expect(b.kind).toBe('edge');
    expect(distance(a, b)).toBeCloseTo(36, 6);
  });
});

describe('the crosshair’s lines out to the walls (owner, Dec 18)', () => {
  it('from a spot, the distance to the first wall face each way', async () => {
    const { toFace } = await import('../src/plan/measure');
    const { doc, w, g } = bath();
    const t = measureTargets(g, w, doc.items, 'existing');
    const w0 = g.walls[0]!;
    // 10″ off wall 1's face, halfway along it.
    const p = { x: (w0.start.x + w0.end.x) / 2 + w0.dirV.x * 10, y: (w0.start.y + w0.end.y) / 2 + w0.dirV.y * 10 };
    expect(toFace(t, p, { x: -w0.dirV.x, y: -w0.dirV.y })).toBeCloseTo(10);
    expect(toFace(t, p, w0.dirV)).toBeCloseTo(86);
    expect(toFace(t, p, w0.dirU)).toBeCloseTo(30);
  });
});
