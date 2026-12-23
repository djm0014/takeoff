import { describe, expect, it } from 'vitest';
import { createJob } from '../src/data/model';
import { ensureRoom, makeRectangle, roomWalls } from '../src/plan/room';
import { newPlanItem } from '../src/plan/items';
import { drawVanityZone, vanityZone, ZONE_REACH } from '../src/plan/vanityZone';

/** 10′ × 8′ bath: wall 1 is 120″; a 36″ vanity on it, new. */
function bath(at: number) {
  const doc = createJob();
  const room = ensureRoom(doc);
  room.ceilingHeight = 96;
  makeRectangle(doc, room.id, 120, 96);
  const w = roomWalls(doc, room.id);
  const v = newPlanItem('vanity', w[0]!.id, 'new');
  v.position = at;
  v.width = 36;
  doc.items.push(v);
  return { doc, w, v };
}

describe('the vanity zone (owner, Dec 22: "detail should go to the nearest object ... 24" if no object")', () => {
  it('reaches 24″ past the vanity and what goes with it when nothing is closer', () => {
    const { doc, w } = bath(42);
    const z = vanityZone(doc, w[0]!)!;
    expect(z.left.what).toBe('');
    expect(z.right.what).toBe('');
    expect(z.a - z.left.at).toBeCloseTo(ZONE_REACH);
    expect(z.right.at - z.b).toBeCloseTo(ZONE_REACH);
    // The group can be wider than the cabinet (top, sconces), never narrower.
    expect(z.a).toBeLessThanOrEqual(42);
    expect(z.b).toBeGreaterThanOrEqual(78);
  });

  it('stops at the corner, and at a toilet, within 24″', () => {
    const { doc, w } = bath(6);
    const t = newPlanItem('toilet', w[0]!.id, 'new');
    t.position = 60;
    doc.items.push(t);
    const z = vanityZone(doc, w[0]!)!;
    expect(z.left).toEqual({ at: 0, what: 'Corner' });
    expect(z.right.what).toBe('Toilet');
    expect(z.right.at).toBeCloseTo(t.position);
    // A little of the toilet shows past the zone, cut off.
    expect(z.to).toBeGreaterThan(z.right.at);
  });

  it('a toilet farther than 24″ off: 24″ past, the toilet left out', () => {
    const { doc, w } = bath(6);
    const t = newPlanItem('toilet', w[0]!.id, 'new');
    t.position = 90;
    doc.items.push(t);
    const z = vanityZone(doc, w[0]!)!;
    expect(z.right.what).toBe('');
    expect(z.to).toBeCloseTo(z.right.at);
  });

  it('a door cut by the break line: no name, and the wall past the break line hidden behind the heights column', () => {
    // Owner, Dec 22 (screenshot): "the objects that the cutoff line goes through still show".
    const { doc, w } = bath(50);
    const d0 = newPlanItem('door', w[0]!.id, 'existing');
    d0.position = 4;
    doc.items.push(d0);
    const z = vanityZone(doc, w[0]!)!;
    expect(z.from).toBeGreaterThan(d0.position);
    const d = drawVanityZone(doc, w[0]!, 96, { tap: true, dims: true })!;
    expect(d.svg).not.toContain('>Door ');
    // The zone clips to its own stretch of wall; the heights column draws on its own, unclipped.
    const clip = d.svg.match(/<clipPath id="dzClip">(.*?)<\/clipPath>/)![1]!;
    expect(clip.match(/<rect/g)!.length).toBe(1);
    expect(Number(clip.match(/x="([-\d.]+)"/)![1])).toBeCloseTo(z.from, 1);
    expect(d.svg).toMatch(/<\/g><g class="dz-col">/);
  });

  it('draws the zone with its dimensions; a wall without a vanity has none', () => {
    const { doc, w } = bath(42);
    const d = drawVanityZone(doc, w[0]!, 96)!;
    // The wall views' Dims (owner, Dec 22): heights named up the left, dashed lines to them, the string along the floor.
    expect(d.svg).toContain('class="ex-dim"');
    expect(d.svg).toContain('class="ex-lead"');
    expect(d.svg).toContain('>Faucet top<');
    expect(d.svg).toContain('>Ceiling<');
    expect(drawVanityZone(doc, w[0]!, 96, { lines: false })!.svg).not.toContain('class="ex-lead"');
    // The frame fits what's drawn (owner, Dec 22: "the default size isn't maxed out"): little room above and below
    // the 96″ wall, the strings tight under the floor, no words at the ends.
    const vh = Number(d.vb.split(' ')[3]);
    expect(vh).toBeLessThan(96 * 1.2);
    expect(d.svg).not.toContain('>Corner<');
    expect(vanityZone(doc, w[1]!)).toBeNull();
  });
});
