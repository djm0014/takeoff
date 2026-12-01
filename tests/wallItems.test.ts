import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DEF, type VanityD } from '../src/vanity/settings';
import { solve } from '../src/vanity/solve';
import { aff, centerX, midway, newAccessory, newWallPoint, refsFor, setCenterX, wallItemRows } from '../src/vanity/wallItems';

const scenarios = (JSON.parse(readFileSync('tests/fixtures/vanity-scenarios.json', 'utf8')) as { scenarios: { state: VanityD }[] }).scenarios;

describe('wall items on the elevation', () => {
  it('start in the middle of the wall at their usual height', () => {
    const bar = newAccessory('towelBar', 'w1', 60);
    expect(centerX(bar)).toBe(30);
    expect(aff(bar)).toBe(48);
    const sw = newWallPoint('switch', 'w1', 60);
    expect(sw.type).toBe('point');
    expect(centerX(sw)).toBe(30);
    expect(aff(sw)).toBe(48);
    setCenterX(bar, 20);
    expect(bar.position).toBe(8);
  });

  it('can be centered between two lines on the wall', () => {
    const D: VanityD = { ...DEF, ...scenarios[0]!.state };
    const R = solve(D);
    const bar = newAccessory('towelBar', 'w1', R.Wd);
    const { up, side } = refsFor(D, R, [bar], 'mirror');
    // The mirror itself isn't a line to center it on; the light box and the counter are.
    expect(up.some((r) => r.key === 'mirB')).toBe(false);
    const light = up.find((r) => r.key === 'light')!;
    const counter = up.find((r) => r.key === 'counter')!;
    expect(midway(light.at, counter.at)).toBe(Math.round(((light.at + counter.at) / 2) * 16) / 16);
    expect(side[0]!.key).toBe('left');
    expect(side[side.length - 1]!.key).toBe('right');
    expect(side.some((r) => r.key === `i:${bar.id}`)).toBe(true);
  });

  it('go in the rough-in schedule, a grab bar with its blocking', () => {
    const gb = newAccessory('grabBar', 'w1', 60);
    const rows = wallItemRows([gb, newWallPoint('outlet', 'w1', 60)]);
    expect(rows[0]).toEqual(['Grab bar, 36″', '30″', '34″']);
    expect(rows[1]![0]).toBe('Blocking for grab bar');
    expect(rows[2]).toEqual(['Outlet', '30″', '42″']);
  });
});
