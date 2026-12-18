import { describe, expect, it } from 'vitest';
import { createJob } from '../src/data/model';
import { ensureRoom, geometry, makeRectangle, roomWalls } from '../src/plan/room';
import { newPlanItem } from '../src/plan/items';
import { bulkheadChecks, bulkheadsMeeting, bulkheadsOn, closeOutline, farWall, fitBulkheads, labelSpot, outlineOnWall, squareFrom, vanityBulkheadChecks } from '../src/plan/bulkheads';
import { pointInPolygon, toPlan } from '../src/plan/geometry';
import { runChecks } from '../src/plan/checks';
import { newPoint } from '../src/plan/points';
import { placeAt } from '../src/plan/place';
import { drawExisting } from '../src/plan/elevation';
import { drawPlan } from '../src/plan/draw';

/** 5′ × 8′ bath: wall 1 is 60″, 96″ across to wall 3. */
function bath() {
  const doc = createJob();
  const room = ensureRoom(doc);
  makeRectangle(doc, room.id, 60, 96);
  const w = roomWalls(doc, room.id);
  return { doc, room, w };
}

describe('bulkheads (owner, Dec 17)', () => {
  it('to the far wall: straight across the room', () => {
    const { doc, room } = bath();
    const g = geometry(doc, room.id);
    expect(farWall(g, 0, 10, 30)).toBe(96);
    expect(farWall(g, 1, 0, 96)).toBe(60);
  });

  it('full length and to the far wall follow the walls', () => {
    const { doc, room, w } = bath();
    const b = newPlanItem('bulkhead', w[0]!.id, 'existing');
    b.props.across = true;
    doc.items.push(b);
    expect(fitBulkheads(doc, room.id)).toBe(true);
    expect([b.position, b.width, b.depth]).toEqual([0, 60, 96]);
    w[0]!.length = 66;
    w[2]!.length = 66;
    fitBulkheads(doc, room.id);
    expect(b.width).toBe(66);
    expect(fitBulkheads(doc, room.id)).toBe(false);
  });

  it('placed: goes where the wall was tapped, nothing on the floor in its way', () => {
    const { doc, room, w } = bath();
    const v = newPlanItem('vanity', w[1]!.id, 'existing');
    v.position = 20;
    doc.items.push(v);
    const b = newPlanItem('bulkhead', w[1]!.id, 'existing');
    delete b.props.full;
    doc.items.push(b);
    placeAt(doc, room.id, b, w[1]!.id, 35);
    expect(b.position).toBe(17);
    const full = newPlanItem('bulkhead', w[1]!.id, 'existing');
    doc.items.push(full);
    placeAt(doc, room.id, full, w[1]!.id, 35);
    expect([full.position, full.width]).toEqual([0, 96]);
  });

  it('meets its own wall along it, the end walls with its depth, and the far wall', () => {
    const { doc, room, w } = bath();
    // On wall 2 (96″), 24″ out, from 0 to 40: tight to wall 1's end.
    const b = newPlanItem('bulkhead', w[1]!.id, 'existing');
    delete b.props.full;
    b.width = 40;
    b.elevation = 78;
    doc.items.push(b);
    const g = geometry(doc, room.id);
    const own = bulkheadsMeeting(g, w, doc.items, 1, false);
    expect(own).toHaveLength(1);
    expect([own[0]!.a, own[0]!.b, own[0]!.bottom, own[0]!.own]).toEqual([0, 40, 78, true]);
    // Wall 1 is to its left: the profile at wall 1's right end, 24″ deep.
    const end = bulkheadsMeeting(g, w, doc.items, 0, false);
    expect(end.map((m) => [m.a, m.b, m.own])).toEqual([[36, 60, false]]);
    expect(bulkheadsMeeting(g, w, doc.items, 2, false)).toEqual([]);
    expect(bulkheadsMeeting(g, w, doc.items, 3, false)).toEqual([]);
    // Across to wall 4.
    b.props.across = true;
    fitBulkheads(doc, room.id);
    expect(bulkheadsOn(doc, w[3]!, false).map((m) => [m.a, m.b])).toEqual([[56, 96]]);
  });

  it('new ones show in the design only; what comes out shows as found', () => {
    const { doc, w } = bath();
    const b = newPlanItem('bulkhead', w[1]!.id, 'new');
    doc.items.push(b);
    expect(bulkheadsOn(doc, w[1]!, false)).toEqual([]);
    expect(bulkheadsOn(doc, w[1]!, true)).toHaveLength(1);
    b.status = 'remove';
    expect(bulkheadsOn(doc, w[1]!, false)).toHaveLength(1);
    expect(bulkheadsOn(doc, w[1]!, true)).toEqual([]);
  });

  it('checks: a door head, a light box or a mirror into it; headroom under it', () => {
    const { doc, room, w } = bath();
    const b = newPlanItem('bulkhead', w[1]!.id, 'existing');
    b.elevation = 74;
    doc.items.push(b);
    const door = newPlanItem('door', w[1]!.id, 'existing');
    door.position = 50;
    const light = newPoint('light', w[1]!.id, 'existing', 20, 80);
    const outlet = newPoint('outlet', w[1]!.id, 'existing', 30, 42);
    doc.items.push(door, light, outlet);
    fitBulkheads(doc, room.id);
    const g = geometry(doc, room.id);
    const texts = bulkheadChecks(g, w, doc.items).map((c) => c.text);
    expect(texts.some((t) => t.startsWith('Bulkhead (wall 2) is') && t.endsWith('headroom.'))).toBe(true);
    expect(texts.some((t) => /^Door (casing|head) \(wall 2\)/.test(t))).toBe(true);
    expect(texts.some((t) => /light/i.test(t.split(' (wall')[0]!))).toBe(true);
    expect(texts.some((t) => /outlet/i.test(t))).toBe(false);
    // The end walls: the door on wall 1 under the bulkhead's end runs into it too.
    const d1 = newPlanItem('door', w[0]!.id, 'existing');
    d1.position = 50 - 1.5;
    d1.width = 10;
    doc.items.push(d1);
    expect(bulkheadChecks(g, w, doc.items).some((c) => c.text.includes('(wall 1)'))).toBe(true);
    // And they're in the plan's checks.
    expect(runChecks({ room: g, walls: w, items: doc.items }).checks.some((c) => c.text.includes('runs into the bulkhead'))).toBe(true);
  });

  it('the vanity wall: mirror and light bar tops against it', () => {
    const meet = [{ item: newPlanItem('bulkhead', 'x', 'existing'), a: 0, b: 40, bottom: 78, own: true }];
    expect(vanityBulkheadChecks(meet, [['Mirror', 10, 30, 70], ['Light bar', 10, 34, 80], ['Sconce', 50, 55, 90]])).toEqual([
      'Light bar top at 80″ runs into the bulkhead: its bottom is 78″ AFF.',
    ]);
  });

  it('drawn: dashed on the plan, the ceiling stepping down on the wall', () => {
    const { doc, room, w } = bath();
    const b = newPlanItem('bulkhead', w[1]!.id, 'existing');
    b.elevation = 78;
    doc.items.push(b);
    fitBulkheads(doc, room.id);
    const g = geometry(doc, room.id);
    const plan = drawPlan({ room: g, walls: w, items: doc.items, view: 'existing', zones: [] });
    expect(plan).toContain('class="bh-fx"');
    expect(plan).toContain('Bulkhead 78″');
    expect(drawPlan({ room: g, walls: w, items: doc.items, view: 'framing', zones: [], framing: undefined } as never)).toBeTruthy();
    const e = drawExisting(doc, w[1]!, 96, { tap: true });
    expect(e.svg).toContain('class="bh"');
    expect(e.svg).toContain('Bulkhead 78″ AFF');
  });

  it('an outline tapped corner by corner (owner, Dec 17): square, closes itself, kept on the wall it runs along', () => {
    const { doc, room, w } = bath();
    const g = geometry(doc, room.id);
    const w2 = g.walls[1]!;
    const P = (u: number, v: number) => toPlan(w2, u, v);
    const { U, V } = { U: g.walls[0]!.dirU, V: g.walls[0]!.dirV };
    // A finger a little off square still lands square.
    const a = P(96, 0);
    const off = { x: P(96, 24).x + 1.2, y: P(96, 24).y + 1.2 };
    const sq = squareFrom(a, off, U, V).q;
    expect(Math.abs(sq.x - a.x) < 1e-9 || Math.abs(sq.y - a.y) < 1e-9).toBe(true);
    // An L: tapped five corners, the sixth goes in to close it square.
    const shape = closeOutline([P(0, 0), P(96, 0), P(96, 24), P(40, 24), P(40, 40)], U, V)!;
    expect(shape).toHaveLength(6);
    const at = outlineOnWall(g, shape);
    expect(at.wall).toBe(1);
    expect([at.position, at.width, at.depth]).toEqual([0, 96, 40]);
    const b = newPlanItem('bulkhead', w[1]!.id, 'existing');
    b.position = at.position;
    b.width = at.width;
    b.depth = at.depth;
    b.props.shape = at.shape;
    delete b.props.full;
    b.elevation = 76;
    doc.items.push(b);
    // Its own wall all along, wall 1 its 40″ leg, wall 3 its 24″ end; nothing on wall 4.
    expect(bulkheadsOn(doc, w[1]!, false).map((m) => [m.a, m.b])).toEqual([[0, 96]]);
    expect(bulkheadsOn(doc, w[0]!, false).map((m) => [m.a, m.b])).toEqual([[20, 60]]);
    expect(bulkheadsOn(doc, w[2]!, false).map((m) => [m.a, m.b])).toEqual([[0, 24]]);
    expect(bulkheadsOn(doc, w[3]!, false)).toEqual([]);
    // Full length doesn't touch it; one label, inside the shape.
    fitBulkheads(doc, room.id);
    expect(b.width).toBe(96);
    const plan = drawPlan({ room: g, walls: w, items: doc.items, view: 'existing', zones: [] });
    expect(plan.match(/Bulkhead 76″/g)).toHaveLength(1);
    expect(pointInPolygon(labelSpot(shape), shape)).toBe(true);
    // No "runs past the end of the wall" for an outline.
    expect(runChecks({ room: g, walls: w, items: doc.items }).checks.some((c) => c.text.includes('runs past'))).toBe(false);
  });

  it('an outline that doesn\'t make a shape yet', () => {
    expect(closeOutline([{ x: 0, y: 0 }, { x: 10, y: 0 }], { x: 1, y: 0 }, { x: 0, y: 1 })).toBeNull();
  });
});

