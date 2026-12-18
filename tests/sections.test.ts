import { describe, expect, it } from 'vitest';
import { createJob } from '../src/data/model';
import { ensureRoom, geometry, makeRectangle, roomWalls } from '../src/plan/room';
import { newPlanItem } from '../src/plan/items';
import { addSection, cutLine, drawSection, nextSectionName, sectionMarks } from '../src/plan/sections';
import { jobSheets, sheetKey } from '../src/drawings/sheets';

/** 5′ × 8′ bath: wall 1 is 60″, 96″ across to wall 3; 84 1/2″ ceiling. */
function bath() {
  const doc = createJob();
  const room = ensureRoom(doc);
  room.ceilingHeight = 84.5;
  makeRectangle(doc, room.id, 60, 96);
  const w = roomWalls(doc, room.id);
  return { doc, room, w };
}

describe('sections (owner, Dec 17)', () => {
  it('a cut runs square off its wall to the far wall, named A, B…', () => {
    const { doc, room, w } = bath();
    const a = addSection(doc, w[1]!.id, 30);
    expect(a.name).toBe('A');
    expect(nextSectionName(doc)).toBe('B');
    const c = cutLine(geometry(doc, room.id), w, a)!;
    expect(c.length).toBe(60);
    expect(c.far).toBe(3);
    expect(c.farAt).toBeCloseTo(66);
  });

  it('cuts the bulkhead and the vanity it crosses, at their heights', () => {
    const { doc, w } = bath();
    // Vanity on wall 1 from 10 to 40, 21″ deep; a bulkhead along wall 1, 30″ out, bottom 77 1/2″.
    const v = newPlanItem('vanity', w[0]!.id, 'existing');
    v.position = 10;
    v.height = 34;
    const b = newPlanItem('bulkhead', w[0]!.id, 'existing');
    delete b.props.full;
    b.width = 60;
    b.depth = 30;
    b.elevation = 77.5;
    doc.items.push(v, b);
    // Cut off wall 1 at 25″: across the vanity and under the bulkhead.
    const cut = addSection(doc, w[0]!.id, 25);
    const d = drawSection(doc, cut, false)!;
    const bh = d.cuts.find((x) => x.name === 'Bulkhead')!;
    expect([bh.from, bh.to, bh.bottom]).toEqual([0, 30, 77.5]);
    const vn = d.cuts.find((x) => x.name === 'Vanity')!;
    // 21″ deep plus the top's 1″ past the front.
    expect([vn.from, vn.to, vn.top]).toEqual([0, 22, 34]);
    expect(d.svg).toContain('Bulkhead 77 1/2″ AFF');
    expect(d.svg).toContain('77 1/2');
    expect(d.svg).toContain('84 1/2');
    // Off the cut, nothing: a cut at 50″ misses the vanity.
    const miss = drawSection(doc, addSection(doc, w[0]!.id, 50), false)!;
    expect(miss.cuts.map((x) => x.name)).toEqual(['Bulkhead']);
  });

  it('a door it cuts through shows as an opening; new things show in the design only', () => {
    const { doc, w } = bath();
    const door = newPlanItem('door', w[2]!.id, 'existing');
    door.position = 20;
    doc.items.push(door);
    // Wall 3's 20–51.5 is wall 1's 40–8.5 (the far side runs the other way).
    const cut = addSection(doc, w[0]!.id, 30);
    expect(drawSection(doc, cut)!.svg).toContain('>Door<');
    const t = newPlanItem('toilet', w[0]!.id, 'new');
    t.position = 20;
    doc.items.push(t);
    expect(drawSection(doc, cut, false)!.cuts.some((x) => x.name === 'Toilet')).toBe(false);
    expect(drawSection(doc, cut, true)!.cuts.some((x) => x.name === 'Toilet')).toBe(true);
  });

  it('looking the other way flips it', () => {
    const { doc, w } = bath();
    const v = newPlanItem('vanity', w[0]!.id, 'existing');
    v.position = 10;
    doc.items.push(v);
    const cut = addSection(doc, w[0]!.id, 25);
    // Where the vanity's side view is set: mirrored and moved when looking the other way.
    const x = (svg: string) => /<g transform="matrix\(([^)]*)\)"><rect class="sc-fx sc-farfx"/.exec(svg)![1];
    const one = x(drawSection(doc, cut)!.svg);
    cut.look = 'right';
    const two = x(drawSection(doc, cut)!.svg);
    expect(one).not.toBe(two);
  });

  it('on the plan and in the set: the cut line on P-1, a sheet S-1 for each cut', () => {
    const { doc, room, w } = bath();
    addSection(doc, w[1]!.id, 40);
    addSection(doc, w[0]!.id, 20);
    const marks = sectionMarks(geometry(doc, room.id), w, doc.sections!, 4);
    expect(marks.match(/class="sec-t"/g)).toHaveLength(4);
    const sheets = jobSheets(doc);
    expect(sheets.find((s) => s.code === 'P-1')!.svg).toContain('data-sec=');
    const secs = sheets.filter((s) => s.kind === 'section');
    // Each cut as found and as designed (owner, Dec 18).
    expect(secs.map((s) => [s.code, s.title])).toEqual([
      ['S-1', 'A–A · Existing'],
      ['S-2', 'A–A · Design'],
      ['S-3', 'B–B · Existing'],
      ['S-4', 'B–B · Design'],
    ]);
    expect(new Set(secs.map(sheetKey)).size).toBe(4);
  });

  it('owner, Dec 18: cut solid, no hatching; walls floor to ceiling on a 4″ floor; nothing under it', () => {
    const { doc, w } = bath();
    const cut = addSection(doc, w[0]!.id, 25);
    const d = drawSection(doc, cut)!;
    expect(d.svg).not.toContain('Hatch');
    const rects = [...d.svg.matchAll(/<rect class="sc-cut[^"]*" x="([\d.-]+)" y="([\d.-]+)" width="([\d.-]+)" height="([\d.-]+)"/g)].map((m) => m.slice(1).map(Number));
    const H = 84.5;
    // Walls: from the ceiling line (y 0) down to the floor (y H).
    const walls = rects.filter((r) => Math.abs(r[3]! - H) < 0.01);
    expect(walls).toHaveLength(2);
    for (const r of walls) expect(r[1]).toBe(0);
    // The floor: 4″ under the floor line, wall to wall outside; the ceiling 4″ over the ceiling line (Dec 18).
    const slabs = rects.filter((r) => Math.abs(r[3]! - 4) < 0.01).map((r) => r[1]);
    expect(slabs.sort((p, q) => p! - q!)).toEqual([-4, H]);
    // Things it cuts through are drawn like the view past the cut, not heavy (owner, Dec 18).
    expect(d.svg).not.toContain('sc-cutfx');
    // Nothing cut goes deeper than the floor.
    for (const r of rects) expect(r[1]! + r[3]!).toBeLessThanOrEqual(H + 4 + 0.01);
    for (const r of rects) expect(r[1]!).toBeGreaterThanOrEqual(-4 - 0.01);
  });

  it("owner, Dec 18: the view past the cut: the wall you look at with what's on it, and fixtures from the side", () => {
    const { doc, w } = bath();
    // Looking toward wall 1's left corner is looking at wall 4; a toilet on it, a tub on wall 1 past the cut.
    const t = newPlanItem('toilet', w[3]!.id, 'existing');
    t.position = 30;
    const tub = newPlanItem('tub', w[0]!.id, 'existing');
    tub.position = 0;
    tub.width = 20;
    tub.depth = 30;
    doc.items.push(t, tub);
    const cut = addSection(doc, w[0]!.id, 40);
    const d = drawSection(doc, cut)!;
    expect(d.svg).toContain('class="ex-svg sc-beyond"');
    expect(d.svg).toContain('Toilet');
    expect(d.svg).toContain('sc-farfx');
    // Looking the other way, at wall 2: that toilet's wall is behind you.
    cut.look = 'right';
    const back = drawSection(doc, cut)!;
    expect(back.svg).not.toContain('Toilet');
    // As found vs designed: a new vanity on wall 2 shows only in the design.
    const v = newPlanItem('vanity', w[1]!.id, 'new');
    v.position = 30;
    doc.items.push(v);
    expect(drawSection(doc, cut, false)!.svg).not.toContain('Vanity');
    expect(drawSection(doc, cut, true)!.svg).toContain('Vanity');
  });
});

describe('plan clutter (owner, Dec 18)', () => {
  it('a cut line shows just through the wall at each end, 6″ into the room', async () => {
    const { SECTION_STUB } = await import('../src/plan/sections');
    const { doc, room, w } = bath();
    addSection(doc, w[1]!.id, 40);
    const m = sectionMarks(geometry(doc, room.id), w, doc.sections!, 4);
    const d = /class="sec-line" d="([^"]+)"/.exec(m)![1]!;
    // Two pieces, not one line across the room.
    expect(d.match(/M/g)).toHaveLength(2);
    expect(SECTION_STUB).toBe(6);
  });

  it('the bulkhead label goes with the labels on screen; the sheets keep it', async () => {
    const { drawPlan } = await import('../src/plan/draw');
    const { doc, room, w } = bath();
    const b = newPlanItem('bulkhead', w[0]!.id, 'existing');
    b.width = 60;
    doc.items.push(b);
    const g = geometry(doc, room.id);
    const base = { room: g, walls: w, items: doc.items, view: 'existing' as const, zones: [] };
    expect(drawPlan(base)).toContain('bh-lbl');
    expect(drawPlan({ ...base, labels: false })).not.toContain('bh-lbl');
    expect(drawPlan({ ...base, labels: false, bulkheadLabels: true })).toContain('bh-lbl');
  });
});
