import { describe, expect, it } from 'vitest';
import { LIBRARY, libraryOf, libraryView } from '../src/plan/library';
import { parseRoute } from '../src/router';

describe('object library (owner, Dec 18)', () => {
  it('every thing on the plan has an entry with standard numbers and all three views', () => {
    expect(LIBRARY.map((e) => e.type)).toEqual(['toilet', 'vanity', 'tub', 'shower', 'mirror', 'medicine-cabinet', 'door', 'window']);
    for (const e of LIBRARY) {
      expect(e.sizes.length).toBeGreaterThan(0);
      for (const v of ['top', 'front', 'side'] as const) {
        const svg = libraryView(e, v);
        expect(svg).toMatch(/^<svg class="lib-svg" viewBox="[-\d. ]+"/);
        expect(svg).not.toContain('NaN');
        expect(svg).toContain('class="lb');
      }
    }
  });

  it('drawn from its own numbers: a 48″ vanity gets two doors across 48″', () => {
    const v = libraryOf('vanity')!;
    const it = v.sample();
    it.width = 48;
    const front = v.front(it);
    expect(front).toContain('width="49"'); // the top: 48″ plus 1/2″ past each side
    expect(front).toContain('M24 -4V');
  });

  it('Settings → Objects', () => {
    expect(parseRoute('#/settings/objects')).toEqual({ name: 'settings', page: 'objects' });
  });
});
