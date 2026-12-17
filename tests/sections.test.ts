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
    const x = (svg: string) => Number(/class="sc-fx" x="([\d.-]+)"/.exec(svg)![1]);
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
    expect(secs.map((s) => [s.code, s.title])).toEqual([
      ['S-1', 'Section A–A'],
      ['S-2', 'Section B–B'],
    ]);
    expect(new Set(secs.map(sheetKey)).size).toBe(2);
  });
});
