import { describe, expect, it } from 'vitest';
import { createJob, type JobDoc } from '../src/data/model';
import { drawExisting } from '../src/plan/elevation';
import { newPlanItem } from '../src/plan/items';
import { keyPlanSvg } from '../src/plan/keyPlan';
import { newPoint } from '../src/plan/points';
import { ensureRoom, makeRectangle, roomWalls } from '../src/plan/room';
import { studCenters, wallFraming } from '../src/plan/wallFraming';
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
    for (const tab of ['existing', 'demo', 'framing', 'vanity', 'tile'] as const) {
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

  it('key plan lights the wall and makes each wall a tap target', () => {
    const { doc, wallId } = job();
    const s = keyPlanSvg(doc, doc.rooms[0]!.id, wallId);
    expect(s.match(/data-wall=/g)).toHaveLength(4);
    expect(s).toContain('kp-on');
  });
});
