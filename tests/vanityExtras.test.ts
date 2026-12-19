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
import { addSection, drawSection } from '../src/plan/sections';
import { vanityExtras } from '../src/vanity/extras';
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
    expect(vanityExtras(doc, w[0]!).map((i) => i.type)).toContain('medicine-cabinet');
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
    expect(vanityExtras(doc, w[0]!).some((i) => i.type === 'mirror' || i.type === 'medicine-cabinet')).toBe(false);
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

describe('everything the vanity builder adds, in the library, elevations and sections (owner, Dec 19)', () => {
  it('the library has the vanity builder’s pedestal sink, light bar, sconce and built-in cabinet', async () => {
    const { libraryOf } = await import('../src/plan/library');
    for (const t of ['pedestal-sink', 'vanity-light', 'sconce', 'storage-cabinet']) {
      const e = libraryOf(t)!;
      expect(e.from).toBe('vanity');
      for (const v of ['top', 'front', 'side'] as const) expect(e[v](e.sample())).toContain('class="lb');
    }
  });

  it('the plan’s vanity keeps the vanity builder’s look: a pedestal draws as one, vessels and wall faucets too', async () => {
    const { libraryOf } = await import('../src/plan/library');
    const { doc, w } = bath();
    writeVanity(doc, w[0]!.id, { ...readVanity(doc, w[0]!.id), sink: 'ped', fau: 'wall' });
    const v = doc.items.find((i) => i.type === 'vanity')!;
    expect(v.props.sink).toBe('ped');
    expect(v.props.faucetWall).toBe(true);
    const lib = libraryOf('vanity')!;
    expect(lib.front(v)).toBe(libraryOf('pedestal-sink')!.front(v));
    expect(lib.side(v)).toBe(libraryOf('pedestal-sink')!.side(v));
    // Two vessels: a bowl on the top and a faucet at each sink.
    writeVanity(doc, w[0]!.id, { ...readVanity(doc, w[0]!.id), sink: 'vessel', fau: 'deck', sinks: '2', vw: '60' });
    expect(v.props.sinkAt).toHaveLength(2);
    expect((lib.top(v).match(/<ellipse/g) ?? []).length).toBe(2);
  });

  it('older jobs get the look filled in from their vanity layout', async () => {
    const { syncVanityLooks } = await import('../src/vanity/extras');
    const { doc, w } = bath();
    writeVanity(doc, w[0]!.id, { ...readVanity(doc, w[0]!.id), sink: 'ped' });
    const v = doc.items.find((i) => i.type === 'vanity')!;
    delete v.props.sink;
    syncVanityLooks(doc);
    expect(v.props.sink).toBe('ped');
  });

  it('the light bar, sconces and built-in cabinet come along as items', () => {
    const { doc, w } = bath();
    writeVanity(doc, w[0]!.id, { ...readVanity(doc, w[0]!.id), lt: 'sconce', cab: 'yes', cabx: '2' });
    expect(vanityExtras(doc, w[0]!).map((i) => i.type).sort()).toEqual(['medicine-cabinet', 'sconce', 'sconce', 'storage-cabinet']);
    writeVanity(doc, w[0]!.id, { ...readVanity(doc, w[0]!.id), lt: 'bar', cab: 'none' });
    expect(vanityExtras(doc, w[0]!).map((i) => i.type).sort()).toEqual(['medicine-cabinet', 'vanity-light']);
  });

  it('sections show them facing the wall and from the side', () => {
    const { doc, w } = bath();
    writeVanity(doc, w[0]!.id, { ...readVanity(doc, w[0]!.id), lt: 'sconce' });
    const facingSvg = drawSection(doc, addSection(doc, w[1]!.id, 30), true)!.svg;
    const sconceFront = /rx="2.5"/; // the sconce's rounded shade
    expect(facingSvg).toMatch(sconceFront);
    // A cut off the vanity wall, right of the vanity, looking left: the right sconce seen from the side.
    const v = doc.items.find((i) => i.type === 'vanity')!;
    const sideSvg = drawSection(doc, addSection(doc, w[0]!.id, v.position + v.width + 20), true)!.svg;
    expect(sideSvg).toMatch(sconceFront);
  });
});
