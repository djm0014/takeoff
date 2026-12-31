import { describe, expect, it } from 'vitest';
import { createJob } from '../src/data/model';
import { drawExisting } from '../src/plan/elevation';
import { newPlanItem } from '../src/plan/items';
import { mepDims } from '../src/plan/mepDims';
import { defaultPoints, newPoint } from '../src/plan/points';
import { ensureRoom, makeRectangle, roomWalls } from '../src/plan/room';

/** 10′ × 8′ bath: a 30″ vanity at 20″ on wall 1 with its drain and supplies, a toilet at 70″ with its own. */
function bath() {
  const doc = createJob();
  const room = ensureRoom(doc);
  room.ceilingHeight = 96;
  makeRectangle(doc, room.id, 120, 96);
  const w = roomWalls(doc, room.id);
  const v = newPlanItem('vanity', w[0]!.id, 'new');
  v.position = 20;
  v.width = 30;
  const t = newPlanItem('toilet', w[0]!.id, 'new');
  t.position = 70;
  doc.items.push(v, t, ...defaultPoints(doc, v, 'new'), ...defaultPoints(doc, t, 'new'));
  return { doc, w, v, t };
}

describe('MEP dimensions (owner, Dec 24, docs/mep-dimensions.md)', () => {
  it('plumbing: the sink and toilet centerlines from their own tape points, the drain and supplies off them', () => {
    const { doc, w } = bath();
    const d = mepDims(doc, w[0]!, doc.items.filter((i) => i.wallId === w[0]!.id), ['plumbing']);
    // The sink's ℄ at 35″ from the left corner; the toilet's ℄ from the right corner (it's nearer).
    expect(d.chains).toContainEqual(expect.objectContaining({ xs: [0, 35] }));
    expect(d.cls.map((c) => c.label)).toEqual(['℄ sink', '℄ toilet']);
    // The supplies each side of the sink's ℄, the drain on it.
    const off = d.chains.find((c) => c.xs.includes(35) && c.xs.length > 2)!;
    expect(off.xs.length).toBe(3);
    // Drawn where they are (owner, Dec 30): the supplies' run at the supplies' height, the ℄'s tape run above them.
    const sup = d.heights.find((h) => h.label === 'Supply')!.at;
    expect(off.at).toBe(sup);
    expect(d.chains.find((c) => c.xs[0] === 0 && c.xs[1] === 35)!.at).toBe(Math.max(...d.heights.filter((h) => h.x >= 20 && h.x <= 50).map((h) => h.at)) + 6);
    // Heights: only plumbing, short names.
    expect([...new Set(d.heights.map((h) => h.label))].sort()).toEqual(['Drain', 'Supply', 'Toilet supply']);
  });

  it('electrical only: no plumbing; an outlet goes to the nearest corner, casing or side of the vanity', () => {
    const { doc, w } = bath();
    doc.items.push(newPoint('outlet', w[0]!.id, 'new', 56, 42));
    const d = mepDims(doc, w[0]!, doc.items.filter((i) => i.wallId === w[0]!.id), ['electrical']);
    expect(d.heights.map((h) => h.label)).toEqual(['Outlet']);
    expect(d.chains).toEqual([{ xs: [50, 56], at: 42 }]);
    expect(d.cls).toEqual([]);
  });

  it('a detail zoomed past the tape point says it in the centerline’s label', () => {
    const { doc, w } = bath();
    const d = mepDims(doc, w[0]!, doc.items.filter((i) => i.wallId === w[0]!.id), ['plumbing'], 0, 60);
    expect(d.cls[0]!.label).toBe('℄ sink');
    const far = mepDims(doc, w[0]!, doc.items.filter((i) => i.wallId === w[0]!.id), ['plumbing'], 20, 60);
    expect(far.cls[0]!.label).toBe('℄ sink 35″ from left corner');
  });

  it('a shower’s valve centered on it says so; the head is off its centerline', () => {
    const doc = createJob();
    const room = ensureRoom(doc);
    makeRectangle(doc, room.id, 120, 96);
    const w = roomWalls(doc, room.id);
    const sh = newPlanItem('shower', w[0]!.id, 'new');
    sh.position = 0;
    sh.width = 48;
    doc.items.push(sh, ...defaultPoints(doc, sh, 'new'));
    const d = mepDims(doc, w[0]!, doc.items.filter((i) => i.wallId === w[0]!.id), ['plumbing']);
    expect(d.cls[0]!.label).toBe('℄ valve centered on the shower');
    expect(d.chains[0]).toEqual(expect.objectContaining({ xs: [0, 24, 48] }));
    const valve = d.says.find((x) => x.lines[0].startsWith('Shower valve'))!;
    expect(valve.lines[1]).toBe('and centered on the shower');
    expect(d.says.find((x) => x.lines[0].startsWith('Shower head'))!.lines[1]).toBe('and on the valve ℄');
  });

  it('on the wall view: at the things, nothing up the left or under the floor; Tags name them; sheets keep it all', () => {
    const { doc, w } = bath();
    const on = drawExisting(doc, w[0]!, 96, { design: true, dims: true, mep: ['plumbing'] }).svg;
    expect(on).not.toContain('>Ceiling<');
    expect(on).not.toContain('>Vanity top<');
    expect(on).not.toContain('>Supply<');
    expect(on).toContain('ex-mepd');
    expect(on).not.toContain('℄ drain');
    const tagged = drawExisting(doc, w[0]!, 96, { design: true, dims: true, mep: ['plumbing'], mepTags: true }).svg;
    // Tags say it the way a lead would (owner, Dec 31).
    expect(tagged).toContain('ex-tagbox');
    expect(tagged).toMatch(/Supply lines are [\d ⁄/]+″ AFF/);
    expect(tagged).toContain('apart, centered on the sink ℄');
    expect(tagged).toMatch(/Drain is [\d ⁄/]+″ AFF/);
    expect(tagged).toMatch(/Toilet supply is [\d ⁄/]+″ AFF/);
    // The toilet's centerline and flange in one box (owner, Dec 31).
    expect(tagged).toContain('Toilet centerline is 40″ from the right corner');
    expect(tagged).toContain('and 12″ off the wall');
    expect(tagged).not.toContain('Toilet flange');
    expect(tagged).not.toContain('Toilet ℄ is');
    expect(tagged).toMatch(/Sink ℄ is [\d ⁄/]+″/); // the centerline's own tag
    const sheet = drawExisting(doc, w[0]!, 96, { design: true, dims: true }).svg;
    expect(sheet).toContain('>Ceiling<');
  });

  it('tags stay inside a narrow detail, past its cutoff a little, and wrap their words (owner, Dec 31)', () => {
    const { doc, w } = bath();
    const d = drawExisting(doc, w[0]!, 96, { design: true, dims: true, mep: ['plumbing'], mepTags: true, zone: { from: 22, to: 48, heights: [], stops: [22, 48] } });
    const [vx, , vw] = d.vb.split(' ').map(Number) as [number, number, number];
    const boxes = [...d.svg.matchAll(/class="ex-tagbox" x="([\d.-]+)" y="[\d.-]+" width="([\d.]+)"/g)].map((m) => [Number(m[1]), Number(m[2])] as const);
    expect(boxes.length).toBeGreaterThan(0);
    for (const [x, bw] of boxes) {
      expect(x).toBeGreaterThanOrEqual(vx - 0.01);
      expect(x + bw).toBeLessThanOrEqual(vx + vw + 0.01);
    }
    // "and 8″ apart, centered on the sink ℄" is too long for 26″: on two lines.
    expect(d.svg).not.toContain('>and 8″ apart, centered on the sink ℄<');
    expect(d.svg).toContain('>and 8″ apart,<');
    expect(d.svg).not.toMatch(/>℄</); // never alone on a line
  });
});
