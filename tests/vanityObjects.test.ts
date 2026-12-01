import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { hitTest } from '../src/vanity/objects';
import { DEF, type VanityD } from '../src/vanity/settings';
import { checks, solve } from '../src/vanity/solve';

const scenarios = (JSON.parse(readFileSync('tests/fixtures/vanity-scenarios.json', 'utf8')) as { scenarios: { name: string; state: VanityD }[] }).scenarios;
const D0 = (): VanityD => ({ ...DEF, ...scenarios[0]!.state });

describe('vanity wall: tap to change', () => {
  it('finds what was tapped on the drawing', () => {
    const D = D0();
    const R = solve(D);
    const m = R.mirs[0]!;
    expect(hitTest(D, R, m.c, (m.b + m.t) / 2)).toBe('mirror');
    const l = R.lights[0]!;
    expect(hitTest(D, R, l.c, l.box)).toBe('light');
    expect(hitTest(D, R, R.x0 + 2, R.counter / 2)).toBe('vanity');
    expect(hitTest(D, R, R.cls[0]!, R.counter + 3)).toBe('faucet');
    // The drain inside the vanity is the drain, not the vanity.
    expect(hitTest(D, R, R.cls[0]!, Number(D.drain))).toBe('plumb');
    // Empty wall up high: nothing.
    expect(hitTest(D, R, 1, R.H - 1)).toBeNull();
  });
});

describe('vanity wall: light set by its box height (owner, Dec 1)', () => {
  it('puts the box at the height given, not the gap above the mirror', () => {
    const D = D0();
    const before = solve(D).lights[0]!;
    D.lset = 'aff';
    D.laff = '84';
    const l = solve(D).lights[0]!;
    expect(l.box).toBe(84);
    expect(l.b).toBe(84 - l.h / 2);
    expect(before.box).not.toBe(84);
  });
  it('flags a bar set down onto the mirror, with a fix that raises it', () => {
    const D = D0();
    const R0 = solve(D);
    D.lset = 'aff';
    D.laff = String(R0.mirs[0]!.t);
    const ck = checks(D, solve(D));
    const c = ck.find((x) => x[1].startsWith('Light bar bottom'));
    expect(c?.[0]).toBe('bad');
    c![2]![0]![1](D);
    expect(checks(D, solve(D)).some((x) => x[1].startsWith('Light bar bottom'))).toBe(false);
  });
});
