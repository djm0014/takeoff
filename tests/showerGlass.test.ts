import { describe, expect, it } from 'vitest';
import { createJob } from '../src/data/model';
import { showerSetup } from '../src/plan/library';
import { newPlanItem } from '../src/plan/items';
import { partitionShower, ponyTopOf } from '../src/plan/ponyCap';
import { fitCurb } from '../src/plan/curb';
import { addPartition, ensureRoom, findPartition, makeRectangle, roomWalls, setPartition } from '../src/plan/room';

const shower = (w: number, glass: string, extra: Record<string, unknown> = {}) => {
  const it = newPlanItem('shower', 'x', 'new');
  it.position = 0;
  it.width = w;
  it.props = { ...it.props, glass, ...extra };
  return it;
};

describe('shower glass, one enclosure from pictures (owner, Dec 27: "something anyone can figure out")', () => {
  it('places the pieces by what was picked', () => {
    expect(showerSetup(shower(36, 'none'))).toMatchObject({ door: 0, panel: 0 });
    // Walk-in: a 24″ opening on the door side, the panel the rest.
    expect(showerSetup(shower(60, 'panel', { doorSide: 'right' }))).toMatchObject({ door: 0, panel: 36, px0: 0, open: 24 });
    expect(showerSetup(shower(60, 'panel', { doorSide: 'left' }))).toMatchObject({ panel: 36, px0: 24 });
    // A hinged door alone fills the opening.
    expect(showerSetup(shower(32, 'door'))).toMatchObject({ door: 32, panel: 0 });
    // Door + panel: the door 24″ (or as typed), the panel the rest.
    expect(showerSetup(shower(48, 'hinged'))).toMatchObject({ door: 24, panel: 24 });
    expect(showerSetup(shower(48, 'hinged', { doorW: 28 }))).toMatchObject({ door: 28, panel: 20 });
    // One glass top for every piece: 3″ curb + 72″, or as typed.
    expect(showerSetup(shower(48, 'hinged')).top).toBe(75);
    expect(showerSetup(shower(48, 'hinged', { glassTop: 78 })).top).toBe(78);
  });

  it('door + pony glass: the door in the opening, the pony gets the shower’s glass at its top', () => {
    const doc = createJob();
    const room = ensureRoom(doc);
    room.ceilingHeight = 96;
    makeRectangle(doc, room.id, 101.5, 46.5);
    const w0 = roomWalls(doc, room.id);
    const r = addPartition(doc, w0[0]!.id, 63.5, 24) as { walls: ReturnType<typeof roomWalls> };
    const p = findPartition(doc, r.walls[0]!.id)!;
    setPartition(doc, p, 63.5, 24, 4.5, 48, { cap: 'stone', glassTop: 80 });
    // On the end wall beside the back wall's short part: the pony stands across its front, 33 1/2″ out.
    const ws = roomWalls(doc, room.id);
    const k = ws.findIndex((w) => w.id === p.rightBack.id);
    const end = [ws[(k + 1) % ws.length]!, ws[(k - 1 + ws.length) % ws.length]!].find((w) => Math.abs(w.length - 46.5) < 0.1)!;
    const sh = newPlanItem('shower', end.id, 'new');
    sh.position = 0;
    sh.width = 46.5;
    sh.depth = p.rightBack.length;
    sh.props.glass = 'hinged';
    doc.items.push(sh);
    const P = findPartition(doc, r.walls[0]!.id)!;
    expect(partitionShower(doc, P)?.id).toBe(sh.id);
    // The shower decides: no pony glass unless it picked it (the partition's own 80″ is set aside).
    expect(ponyTopOf(doc, P)!.glassTop).toBeNull();
    sh.props.glass = 'pony';
    sh.props.glassTop = 76;
    expect(fitCurb(doc, sh)).toBe(true);
    expect(ponyTopOf(doc, P)!.glassTop).toBe(76);
    // The door fills the opening the pony leaves (under 36″), no panel.
    const g = showerSetup(sh);
    expect(g.door).toBe(g.w);
    expect(g.panel).toBe(0);
    expect(g.w).toBeLessThan(36);
  });
});
