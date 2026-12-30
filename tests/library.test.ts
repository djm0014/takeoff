import { describe, expect, it } from 'vitest';
import { LIBRARY, libraryOf, libraryView, trimItem } from '../src/plan/library';
import { parseRoute } from '../src/router';
import { createJob, type Item } from '../src/data/model';
import { ensureRoom, geometry, makeRectangle, roomWalls } from '../src/plan/room';
import { newPlanItem } from '../src/plan/items';
import { drawPlan } from '../src/plan/draw';
import { drawExisting, wetFixturesSvg } from '../src/plan/elevation';
import { defaultPoints, endWall, moveValve, valveSpots } from '../src/plan/points';
import { addSection, drawSection } from '../src/plan/sections';

describe('object library (owner, Dec 18)', () => {
  it('every thing on the plan has an entry with standard numbers and all three views', () => {
    expect(LIBRARY.map((e) => e.type)).toEqual(['toilet', 'vanity', 'floating-vanity', 'tub', 'shower', 'mirror', 'medicine-cabinet', 'door', 'window', 'pedestal-sink', 'wall-sink', 'vanity-light', 'sconce', 'storage-cabinet', 'valve-trim', 'shower-head', 'handheld', 'tub-spout']);
    for (const e of LIBRARY) {
      expect(e.sizes.length).toBeGreaterThan(0);
      for (const v of ['top', 'front', 'side'] as const) {
        const svg = libraryView(e, v);
        expect(svg).toMatch(/^<svg class="lib-svg" viewBox="[-\d. ]+"/);
        expect(svg).not.toContain('NaN');
        expect(svg).toContain('class="lb');
      }
    }
  });

  it('shower and tub trim is drawn at its plumbing point (owner, Dec 21)', () => {
    const point = { id: 'p', type: 'point', wallId: 'w', status: 'existing', position: 30, width: 0, depth: 0, elevation: 48, props: { kind: 'valve' } } as unknown as Item;
    const t = trimItem(point)!;
    expect(t.type).toBe('valve-trim');
    expect(t.position + t.width / 2).toBe(30); // centered on the point
    expect(libraryOf('valve-trim')!.front(t)).toContain('cx="30" cy="-48" r="3.5"'); // the 7″ plate at 48″ AFF
    expect(trimItem({ ...point, props: { kind: 'outlet' } } as Item)).toBeNull();
  });

  it('drawn from its own numbers: a 48″ vanity gets two doors across 48″', () => {
    const v = libraryOf('vanity')!;
    const it = v.sample();
    it.width = 48;
    it.position = 10; // off the corner, so the top runs past both sides
    const front = v.front(it);
    expect(front).toContain('width="49"'); // the top: 48″ plus 1/2″ past each side
    expect(front).toContain('M34 -4V');
  });

  it('Settings → Objects', () => {
    expect(parseRoute('#/settings/objects')).toEqual({ name: 'settings', page: 'objects' });
  });

  it('owner, Dec 18: the shower pan 1″, the curb 4″ deep and 3″ tall', () => {
    const sh = libraryOf('shower')!;
    const it = sh.sample();
    expect(sh.side(it)).toMatch(/^<rect class="lb" x="0" y="-1" width="36" height="1"\/><rect class="lb" x="36" y="-3" width="4" height="3"\/>/);
    expect(sh.front(it)).toContain('height="3"');
  });

  it('owner, Dec 21: curb or curbless, hinged door + panel or sliding doors', () => {
    const sh = libraryOf('shower')!;
    const it = sh.sample();
    // A new shower: curb, hinged door on the right, 24″ door and a 12″ panel standing 72″ on the 3″ curb.
    expect(it.props).toMatchObject({ curb: 'curb', glass: 'hinged', doorSide: 'right' });
    const f = sh.front(it);
    expect(f).toContain('x="12" y="-75" width="24" height="72"'); // the door
    expect(f).toContain('x="0" y="-75" width="12" height="72"'); // the panel
    expect(sh.top(it)).toContain('A24 24'); // the swing
    // Curbless: no curb, the glass from the floor.
    it.props.curb = 'curbless';
    expect(sh.front(it)).not.toContain('width="36" height="3"'); // no curb
    expect(sh.front(it)).toContain('y="-72" width="24" height="72"');
    // Sliding: a top rail and two doors overlapping.
    it.props.glass = 'sliding';
    expect(sh.top(it)).not.toContain('A24');
    expect(sh.front(it)).toContain('height="1.5"');
    // None: just the pan.
    it.props.glass = 'none';
    expect(sh.front(it)).toBe('');
  });

  it('the plan, the walls and the sections all draw from it', () => {
    const doc = createJob();
    const room = ensureRoom(doc);
    makeRectangle(doc, room.id, 60, 96);
    const w = roomWalls(doc, room.id);
    const sh = newPlanItem('shower', w[1]!.id, 'existing');
    const t = newPlanItem('toilet', w[0]!.id, 'existing');
    t.position = 30;
    doc.items.push(sh, t);
    const plan = drawPlan({ room: geometry(doc, room.id), walls: w, items: doc.items, view: 'existing', zones: [] });
    // The curb past the pan (Dec 24: depth is wall to curb), drawn as its own box along its run (Dec 25).
    expect(plan).toContain('x="0" y="36" width="36" height="4"');
    // The shower's curb on its wall, 3″ tall.
    expect(drawExisting(doc, w[1]!, 96, { tap: true }).svg).toContain('<rect class="ex-fx" x="0" y="-3" width="36" height="3"/>');
    // A cut across the toilet: its side, the bowl curving down to the base.
    const d = drawSection(doc, addSection(doc, w[0]!.id, 40), false)!;
    expect(d.svg).toMatch(/sc-farfx" d="M29 -15C29/);
  });

  it('owner, Dec 21: a shower on the next wall shows from the side, and its trim, on every wall view', () => {
    const doc = createJob();
    const room = ensureRoom(doc);
    makeRectangle(doc, room.id, 60, 96);
    const w = roomWalls(doc, room.id);
    // A 36″ shower at the left corner of wall 2: its left end runs into wall 1, the valve on wall 1.
    const sh = newPlanItem('shower', w[1]!.id, 'new');
    doc.items.push(sh);
    const end = endWall(doc, sh, 'left')!;
    expect(end.wallId).toBe(w[0]!.id);
    doc.items.push(...defaultPoints(doc, sh, 'new'));
    moveValve(doc, sh, valveSpots(doc, sh).find((v) => v.wallId === w[0]!.id)!);
    const L = w[0]!.length;
    // Wall 1, the wall screen's view: the shower's side at its right corner (flipped), the glass 72″ tall.
    const ex = drawExisting(doc, w[0]!, 96, { tap: true, design: true, mep: 'none' }).svg;
    expect(ex).toContain(`matrix(-1 0 0 1 ${L} 96)`);
    expect(ex).toMatch(/height="72"/);
    expect(ex).toContain('r="3.5"'); // the valve's plate
    // The vanity builder, the job home and the sheets draw the same with \`placed\`.
    const v = wetFixturesSvg(doc, w[0]!, 96, true, { placed: true });
    expect(v).toContain(`matrix(-1 0 0 1 ${L} 96)`);
    expect(v).toContain('r="3.5"');
    // Not on the far wall.
    expect(wetFixturesSvg(doc, w[2]!, 96, true, { placed: true })).toBe('');
  });
});
