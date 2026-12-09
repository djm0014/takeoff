import { describe, expect, it } from 'vitest';
import { createJob } from '../src/data/model';
import { newPlanItem } from '../src/plan/items';
import { ensureRoom, makeRectangle, roomWalls } from '../src/plan/room';
import { autoWallName, wallName } from '../src/plan/wallNames';

function job() {
  const doc = createJob({ name: 't' });
  const r = ensureRoom(doc);
  makeRectangle(doc, r.id, 96, 60);
  return { doc, ws: roomWalls(doc, r.id) };
}

describe('wall names (owner, Dec 9)', () => {
  it('named from what is on it; nothing on it = Wall N', () => {
    const { doc, ws } = job();
    const [w1, w2, w3, w4] = ws as [any, any, any, any];
    doc.items.push(newPlanItem('vanity', w3.id, 'new'), newPlanItem('door', w4.id, 'existing'));
    expect(autoWallName(doc, w3)).toBe('Vanity wall');
    expect(autoWallName(doc, w4)).toBe('Door wall');
    expect(autoWallName(doc, w1)).toBe('Wall 1');
    doc.items.push(newPlanItem('toilet', w3.id, 'existing'));
    expect(autoWallName(doc, w3)).toBe('Vanity and toilet wall');
    expect(autoWallName(doc, w2)).toBe('Wall 2');
  });

  it('a wall-to-wall shower: back wall and both side walls; what comes out does not name it', () => {
    const { doc, ws } = job();
    const [w1, w2, w3, w4] = ws as [any, any, any, any];
    const sh = newPlanItem('shower', w2.id, 'new');
    sh.position = 0;
    sh.width = w2.length;
    doc.items.push(sh);
    expect([w1, w2, w3, w4].map((w) => autoWallName(doc, w))).toEqual(['Shower side wall', 'Shower back wall', 'Shower side wall', 'Wall 4']);
    sh.status = 'remove';
    expect(autoWallName(doc, w2)).toBe('Wall 2');
  });

  it('a tub tight to one corner names that end wall only', () => {
    const { doc, ws } = job();
    const [w1, w2, w3] = ws as [any, any, any];
    const tub = newPlanItem('tub', w1.id, 'new');
    tub.position = 0;
    tub.width = 60;
    doc.items.push(tub);
    expect(autoWallName(doc, w1)).toBe('Tub wall');
    const ends = [ws[1]!, ws[3]!].map((w) => autoWallName(doc, w));
    expect(ends.filter((n) => n === 'Tub end wall')).toHaveLength(1);
    expect(autoWallName(doc, w3)).toBe('Wall 3');
    void w2;
  });

  it('the owner’s name wins; blank goes back to the app’s', () => {
    const { doc, ws } = job();
    const w = ws[0]!;
    w.name = '  Window wall by the closet ';
    expect(wallName(doc, w)).toBe('Window wall by the closet');
    w.name = '';
    expect(wallName(doc, w)).toBe('Wall 1');
  });
});
