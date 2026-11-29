import { describe, expect, it } from 'vitest';
import { createJob, type JobDoc } from '../src/data/model';
import { newPlanItem } from '../src/plan/items';
import { ensureRoom, makeRectangle, roomWalls } from '../src/plan/room';
import { SETTINGS0, readSettings, takeoff, writeSettings } from '../src/takeoff/takeoff';

/** 5′ × 8′ bath, 60″ tub across wall 1 (an alcove), ceiling 96″. */
function bath(type: 'tub' | 'shower' = 'tub'): JobDoc {
  const doc = createJob();
  const room = ensureRoom(doc);
  makeRectangle(doc, room.id, 60, 96);
  const w = roomWalls(doc, room.id);
  const it = newPlanItem(type, w[0]!.id, 'new');
  if (type === 'tub') it.height = 15;
  doc.items.push(it);
  return doc;
}

describe('takeoff', () => {
  it('asks for the floor plan first', () => {
    const t = takeoff(createJob(), SETTINGS0);
    expect(t.missing.length).toBe(1);
    expect(t.lines).toEqual([]);
  });

  it('tub alcove: board above the tub and on both tub ends, drywall elsewhere', () => {
    const doc = bath();
    const t = takeoff(doc, SETTINGS0);
    const wet = t.surfaces.filter((s) => s.kind === 'wet');
    expect(wet.map((s) => [s.label, s.x, s.y])).toEqual([
      ['Wall 1, above the tub', 60, 81],
      ['Wall 2, tub end', 30, 81],
      ['Wall 4, tub end', 30, 81],
    ]);
    const dry = t.surfaces.filter((s) => s.kind === 'dry');
    expect(dry.map((s) => [s.label, s.x, s.y])).toEqual([
      ['Wall 2, right part', 66, 96],
      ['Wall 3', 60, 96],
      ['Wall 4, left part', 66, 96],
    ]);
    const durock = t.lines.find((l) => l.key === 'durock')!;
    // Three 60″ courses above the tub, three 30″ courses on each end: two end pieces a sheet.
    expect(durock.qty).toBe(6);
    const drywall = t.lines.find((l) => l.key === 'drywall8')!;
    expect(drywall.qty).toBe(6);
    // No shower: no pan or curb. Ardex: 48″ up on 120″ of wet wall, 2 coats, 100 sq ft a kit.
    expect(t.lines.some((l) => l.key === 'kerdiTray')).toBe(false);
    const ardex = t.lines.find((l) => l.key === 'ardex')!;
    expect(ardex.qty).toBe(Math.ceil(((120 * 48) / 144) * 2 / 100));
    expect(t.lines.find((l) => l.key === 'kerdiBand')!.qty).toBeGreaterThan(0);
    expect(t.total).toBeCloseTo(t.lines.reduce((s, l) => s + l.qty * l.price, 0), 2);
  });

  it('shower: pan and curb, board from the pan up; settings and prices apply', () => {
    const doc = bath('shower');
    const S = { ...readSettings(doc), wetBoard: 'denshield' as const, drywall: 'drywall12' as const, ceiling: true };
    writeSettings(doc, S);
    const t = takeoff(doc, readSettings(doc), { kerdiTray: 410 });
    expect(t.surfaces.find((s) => s.kind === 'wet')!.y).toBe(96);
    expect(t.lines.find((l) => l.key === 'kerdiTray')).toMatchObject({ qty: 1, price: 410, sample: false });
    expect(t.lines.find((l) => l.key === 'kerdiCurb')!.qty).toBe(1);
    expect(t.lines.some((l) => l.key === 'denshield')).toBe(true);
    expect(t.surfaces.some((s) => s.kind === 'ceiling')).toBe(true);
  });
});
