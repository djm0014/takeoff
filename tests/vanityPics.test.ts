import { describe, expect, it } from 'vitest';
import { createJob, type JobDoc } from '../src/data/model';
import { ensureRoom, makeRectangle, roomWalls } from '../src/plan/room';
import { addVanity, readVanity, vanityItemOf, writeVanity } from '../src/vanity/bind';
import { setVanityKind, vanityKind } from '../src/vanity/pics';
import { DEF, floatBottom, type VanityD } from '../src/vanity/settings';
import { checks, schedule, solve } from '../src/vanity/solve';
import { libraryOf } from '../src/plan/library';
import { drawExisting } from '../src/plan/elevation';
import { wallFraming } from '../src/plan/wallFraming';

function job(): { doc: JobDoc; wallId: string } {
  const doc = createJob({ preset: 'comfort' });
  const room = ensureRoom(doc);
  room.ceilingHeight = 96;
  makeRectangle(doc, room.id, 60, 96);
  const w2 = roomWalls(doc, room.id)[1]!;
  addVanity(doc, w2);
  return { doc, wallId: w2.id };
}

describe('the vanity picked from pictures (owner, Dec 30)', () => {
  it('older walls read as a vanity on the floor, or a pedestal from the sink type', () => {
    expect(vanityKind({ ...DEF })).toBe('floor');
    expect(vanityKind({ ...DEF, sink: 'ped' })).toBe('ped');
    const D: VanityD = { ...DEF, sink: 'vessel' };
    setVanityKind(D, 'wall');
    expect([D.kind, D.sink]).toEqual(['wall', 'ped']);
    setVanityKind(D, 'float');
    expect([D.kind, D.sink]).toEqual(['float', 'vessel']); // the sink it had
  });

  it('a floating vanity is set by its top: the bottom, blocking (min.) and the open back worked out', () => {
    const D = { ...DEF, ctr: '34', fbox: '23' };
    setVanityKind(D, 'float');
    expect(floatBottom(D)).toBe(9.5);
    const R = solve(D);
    expect(R.hung).toEqual({ bottom: 9.5, blockLo: 27.75, blockHi: 32.5, openLo: 13.25, openHi: 27.75 });
    const rows = schedule(D, R);
    expect(rows.find((r) => r[0] === 'Floating vanity')![2]).toBe('34″ top, 9 1/2″ bottom');
    expect(rows.find((r) => r[0] === 'Vanity blocking')![2]).toContain('follow the manufacturer’s mounting instructions');
    expect(rows.some((r) => r[0] === 'Vanity backing (blocking)')).toBe(false);
  });

  it('checks the drain and supplies come through the open back', () => {
    const D = { ...DEF, ctr: '34', drain: '19', sup: '30' };
    setVanityKind(D, 'float');
    const t = checks(D, solve(D)).map((c) => c[1]);
    expect(t.some((x) => x.startsWith('Supplies at 30″ are outside the cabinet’s open back'))).toBe(true);
    expect(t.some((x) => x.startsWith('Drain stub'))).toBe(false);
  });

  it('kept on the plan’s vanity: the top height, off the floor, no toe kick; the bottom on the wall', () => {
    const { doc, wallId } = job();
    const D = readVanity(doc, wallId);
    setVanityKind(D, 'float');
    D.ctr = '34';
    writeVanity(doc, wallId, D);
    const v = vanityItemOf(doc, wallId)!;
    expect([v.height, v.props.mount, v.props.boxHigh]).toEqual([34, 'float', 23]);
    expect(readVanity(doc, wallId).ctr).toBe('34');
    const side = libraryOf('vanity')!.side(v);
    // The cabinet's bottom at 9 1/2″, no toe kick box at the floor.
    expect(side).toContain('-9.5');
    expect(side).not.toMatch(/y="-4"/);
    const wall = doc.walls.find((w) => w.id === wallId)!;
    const ex = drawExisting(doc, wall, 96, { dims: true, design: true });
    expect(ex.svg).toContain('Vanity bottom');
    const fr = wallFraming(doc, wall, 96);
    expect(fr.todo.some((t) => t.startsWith('Vanity blocking (min.)'))).toBe(true);
    expect(fr.todo).toContain('Blocking shown is the minimum. Follow the manufacturer’s mounting instructions.');
  });

  it('back on the floor: the toe kick again and the mount gone', () => {
    const { doc, wallId } = job();
    const D = readVanity(doc, wallId);
    setVanityKind(D, 'float');
    writeVanity(doc, wallId, D);
    const D2 = readVanity(doc, wallId);
    setVanityKind(D2, 'floor');
    writeVanity(doc, wallId, D2);
    expect(vanityItemOf(doc, wallId)!.props.mount).toBeUndefined();
  });

  it('a wall-mounted sink: no column, blocking or carrier (min.) in the schedule', () => {
    const D = { ...DEF };
    setVanityKind(D, 'wall');
    const R = solve(D);
    expect(R.ped).toBe(true);
    const row = schedule(D, R).find((r) => r[0] === 'Sink blocking or carrier')!;
    expect(row[2]).toContain('(min.;');
    const lib = libraryOf('wall-sink')!;
    const ped = libraryOf('pedestal-sink')!;
    expect(lib.front(lib.sample())).not.toBe(ped.front(ped.sample()));
  });
});
