import { describe, expect, it } from 'vitest';
import { createJob } from '../src/data/model';
import { drawExisting } from '../src/plan/elevation';
import { newPlanItem } from '../src/plan/items';
import { mepHas, mepTrades, newPoint } from '../src/plan/points';
import { ensureRoom, makeRectangle, roomWalls } from '../src/plan/room';

describe('MEP trades as switches (owner, Dec 24: "each trade is an on off switch")', () => {
  it('reads all, none, one trade or several', () => {
    expect(mepHas('all', 'plumbing')).toBe(true);
    expect(mepHas('none', 'plumbing')).toBe(false);
    expect(mepHas(['electrical', 'plumbing'], 'plumbing')).toBe(true);
    expect(mepHas(['electrical'], 'plumbing')).toBe(false);
    expect(mepTrades('all')).toBeNull();
    expect(mepTrades([])).toBeNull();
    expect(mepTrades('plumbing')).toEqual(['plumbing']);
  });

  it('a wall draws every trade switched on; one trade draws as before; plumb lines with Dims', () => {
    const doc = createJob();
    const room = ensureRoom(doc);
    room.ceilingHeight = 96;
    makeRectangle(doc, room.id, 120, 96);
    const w = roomWalls(doc, room.id)[0]!;
    doc.items.push(newPoint('outlet', w.id, 'existing', 20, 42), newPoint('sinkDrain', w.id, 'new', 48, 18));
    const one = drawExisting(doc, w, 96, { tap: true, mep: 'plumbing', design: true }).svg;
    expect(drawExisting(doc, w, 96, { tap: true, mep: ['plumbing'], design: true }).svg).toBe(one);
    const both = drawExisting(doc, w, 96, { tap: true, mep: ['electrical', 'plumbing'], design: true }).svg;
    expect(both).toContain('ex-pp');
    expect(both).toContain('ex-pe');
    expect(one).not.toContain('ex-pe');
    const v = newPlanItem('vanity', w.id, 'existing');
    v.position = 40;
    v.width = 30;
    doc.items.push(v);
    const dims = (plumbLines: boolean) => drawExisting(doc, w, 96, { tap: true, mep: 'none', dims: true, plumbLines }).svg;
    expect(dims(false)).not.toContain('ex-plumb');
    expect(dims(true)).toContain('ex-plumb');
  });
});
