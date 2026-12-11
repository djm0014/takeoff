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
      ['Wall 1 · Tub wall, above the tub', 60, 81],
      ['Wall 2 · Tub end wall, tub end', 30, 81],
      ['Wall 4 · Tub end wall, tub end', 30, 81],
    ]);
    const dry = t.surfaces.filter((s) => s.kind === 'dry');
    expect(dry.map((s) => [s.label, s.x, s.y])).toEqual([
      ['Wall 2 · Tub end wall, right part', 66, 96],
      ['Wall 3', 60, 96],
      ['Wall 4 · Tub end wall, left part', 66, 96],
    ]);
    const durock = t.lines.find((l) => l.key === 'durock')!;
    // Three 60″ courses above the tub, three 30″ courses on each end: two end pieces a sheet.
    expect(durock.qty).toBe(6);
    const drywall = t.lines.find((l) => l.key === 'drywall8')!;
    expect(drywall.qty).toBe(6);
    // No shower: no pan or curb.
    expect(t.lines.some((l) => l.key === 'kerdiTray')).toBe(false);
    const ardex = t.lines.find((l) => l.key === 'ardex')!;
    // Up to 72″ AFF from a 15″ tub rim: 57″ on 120″ of wet wall, 2 coats, 100 sq ft a kit.
    expect(ardex.qty).toBe(Math.ceil(((120 * 57) / 144) * 2 / 100));
    expect(ardex.how[0]).toMatch(/up to 72″ AFF/);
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

describe('Ardex height and the code (IRC R702.4, 72″ above the drain)', () => {
  it('starts at 72″ AFF and warns when set lower', () => {
    const doc = bath('shower');
    const t = takeoff(doc, readSettings(doc));
    expect(t.notes.some((n) => /R702\.4/.test(n))).toBe(false);
    const low = takeoff(doc, { ...readSettings(doc), ardexTo: 48 });
    expect(low.notes[0]).toMatch(/under the 72″ the code asks for/);
  });
});

describe('tile and setting materials (7b)', () => {
  it('counts tile from a finished tile layout, adds thinset and grout, boards the tiled wall', async () => {
    const { readTile, writeTile } = await import('../src/tile/bind');
    const { STEPS } = await import('../src/tile/fields');
    const doc = bath();
    const walls = roomWalls(doc, doc.rooms[0]!.id);
    // Tile the tub wall and one end wall.
    for (const w of [walls[0]!, walls[1]!]) {
      const r = readTile(doc, w.id);
      r.ui.cur = STEPS.length - 1;
      writeTile(doc, w.id, r.S, r.ui);
    }
    // An unfinished tile setup is listed, not guessed.
    const r3 = readTile(doc, walls[3]!.id);
    writeTile(doc, walls[3]!.id, r3.S, r3.ui);

    const t = takeoff(doc, readSettings(doc));
    expect(t.missing).toEqual(['Wall 4 · Tub end wall: finish the tile setup to count its tile.']);
    const tile = t.lines.find((l) => l.key.startsWith('tile:'))!;
    expect(tile).toMatchObject({ group: 'Tile', unit: 'box', scope: 'job', box: { sf: 10, assumed: true } });
    expect(tile.qty).toBeGreaterThan(0);
    expect(t.lines.find((l) => l.key === 'thinset')!.qty).toBeGreaterThan(0);
    expect(t.lines.find((l) => l.key === 'grout')!.qty).toBeGreaterThan(0);
    // Wall 2 is a tiled end wall: tile (and board) stops 3″ past the 30″ tub, drywall beyond.
    const w2 = t.surfaces.filter((s) => s.wallId === walls[1]!.id).map((s) => [s.kind, s.x]);
    expect(w2).toEqual([
      ['wet', 30],
      ['tiled', 3],
      ['dry', 63],
    ]);

    // Box size and the job's tile price.
    doc.takeoff = { ...doc.takeoff, boxes: { [tile.box!.key]: 5 }, prices: { [tile.key]: 80 } };
    const t2 = takeoff(doc, readSettings(doc));
    const tile2 = t2.lines.find((l) => l.key === tile.key)!;
    expect(tile2.qty).toBeGreaterThanOrEqual(tile.qty * 2 - 1);
    expect(tile2).toMatchObject({ price: 80, sample: false });
  });
});
