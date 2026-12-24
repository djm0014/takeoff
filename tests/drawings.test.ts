import { describe, expect, it } from 'vitest';
import { fitSheet, viewBoxOf } from '../src/drawings/sheets';

describe('drawings on 8½×11', () => {
  it('reads a drawing’s size from its viewBox', () => {
    expect(viewBoxOf('<svg viewBox="-10 -5 120.5 80">')).toEqual([-10, -5, 120.5, 80]);
  });
  it('picks the biggest standard scale that fits, and turns the page to allow it', () => {
    // A 5′ × 8′ bathroom with its dimension strings: about 110″ × 80″.
    const f = fitSheet(110, 80);
    expect(f.label).toBe("¾″ = 1'-0″");
    expect(f.orientation).toBe('landscape');
    expect(f.w).toBeCloseTo(6.875);
    // A wall elevation, taller than wide, goes portrait.
    const e = fitSheet(70, 120);
    expect(e.orientation).toBe('portrait');
    expect(e.perFoot).toBe(0.75);
    // A big room drops to a smaller scale.
    expect(fitSheet(200, 160).label).toBe("⅜″ = 1'-0″");
  });
});

import { createJob } from '../src/data/model';
import { jobSheets } from '../src/drawings/sheets';
import { ensureRoom, makeRectangle, roomWalls } from '../src/plan/room';
import { newPlanItem } from '../src/plan/items';
import { addVanity } from '../src/vanity/bind';
import { newAccessory } from '../src/vanity/wallItems';
import { newPoint } from '../src/plan/points';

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
    doc.items.push(newPoint('flange', w.id, 'existing', 75, 12), newPoint('outlet', w.id, 'new', 30, 42));
    const sheets = jobSheets(doc);
    // Plan, existing and demo, plumbing, electrical, framing; then wall 2 as found (the toilet) and its vanity wall;
    // then the vanity zone as a detail (owner, Dec 24: "the vanity and shower zone will be their own sheets").
    expect(sheets.map((s) => s.code)).toEqual(['P-1', 'P-2', 'P-3', 'P-4', 'P-5', 'E-1', 'E-2', 'D-1']);
    expect(sheets.map((s) => s.kind)).toEqual(['plan', 'demo', 'plumbing', 'electrical', 'framing', 'existing', 'vanity', 'detail']);
    expect(sheets[7]!.title).toBe('Vanity and toilet wall · Vanity zone');
    expect(sheets[7]!.svg).toContain('Vanity top');
    expect(sheets[7]!.svg).toMatch(/Outlet · Faucet top|Faucet top · Outlet/);
    expect(sheets[7]!.svg).toContain('dzClip');
    expect(sheets[6]!.title).toBe('Vanity and toilet wall · Design'); // the one wall drawing (Dec 24, details-plan step 7)
    expect(sheets[6]!.svg).toContain('class="wi'); // the towel bar is on it
    // The floor plan has no points and no names; the plumbing plan has only plumbing points.
    expect(sheets[0]!.svg).not.toContain('class="drag pt');
    expect(sheets[0]!.svg).not.toContain('>Toilet<');
    expect(sheets[2]!.svg).toContain('pt-p');
    expect(sheets[2]!.svg).not.toContain('pt-e');
    for (const s of sheets) expect(s.svg.startsWith('<svg')).toBe(true);
  });
});

import { jpegsToPdf } from '../src/drawings/pdf';
import { pageSvg, previewSvg } from '../src/drawings/page';

describe('drawings to a PDF (owner, Dec 2: printing through the share sheet)', () => {
  it('writes a letter-size PDF with one image per page', () => {
    const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xd9]);
    const pdf = jpegsToPdf([{ jpeg, w: 1700, h: 2200 }, { jpeg, w: 1700, h: 2200 }]);
    const text = new TextDecoder('latin1').decode(pdf);
    expect(text.startsWith('%PDF-1.4')).toBe(true);
    expect(text).toContain('/Count 2');
    expect(text.match(/\/MediaBox \[0 0 612 792\]/g)?.length).toBe(2);
    expect(text).toContain('/Filter /DCTDecode');
    // The cross-reference table points at each object.
    const xref = Number(/startxref\n(\d+)/.exec(text)![1]);
    expect(text.slice(xref, xref + 4)).toBe('xref');
    const first = Number(/0000000000 65535 f \n(\d{10})/.exec(text)![1]);
    expect(text.slice(first, first + 7)).toBe('1 0 obj');
  });

  it('lays a sheet out on the page, turned when it’s landscape', () => {
    const doc = createJob({ name: 'Smith Bath' });
    const room = ensureRoom(doc);
    makeRectangle(doc, room.id, 60, 96);
    const sheets = jobSheets(doc);
    const p1 = pageSvg(doc, sheets[0]!, 0, sheets.length);
    expect(p1).toContain('width="816" height="1056"');
    expect(p1).toContain('P-1  FLOOR PLAN');
    expect(p1).toContain('rotate(90)');
    expect(p1).toContain('Smith Bath'); // Simple, the starting title block
    expect(p1).toContain(`sheet 1 of ${sheets.length}`);
    const pv = previewSvg(doc, sheets[0]!, 0, sheets.length);
    expect(pv.landscape).toBe(true);
    expect(pv.svg).toContain('width="1056" height="816"');
    expect(pv.svg).not.toContain('rotate(90)');
  });
});

describe('Mechanical (MEP, Dec 4)', () => {
  it('adds a mechanical plan only when the job has a fan or register, after the other plans', () => {
    const doc = createJob({ name: 'M' });
    const room = ensureRoom(doc);
    makeRectangle(doc, room.id, 60, 96);
    const w = roomWalls(doc, room.id);
    expect(jobSheets(doc).some((s) => s.kind === 'mechanical')).toBe(false);
    doc.items.push(newPoint('fan', w[0]!.id, 'new', 30, 36));
    const sheets = jobSheets(doc);
    const m = sheets.find((s) => s.kind === 'mechanical')!;
    expect(m.title).toBe('Mechanical plan');
    expect(m.code).toBe('P-6');
    expect(m.svg).toContain('pt-m');
    expect(sheets.find((s) => s.kind === 'electrical')!.svg).not.toContain('pt-m');
  });
});
