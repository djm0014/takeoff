/**
 * Owner, Dec 19: the medicine cabinet's rough opening kept its look with MEP on; the vanity layout's medicine cabinet
 * shows on the wall past a section cut; the centerlines stay in sight over a bulkhead.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { createJob } from '../src/data/model';
import { bulkheadLayer, centerlinesOf } from '../src/plan/elevation';
import { newPlanItem } from '../src/plan/items';
import { ensureRoom, makeRectangle, roomWalls } from '../src/plan/room';
import { addSection, drawSection, vanityMirrors } from '../src/plan/sections';
import { addVanity, readVanity, writeVanity } from '../src/vanity/bind';
import { drawElevation } from '../src/vanity/draw';
import { solve } from '../src/vanity/solve';

/** 8′ × 5′ bath, a new vanity with a recessed medicine cabinet on wall 1, a bulkhead along wall 1. */
function bath(mir = 'rec') {
  const doc = createJob();
  const room = ensureRoom(doc);
  room.ceilingHeight = 84.5;
  makeRectangle(doc, room.id, 96, 60);
  const w = roomWalls(doc, room.id);
  addVanity(doc, w[0]!);
  writeVanity(doc, w[0]!.id, { ...readVanity(doc, w[0]!.id), mir });
  return { doc, w };
}

describe('vanity wall extras (owner, Dec 19)', () => {
  it('the rough opening keeps its own look with MEP on', () => {
    const css = readFileSync('src/styles/app.css', 'utf8');
    const mepRules = css.split('\n').filter((l) => l.includes('.mep-on') && l.includes('stroke: var(--mepc)'));
    expect(mepRules.length).toBeGreaterThan(0);
    for (const l of mepRules) expect(l).not.toMatch(/\.ro\b/);
  });

  it('the vanity layout’s medicine cabinet shows on the wall past a section cut', () => {
    const { doc, w } = bath();
    expect(vanityMirrors(doc, w[0]!, 84.5)).toContain('<g transform');
    // Cut off wall 2 looking at wall 1 (the vanity wall) past the cut.
    const cut = addSection(doc, w[1]!.id, 30);
    const withCab = drawSection(doc, cut, true)!.svg;
    const none = bath('none');
    const without = drawSection(none.doc, addSection(none.doc, none.w[1]!.id, 30), true)!.svg;
    expect(withCab.length).toBeGreaterThan(without.length);
  });

  it('a mirror already on the plan’s wall isn’t drawn twice', () => {
    const { doc, w } = bath();
    const m = newPlanItem('medicine-cabinet', w[0]!.id, 'new');
    doc.items.push(m);
    expect(vanityMirrors(doc, w[0]!, 84.5)).toBe('');
  });

  it('the centerlines are drawn again over a bulkhead', () => {
    const { doc, w } = bath();
    const b = newPlanItem('bulkhead', w[0]!.id, 'new');
    b.elevation = 76;
    doc.items.push(b);
    const D = readVanity(doc, w[0]!.id);
    const R = solve(D);
    const base = drawElevation(D, R, 'elev', { dims: false, mep: 'none' });
    const cls = centerlinesOf(base);
    expect(cls).toContain('class="cl"');
    expect(cls).toContain('>CL<');
    const layer = bulkheadLayer(doc, w[0]!, R.H, 4, true, false, base);
    // The bulkhead first, the centerlines after it (on top).
    expect(layer.indexOf('class="cl"')).toBeGreaterThan(0);
    expect(layer.endsWith(cls)).toBe(true);
    // No bulkhead: nothing added.
    const plain = bath();
    expect(bulkheadLayer(plain.doc, plain.w[0]!, R.H, 4, true, false, base)).toBe('');
  });
});
