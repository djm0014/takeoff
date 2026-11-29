import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { countTiles, tilesNeeded } from '../src/tile/count';
import { drawTile } from '../src/tile/draw';
import { fromSaved } from '../src/tile/settings';
import { layout, NO_ADJ } from '../src/tile/solve';

const data = JSON.parse(readFileSync(new URL('./fixtures/niche-scenarios.json', import.meta.url), 'utf8')) as {
  scenarios: { name: string; S: Record<string, unknown>; IN?: Record<string, unknown>; optIdx?: number }[];
};

describe('tile count follows the drawing', () => {
  for (const sc of data.scenarios) {
    it(sc.name, () => {
      const S = fromSaved({ ...sc.S, ...(sc.IN ?? {}) });
      const L = layout(S, sc.optIdx ?? 0, NO_ADJ);
      if (!L) return;
      const c = countTiles(L.S, L.r);
      // Every field piece the drawing draws is counted (the drawing paints the niche over the ones behind it).
      const svg = drawTile(L.S, L.r).h;
      const drawnField = (svg.match(/<rect class="p-(full|ok|warn|bad|notch)"/g) ?? []).length;
      expect(c.drawn).toBe(drawnField);
      const n = tilesNeeded(c, L.S.tileW, L.S.tileH);
      // Never fewer tiles than the area needs, never more than one per piece.
      const tileArea = L.S.tileW * L.S.tileH;
      expect(n.tiles).toBeGreaterThanOrEqual(Math.floor(c.area / tileArea));
      expect(n.tiles).toBeLessThanOrEqual(c.full + c.cuts.length + c.strips.length);
    });
  }
});
