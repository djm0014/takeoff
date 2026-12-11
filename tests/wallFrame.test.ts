import { describe, expect, it } from 'vitest';
import { createJob } from '../src/data/model';
import { drawExisting, elevFrame } from '../src/plan/elevation';
import { newPoint } from '../src/plan/points';
import { ensureRoom, makeRectangle, roomWalls } from '../src/plan/room';
import { drawWallFraming } from '../src/plan/wallFraming';
import { fitView } from '../src/screens/wallFit';
import { drawElevation } from '../src/vanity/draw';
import { DEF, type VanityD } from '../src/vanity/settings';
import { solve } from '../src/vanity/solve';

// Design rule 1 (Dec 5): the wall lands in the same spot at the same size in all four views, whatever is on it.
function job() {
  const doc = createJob({ preset: 'comfort' });
  const room = ensureRoom(doc);
  room.ceilingHeight = 96;
  makeRectangle(doc, room.id, 60, 96);
  const wall = roomWalls(doc, room.id)[1]!;
  return { doc, wall };
}

describe('one frame for the four wall views', () => {
  it('Existing, Demo and Framing share the viewBox, Dims and MEP on or off', () => {
    const { doc, wall } = job();
    doc.items.push(newPoint('outlet', wall.id, 'existing', 20, 42), newPoint('sinkDrain', wall.id, 'existing', 48, 18));
    const want = elevFrame(wall.length, 96).vb;
    for (const dims of [false, true])
      for (const mep of ['none', 'plumbing', 'electrical'] as const) {
        expect(drawExisting(doc, wall, 96, { tap: true, dims, mep }).vb).toBe(want);
        expect(drawExisting(doc, wall, 96, { demo: true, tap: true, dims, mep, plates: true }).vb).toBe(want);
      }
    expect(drawWallFraming(doc, wall, 96, true).vb).toBe(want);
  });

  it('Design (the vanity, on screen) uses the same frame', () => {
    const D = { ...DEF, wc: 'keep', rec: 'R' } as VanityD;
    const R = solve(D);
    const want = elevFrame(R.Wd, R.H).vb;
    for (const dims of [false, true]) {
      const svg = drawElevation(D, R, 'elev', { dims, mep: 'none', compact: true });
      const got = /viewBox="([^"]+)"/.exec(svg)![1]!.split(' ').map(Number);
      want.split(' ').map(Number).forEach((v, i) => expect(got[i]).toBeCloseTo(v, 1));
    }
  });

  it('the wall is drawn the same way: its face, the ends as single lines (owner, Dec 11)', () => {
    const { doc, wall } = job();
    for (const svg of [drawExisting(doc, wall, 96, { tap: true }).svg, drawExisting(doc, wall, 96, { demo: true }).svg, drawWallFraming(doc, wall, 96, true).svg]) {
      expect(svg).toContain('class="face"');
      expect(svg).toContain('class="edge"');
      expect(svg).not.toContain('class="side"');
    }
  });

  it('light: Existing draws the fixture, Demo and Framing just the box (design rule 5)', () => {
    const { doc, wall } = job();
    doc.items.push(newPoint('light', wall.id, 'existing', 30, 80));
    expect(drawExisting(doc, wall, 96, { tap: true, mep: 'none' }).svg).toContain('class="ex-ln');
    expect(drawExisting(doc, wall, 96, { demo: true, tap: true, mep: 'none', plates: true }).svg).not.toContain('class="ex-ln');
    // An existing box that stays is not drawn as new framing.
    const fr = drawWallFraming(doc, wall, 96, true).svg;
    expect(fr).toContain('class="fr-dev"');
    expect(fr).not.toContain('fr-dev fr-new');
  });

  it('Demo hides plumbing points until MEP is on', () => {
    const { doc, wall } = job();
    const drain = newPoint('sinkDrain', wall.id, 'existing', 30, 18);
    doc.items.push(drain);
    expect(drawExisting(doc, wall, 96, { demo: true, tap: true, mep: 'none', plates: true }).svg).not.toContain(`data-id="${drain.id}"`);
    expect(drawExisting(doc, wall, 96, { demo: true, tap: true, mep: 'plumbing', plates: true }).svg).toContain(`data-id="${drain.id}"`);
  });

  it('Size in landscape zooms to the wall face and its side walls, inside the shared frame', () => {
    const [x, y, w, hgt] = fitView(57.5, 96);
    const fs = 96 / 26;
    expect(x).toBeLessThanOrEqual(-fs * 0.8);
    expect(x + w).toBeGreaterThanOrEqual(57.5 + fs * 0.8);
    expect(y).toBeLessThan(0);
    expect(y + hgt).toBeGreaterThan(96);
    // Tighter than the frame: the wall comes out bigger.
    const [, , fw, fh] = elevFrame(57.5, 96).vb.split(' ').map(Number);
    expect(hgt).toBeLessThan(fh!);
    expect(w).toBeLessThan(fw!);
  });
});
