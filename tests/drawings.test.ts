import { describe, expect, it } from 'vitest';
import { fitSheet, viewBoxOf } from '../src/drawings/sheets';

describe('drawings on 8½×11', () => {
  it('reads a drawing’s size from its viewBox', () => {
    expect(viewBoxOf('<svg viewBox="-10 -5 120.5 80">')).toEqual([-10, -5, 120.5, 80]);
  });
  it('picks the biggest standard scale that fits, and turns the page to allow it', () => {
    // A 5′ × 8′ bathroom with its dimension strings: about 110″ × 80″.
    const f = fitSheet(110, 80);
    expect(f.label).toBe('¾″ = 1′-0″');
    expect(f.orientation).toBe('landscape');
    expect(f.w).toBeCloseTo(6.875);
    // A wall elevation, taller than wide, goes portrait.
    const e = fitSheet(70, 120);
    expect(e.orientation).toBe('portrait');
    expect(e.perFoot).toBe(0.75);
    // A big room drops to a smaller scale.
    expect(fitSheet(200, 160).label).toBe('⅜″ = 1′-0″');
  });
});

import { createJob } from '../src/data/model';
import { jobSheets } from '../src/drawings/sheets';
import { ensureRoom, makeRectangle, roomWalls } from '../src/plan/room';
import { newPlanItem } from '../src/plan/items';
import { addVanity } from '../src/vanity/bind';
import { newAccessory } from '../src/vanity/wallItems';

describe('a job’s sheets', () => {
  it('has the plan, existing and demo, and an elevation for the vanity wall', () => {
    const doc = createJob({ name: 'Smith Bath' });
    expect(jobSheets(doc)).toEqual([]);
    const room = ensureRoom(doc);
    makeRectangle(doc, room.id, 60, 96);
    const w = roomWalls(doc, room.id)[1]!;
    const t = newPlanItem('toilet', w.id, 'existing');
    t.position = 60;
    doc.items.push(t);
    addVanity(doc, w);
    doc.items.push(newAccessory('towelBar', w.id, w.length));
    const sheets = jobSheets(doc);
    expect(sheets.map((s) => s.code)).toEqual(['P-1', 'P-2', 'E-1']);
    expect(sheets[2]!.title).toBe('Wall 2 · Vanity wall');
    expect(sheets[2]!.svg).toContain('class="wi'); // the towel bar is on it
    for (const s of sheets) expect(s.svg.startsWith('<svg')).toBe(true);
  });
});