describe('bulkheads are solid on elevations (owner, Dec 18)', () => {
  it('drawn over what is behind them: the tile stops at their bottom, no tile on their faces', async () => {
    const { drawExisting } = await import('../src/plan/elevation');
    const doc = createJob();
    const room = ensureRoom(doc);
    makeRectangle(doc, room.id, 60, 96);
    const w = roomWalls(doc, room.id);
    const tub = newPlanItem('tub', w[0]!.id, 'new');
    tub.width = 60;
    const b = newPlanItem('bulkhead', w[0]!.id, 'existing');
    b.elevation = 80;
    doc.items.push(tub, b);
    fitBulkheads(doc, room.id);
    const svg = drawExisting(doc, w[0]!, 96, { tap: true, design: true }).svg;
    // After the tile, so the tile doesn't show through.
    expect(svg.indexOf('class="bh"')).toBeGreaterThan(svg.indexOf('New tile'));
    expect(svg).not.toContain('bh-tile');
  });

  it('a door from the side is just the opening, the wall thick', async () => {
    const { libraryOf, STD } = await import('../src/plan/library');
    const d = libraryOf('door')!;
    const side = d.side(d.sample());
    expect(side).toContain(`<rect class="lb" x="${-STD.wall}" y="-80" width="${STD.wall}" height="80"/>`);
    expect(side.match(/class="lb"/g)).toHaveLength(1);
  });
});
