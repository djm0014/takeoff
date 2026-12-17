import { describe, expect, it } from 'vitest';
import { drawElevation } from '../src/vanity/draw';
import { DEF, type VanityD } from '../src/vanity/settings';
import { solve } from '../src/vanity/solve';

// Owner, Dec 5: Dims off until turned on, heights up the left, dashed lines to each
// thing, MEP split as the floor plan's, no tank top.
const D: VanityD = { ...DEF, wc: 'keep', rec: 'R' } as VanityD;
const R = solve(D);
const labels = (svg: string) => [...svg.matchAll(/<tspan class="dl">([^<]+)<\/tspan>/g)].map((m) => m[1]);

describe('vanity elevation dims and MEP', () => {
  it('Dims off: no dimensions or heights', () => {
    const s = drawElevation(D, R, 'elev', { dims: false, mep: 'none' });
    expect(s).not.toContain('class="dt"');
    expect(labels(s)).toEqual([]);
  });
  it('MEP off: the fixtures’ heights on the left, no rough-in, no tank top', () => {
    const s = drawElevation(D, R, 'elev', { dims: true, mep: 'none' });
    const l = labels(s);
    expect(l).toContain('Counter');
    expect(l).toContain('Ceiling');
    expect(l).not.toContain('Drain');
    expect(l).not.toContain('Tank top');
    expect(s).not.toContain('class="mk"');
    expect(s).toMatch(/text-anchor="end"/);
  });
  it('plumbing: only plumbing heights, points drawn, the rest light', () => {
    const s = drawElevation(D, R, 'elev', { dims: true, mep: 'plumbing' });
    const l = labels(s);
    expect(l).toEqual(expect.arrayContaining(['Drain', 'Supply']));
    expect(l).not.toContain('Counter');
    expect(l).not.toContain('Vanity outlet');
    expect(s).toContain('mep-on mep-plumbing');
    expect(s).toContain('class="mk"');
  });
  it('electrical: outlets and wall points, not plumbing', () => {
    const s = drawElevation(D, R, 'elev', { dims: true, mep: 'electrical', pts: [{ label: 'Switch', x: 10, aff: 48, trade: 'electrical' }] });
    const l = labels(s);
    expect(l).toEqual(expect.arrayContaining(['Vanity outlet', 'Switch']));
    expect(l).not.toContain('Drain');
  });
  it('Lines: dashed lines only when asked', () => {
    expect(drawElevation(D, R, 'elev', { dims: true, mep: 'none', lines: true })).toContain('class="lead"');
    expect(drawElevation(D, R, 'elev', { dims: true, mep: 'none', lines: false })).not.toContain('class="lead"');
  });
  it('sheets (defaults): everything dimensioned', () => {
    const l = labels(drawElevation(D, R, 'elev'));
    expect(l).toEqual(expect.arrayContaining(['Counter', 'Drain', 'Vanity outlet']));
  });
  it('compact (phone): numbers up the left, names on the dashed lines, none without Lines', () => {
    const on = drawElevation(D, R, 'elev', { dims: true, mep: 'none', lines: true, compact: true });
    expect(labels(on)).toEqual([]);
    expect(on).toMatch(/class="dl hn"[^>]*>Counter</);
    const off = drawElevation(D, R, 'elev', { dims: true, mep: 'none', lines: false, compact: true });
    expect(off).not.toContain('class="dl hn"');
    // narrower than the sheet's column
    const w = (svg: string) => Number(/viewBox="\S+ \S+ (\S+)/.exec(svg)![1]);
    expect(w(on)).toBeLessThan(w(drawElevation(D, R, 'elev', { dims: true, mep: 'none' })));
  });
});

describe('vanity builder from the object library (owner, Dec 18)', () => {
  it('the vanity, toilet and mirror come from the library; the faucet is rectangular, 1″ thick', () => {
    const s = drawElevation(D, R, 'elev', { dims: false, mep: 'none' });
    // Library shapes, set on the wall's floor.
    expect(s).toContain(`<g transform="translate(0 ${R.H})">`);
    // The faucet: a closed outline (post, arm, spout down), not the old curved one.
    expect(s).toMatch(/<path class="ob" d="M[\d. -]+(L[\d. -]+){7}Z"\/>/);
    expect(s).not.toContain('Q');
  });
});
