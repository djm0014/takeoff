import { describe, expect, it } from 'vitest';
import { createJob, type JobDoc } from '../src/data/model';
import { EXISTING, designOn, doorHead, drawExisting, existingOn, windowHead, windowSill } from '../src/plan/elevation';
import { newPlanItem } from '../src/plan/items';
import { keyPlanSvg } from '../src/plan/keyPlan';
import { newPoint } from '../src/plan/points';
import { ensureRoom, makeRectangle, roomWalls } from '../src/plan/room';
import { drawWallFraming, studCenters, wallFraming } from '../src/plan/wallFraming';
import { parseRoute, href } from '../src/router';
import { newAccessory } from '../src/vanity/wallItems';

// Owner, Dec 5: wall elevations linked like the plan (Existing, Demo, Framing, Design).
function job(): { doc: JobDoc; wallId: string } {
  const doc = createJob({ preset: 'comfort' });
  const room = ensureRoom(doc);
  room.ceilingHeight = 96;
  makeRectangle(doc, room.id, 60, 96);
  return { doc, wallId: roomWalls(doc, room.id)[1]!.id };
}

describe('wall views', () => {
  it('routes the new views and keeps vanity and tile', () => {
    for (const tab of ['existing', 'demo', 'framing', 'design', 'vanity', 'tile'] as const) {
      const r = href({ name: 'wall', jobId: 'j', wallId: 'w', tab });
      expect(parseRoute(r)).toEqual({ name: 'wall', jobId: 'j', wallId: 'w', tab });
    }
  });

  it('studs 16″ on center with an end stud each end', () => {
    const { doc, wallId } = job();
    const wall = doc.walls.find((w) => w.id === wallId)!;
    expect(studCenters(wall)).toEqual([0.75, 16, 32, 48, 64, 80, 95.25]);
    wall.firstStud = 8;
    expect(studCenters(wall)).toEqual([0.75, 8, 24, 40, 56, 72, 88, 95.25]);
  });

  it('frames a door and blocks a grab bar and the valve', () => {
    const { doc, wallId } = job();
    const wall = doc.walls.find((w) => w.id === wallId)!;
    const door = newPlanItem('door', wallId, 'new');
    door.position = 40;
    doc.items.push(door, newAccessory('grabBar', wallId, 96), newPoint('valve', wallId, 'new', 20, 30));
    const f = wallFraming(doc, wall, 96);
    expect(f.members.filter((m) => m.kind === 'king')).toHaveLength(2);
    expect(f.members.some((m) => m.kind === 'header' && m.isNew)).toBe(true);
    // No full stud left inside the door's opening.
    expect(f.members.some((m) => m.kind === 'stud' && m.x + 1.5 > 40 && m.x < 40 + door.width)).toBe(false);
    expect(f.todo.some((t) => t.startsWith('Grab bar blocking'))).toBe(true);
    expect(f.todo.some((t) => t.startsWith('Valve blocking'))).toBe(true);
  });

  it('demo drawing: tap targets, hatch for what comes out and a gutted wall', () => {
    const { doc, wallId } = job();
    const wall = doc.walls.find((w) => w.id === wallId)!;
    const t = newPlanItem('toilet', wallId, 'remove');
    doc.items.push(t);
    wall.demo = 'gut';
    const d = drawExisting(doc, wall, 96, { demo: true });
    expect(d.svg).toContain(`data-id="${t.id}"`);
    expect(d.svg).toContain('ex-item gone');
    expect(d.svg).toContain('Gut to the studs');
    expect(drawExisting(doc, wall, 96).svg).not.toContain('data-id');
  });

  it('existing: door head and window sill/head set on the elevation, framing follows', () => {
    const { doc, wallId } = job();
    const wall = doc.walls.find((w) => w.id === wallId)!;
    const door = newPlanItem('door', wallId, 'existing');
    door.position = 40;
    const win = newPlanItem('window', wallId, 'existing');
    win.position = 4;
    doc.items.push(door, win);
    expect(doorHead(door)).toBe(EXISTING.doorHead);
    door.height = 84;
    expect(doorHead(door)).toBe(84);
    win.elevation = 40;
    win.height = 30;
    expect(windowSill(win)).toBe(40);
    expect(windowHead(win)).toBe(70);
    const f = wallFraming(doc, wall, 96);
    const header = f.members.find((m) => m.kind === 'header' && m.x < 60 && m.x + m.w > 40);
    expect(header?.y).toBeGreaterThanOrEqual(86);
  });

  it('existing: tap targets, the chosen one outlined, trades shown one at a time, dims', () => {
    const { doc, wallId } = job();
    const wall = doc.walls.find((w) => w.id === wallId)!;
    const out = newPoint('outlet', wallId, 'existing', 30, 42);
    const drain = newPoint('sinkDrain', wallId, 'existing', 30, 18);
    const bar = newAccessory('towelBar', wallId, 96, 'existing');
    doc.items.push(out, drain, bar);
    const all = drawExisting(doc, wall, 96, { tap: true, active: out.id });
    expect(all.svg).toContain(`data-id="${out.id}"`);
    expect(all.svg).toContain(`data-id="${bar.id}"`);
    expect(all.svg).toContain('ex-sel');
    const elec = drawExisting(doc, wall, 96, { tap: true, mep: 'electrical' });
    expect(elec.svg).toContain(`data-id="${out.id}"`);
    expect(elec.svg).not.toContain(`data-id="${drain.id}"`);
    const none = drawExisting(doc, wall, 96, { tap: true, mep: 'none' });
    expect(none.svg).toContain(`data-id="${out.id}"`); // drawn as the outlet (Dec 5)
    expect(none.svg).not.toContain(`data-id="${drain.id}"`);
    expect(none.svg).not.toContain('ex-dimt');
    expect(drawExisting(doc, wall, 96, { tap: true, dims: true }).svg).toContain('ex-dimt');
  });

  it('key plan lights the wall and makes each wall a tap target', () => {
    const { doc, wallId } = job();
    const s = keyPlanSvg(doc, doc.rooms[0]!.id, wallId);
    expect(s.match(/data-wall=/g)).toHaveLength(4);
    expect(s).toContain('kp-on');
  });
});

