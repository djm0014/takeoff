import { describe, expect, it } from 'vitest';
import { newPlanItem, outline, span, topOverhang, NUMBER_FIELDS } from '../src/plan/items';

describe('vanity top overhang (owner, Dec 11)', () => {
  it('starts at 1/2″ each side and 1″ in front of a measured cabinet', () => {
    const v = newPlanItem('vanity', 'w1', 'existing');
    v.position = 10;
    v.width = 30;
    v.depth = 21;
    expect(topOverhang(v)).toEqual({ side: 0.5, front: 1 });
    expect(span(v)).toEqual([10, 40, 0, 21]);
    expect(outline(v)).toEqual([9.5, 40.5, 0, 22]);
  });

  it('is set in the vanity sheet; 0 means flush', () => {
    const v = newPlanItem('vanity', 'w1', 'existing');
    const f = (k: string) => NUMBER_FIELDS.vanity.find((x) => x.key === k)!;
    f('topSide').set(v, 0);
    f('topFront').set(v, 1.5);
    expect(outline(v)).toEqual([v.position, v.position + v.width, 0, v.depth + 1.5]);
  });

  it('only a vanity has one', () => {
    const t = newPlanItem('toilet', 'w1', 'existing');
    expect(outline(t)).toEqual(span(t));
  });
});

describe('vanity top at a corner (owner, Dec 11: "the top now moves into the wall")', () => {
  it('stops at the end of its wall when the cabinet is tight to the corner', () => {
    const v = newPlanItem('vanity', 'w1', 'existing');
    v.position = 0;
    v.width = 30;
    v.depth = 21;
    expect(outline(v, 60)).toEqual([0, 30.5, 0, 22]);
    v.position = 30;
    expect(outline(v, 60)).toEqual([29.5, 60, 0, 22]);
  });
});
