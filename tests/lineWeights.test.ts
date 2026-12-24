import { describe, expect, it } from 'vitest';
import { cleanWeights, mmToPx, STANDARD, stepPen, weightVars } from '../src/settings/lineWeights';
import { pensPage, sampleBath, testPages } from '../src/drawings/testSheet';
import { jobSheets } from '../src/drawings/sheets';
import { pageSvg } from '../src/drawings/page';

describe('line weights (owner, Dec 11)', () => {
  it('starts on 0.50 / 0.30 / 0.13 mm and steps through the pen sizes', () => {
    expect(STANDARD).toEqual({ heavy: 0.5, medium: 0.3, light: 0.13 });
    expect(stepPen(0.5, 1)).toBe(0.7);
    expect(stepPen(0.13, -1)).toBe(0.09);
    expect(stepPen(0.09, -1)).toBe(0.09);
    expect(stepPen(1.0, 1)).toBe(1.0);
  });

  it('reads back only real pen sizes', () => {
    expect(cleanWeights({ heavy: 0.7, medium: 2, light: 'x' })).toEqual({ heavy: 0.7, medium: 0.3, light: 0.13 });
    expect(cleanWeights(null)).toEqual(STANDARD);
  });

  it('puts the weights on the page in page units (96 to the inch)', () => {
    expect(mmToPx(25.4)).toBe(96);
    expect(weightVars(STANDARD)).toBe('--lw-h:1.89px;--lw-m:1.134px;--lw-l:0.491px');
    const doc = sampleBath();
    const s = jobSheets(doc)[0]!;
    expect(pageSvg(doc, s, 0, 1, '', new Date(), [], () => '', { weights: { heavy: 0.7, medium: 0.3, light: 0.13 } })).toContain('style="--lw-h:2.646px;');
  });

  it('draws the walls’ faces as a line for paper', () => {
    const doc = sampleBath();
    expect(jobSheets(doc)[0]!.svg).toContain('class="wall-edge"');
  });

  it('makes a test sheet: the pens, the sample plan and the vanity wall', () => {
    const pages = testPages(STANDARD);
    expect(pages.length).toBe(3);
    expect(pensPage(STANDARD)).toContain('HEAVY · 0.50 mm');
    expect(pages[1]).toContain('P-1  FLOOR PLAN');
    expect(pages[2]).toContain('VANITY WALL · DESIGN');
  });
});