// Owner, Dec 5: "by default the elevation ... should show outlets and switches in their rendered form".
describe('outlets and switches drawn as devices', () => {
  it('MEP off draws plates; electrical shows points; Demo and Framing draw plates', () => {
    const { doc, wallId } = job();
    const wall = doc.walls.find((w) => w.id === wallId)!;
    const out = newPoint('outlet', wallId, 'existing', 30, 42);
    const sw = newPoint('switch', wallId, 'remove', 50, 48);
    const drain = newPoint('sinkDrain', wallId, 'existing', 30, 18);
    doc.items.push(out, sw, drain);
    const off = drawExisting(doc, wall, 96, { tap: true, mep: 'none' });
    expect(off.svg).toContain(`data-id="${out.id}"`);
    expect(off.svg).toContain('ex-dev');
    // Existing draws what comes out in plain lines; only Demo marks it red (owner, Dec 12).
    expect(off.svg).not.toContain('ex-out');
    expect(off.svg).not.toContain(`data-id="${drain.id}"`);
    const elec = drawExisting(doc, wall, 96, { tap: true, mep: 'electrical' });
    expect(elec.svg).not.toContain('ex-dev');
    expect(elec.svg).toContain('ex-pt');
    const demo = drawExisting(doc, wall, 96, { demo: true, plates: true });
    expect(demo.svg).toContain('ex-dev ex-out');
    expect(demo.svg).toContain(`data-id="${drain.id}"`);
    const fr = drawWallFraming(doc, wall, 96).svg;
    expect(fr.match(/class="fr-dev"/g)?.length).toBe(2); // the outlet's plate and face; the capped switch isn't drawn
  });

  it('Design on a plain wall: what stays and what is new; what comes out is gone (owner, Dec 7)', () => {
    const { doc, wallId } = job();
    const wall = doc.walls.find((w) => w.id === wallId)!;
    const sw = newPoint('switch', wallId, 'existing', 10, 48);
    const old = newPoint('outlet', wallId, 'existing', 30, 16);
    old.status = 'remove';
    const cab = newPlanItem('medicine-cabinet', wallId, 'new');
    doc.items.push(sw, old, cab);
    expect(existingOn(doc, wall).map((i) => i.id)).toEqual([sw.id, old.id]);
    expect(designOn(doc, wall).map((i) => i.id)).toEqual([sw.id, cab.id]);
    const svg = drawExisting(doc, wall, 96, { tap: true, design: true }).svg;
    expect(svg).toContain(`data-id="${sw.id}"`);
    expect(svg).toContain(`data-id="${cab.id}"`);
    expect(svg).not.toContain(`data-id="${old.id}"`);
  });
});

describe('a wall tiled part way (owner, Dec 7)', () => {
  it('the tub end wall shows the whole wall with the tile run on it', async () => {
    const { partialTile } = await import('../src/tile/group');
    const doc = createJob({ preset: 'comfort' });
    const room = ensureRoom(doc);
    makeRectangle(doc, room.id, 96, 60);
    const walls = roomWalls(doc, room.id);
    // A tub along a 60″ wall, corner to corner: the 96″ walls on each side are its end walls.
    const back = walls.find((w) => w.length === 60)!;
    const tub = newPlanItem('tub', back.id, 'new');
    tub.position = 0;
    tub.width = 60;
    doc.items.push(tub);
    const ends = walls.filter((w) => w.length === 96 && partialTile(doc, w));
    expect(ends.length).toBe(2);
    const run = partialTile(doc, ends[0]!)!;
    expect(run[1] - run[0]).toBe(tub.depth + 3);
    expect(partialTile(doc, back)).toBeNull();
    const svg = drawExisting(doc, ends[0]!, 96, { tap: true, design: true, tile: run }).svg;
    expect(svg).toContain('data-tile="1"');
  });
});
