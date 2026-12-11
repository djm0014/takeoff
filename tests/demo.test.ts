import { describe, expect, it } from 'vitest';
import { createJob } from '../src/data/model';
import { demoList, demoText } from '../src/plan/demo';
import { drawPlan } from '../src/plan/draw';
import { newPlanItem } from '../src/plan/items';
import { defaultPoints } from '../src/plan/points';
import { ensureRoom, geometry, makeRectangle, roomWalls } from '../src/plan/room';
import { SETTINGS0, takeoff } from '../src/takeoff/takeoff';

function bath() {
  const doc = createJob({ name: 'Demo test' });
  const room = ensureRoom(doc);
  makeRectangle(doc, room.id, 60, 96);
  const w = roomWalls(doc, room.id);
  const toilet = newPlanItem('toilet', w[1]!.id, 'existing');
  toilet.position = 40;
  const tub = newPlanItem('tub', w[0]!.id, 'existing');
  tub.height = 15;
  doc.items.push(toilet, tub, ...defaultPoints(doc, toilet, 'existing'));
  return { doc, room, w, toilet, tub };
}

describe('demo', () => {
  it('lists what comes out, what is capped, and what stays to tie into', () => {
    const { doc, room, w, toilet } = bath();
    expect(demoList(doc).empty).toBe(true);
    toilet.status = 'remove';
    w[0]!.demo = 'gut';
    w[2]!.demo = 'remove';
    room.demoFloor = true;
    const supply = doc.items.find((i) => i.props.kind === 'toiletSupply')!;
    supply.status = 'remove';
    const d = demoList(doc);
    expect(d.items).toEqual(['Toilet (Wall 2 · Tub end wall)']);
    expect(d.walls).toEqual(['Wall 1 · Tub wall: gut to the studs (60″)', 'Wall 3: the wall comes out (60″)']);
    expect(d.room).toEqual(['Floor comes up to the subfloor']);
    expect(d.caps).toEqual(['Cap the toilet supply (Wall 2 · Tub end wall, 44″ from the left corner)']);
    expect(d.stays).toEqual(['Toilet flange stays (Wall 2 · Tub end wall, 50″ from the left corner)']);
    expect(demoText(doc)).toContain('COMES OUT\n- Toilet (Wall 2 · Tub end wall)');
    // Drawn in the Demo view.
    const svg = drawPlan({ room: geometry(doc, room.id), walls: roomWalls(doc, room.id), items: doc.items, view: 'demo', zones: [], demoFloor: true });
    expect(svg).toContain('wall gut');
    expect(svg).toContain('wall demo-wall');
    expect(svg).toContain('floor demo-floor');
    expect(svg).toContain('Toilet (out)');
  });

  it('the takeoff boards only gutted walls once walls are marked, and drywalls a ceiling coming down', () => {
    const { doc, room, w } = bath();
    expect(takeoff(doc, SETTINGS0).surfaces.filter((s) => s.kind !== 'ceiling').length).toBeGreaterThan(3);
    w[0]!.demo = 'gut';
    const t = takeoff(doc, SETTINGS0);
    expect(new Set(t.surfaces.map((s) => s.wallId))).toEqual(new Set([w[0]!.id]));
    room.demoCeiling = true;
    expect(takeoff(doc, SETTINGS0).surfaces.some((s) => s.kind === 'ceiling')).toBe(true);
  });
});

describe('design view', () => {
  it('hides what comes out, so a new fixture can sit where the old one was; points that stay still show', () => {
    const { doc, room, tub } = bath();
    tub.status = 'remove';
    const nt = { ...structuredClone(tub), id: 'new-tub', status: 'new' as const };
    doc.items.push(nt, ...defaultPoints(doc, tub, 'existing'));
    const svg = drawPlan({ room: geometry(doc, room.id), walls: roomWalls(doc, room.id), items: doc.items, view: 'design', zones: [] });
    expect(svg).not.toContain('Tub (remove)');
    expect((svg.match(/>Tub \(new\)</g) ?? []).length).toBe(1);
    expect(svg).not.toContain(`data-id="${tub.id}"`);
    expect((svg.match(/class="drag pt /g) ?? []).length).toBeGreaterThan(0);
  });
});
