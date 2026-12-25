import { describe, expect, it } from 'vitest';
import { createJob } from '../src/data/model';
import { drawPlan } from '../src/plan/draw';
import { newPlanItem } from '../src/plan/items';
import { planXY } from '../src/plan/mepPlan';
import { newPoint, defaultPoints } from '../src/plan/points';
import { ensureRoom, geometry, makeRectangle, roomWalls } from '../src/plan/room';

/** 10′ × 8′ bath. */
function bath() {
  const doc = createJob();
  const room = ensureRoom(doc);
  makeRectangle(doc, room.id, 120, 96);
  return { doc, room, w: roomWalls(doc, room.id) };
}

describe('the floor plan’s MEP X and Y (owner, Dec 24: "to finished wall")', () => {
  it('a floor or ceiling thing: to the nearer wall each way, square to the room', () => {
    const { doc, room } = bath();
    const g = geometry(doc, room.id);
    const w = g.walls[0]!;
    const p = { x: w.left.x + w.dirU.x * 30 + w.dirV.x * 20, y: w.left.y + w.dirU.y * 30 + w.dirV.y * 20 };
    expect(planXY(g, [{ p }]).map((d) => Math.round(d.len)).sort((a, b) => a - b)).toEqual([20, 30]);
  });

  it('three lights in a line: one to the wall, then the space between each, and once across', () => {
    const { doc, room } = bath();
    const g = geometry(doc, room.id);
    const w = g.walls[0]!;
    const at = (u: number, v: number) => ({ p: { x: w.left.x + w.dirU.x * u + w.dirV.x * v, y: w.left.y + w.dirU.y * u + w.dirV.y * v }, light: true });
    const d = planXY(g, [at(30, 48), at(60, 48), at(90, 48)]).map((x) => Math.round(x.len));
    expect(d.sort((a, b) => a - b)).toEqual([30, 30, 30, 48]);
  });

  it('on the plan: with a trade on, the dimensions and the words "to finished wall"; outlets to the vanity side', () => {
    const { doc, room, w } = bath();
    const v = newPlanItem('vanity', w[0]!.id, 'new');
    v.position = 20;
    v.width = 30;
    const t = newPlanItem('toilet', w[0]!.id, 'new');
    t.position = 70;
    doc.items.push(v, t, ...defaultPoints(doc, t, 'new'), newPoint('outlet', w[0]!.id, 'new', 56, 42));
    const draw = (points: 'none' | ('plumbing' | 'electrical')[]) =>
      drawPlan({ room: geometry(doc, room.id), walls: roomWalls(doc, room.id), items: doc.items, view: 'design', zones: [], points });
    expect(draw(['plumbing'])).toContain('MEP dimensions to finished wall');
    expect(draw(['plumbing'])).toContain('class="dim mep-xy"');
    // The outlet 6″ off the vanity's side.
    expect(draw(['electrical'])).toMatch(/>6″?</);
    expect(draw('none')).not.toContain('to finished wall');
  });
});
