import { describe, expect, it } from 'vitest';
import { createJob } from '../src/data/model';
import { jobSheets } from '../src/drawings/sheets';
import { newPlanItem, span } from '../src/plan/items';
import { defaultPoints, endSpan } from '../src/plan/points';
import { ensureRoom, makeRectangle, roomWalls } from '../src/plan/room';
import { drawValveZone, valveZone } from '../src/plan/valveZone';

/** 10′ × 8′ bath with a tub or shower in the corner of wall 1. */
function bath(kind: 'tub' | 'shower', placed: boolean) {
  const doc = createJob();
  const room = ensureRoom(doc);
  room.ceilingHeight = 96;
  makeRectangle(doc, room.id, 120, 96);
  const ws = roomWalls(doc, room.id);
  const it = newPlanItem(kind, ws[0]!.id, 'new');
  it.position = 0;
  it.width = kind === 'tub' ? 60 : 48;
  doc.items.push(it);
  if (placed) doc.items.push(...defaultPoints(doc, it, 'new'));
  return { doc, ws, it };
}

describe('the shower valve wall detail (details-plan step 6)', () => {
  it('a shower: its own wall, its width; named heights; usual spots until placed', () => {
    const { doc, ws } = bath('shower', false);
    const z = valveZone(doc, ws[0]!)!;
    expect([z.from, z.to, z.typical]).toEqual([0, 48, true]);
    expect(valveZone(doc, ws[1]!)).toBeNull();
    const d = drawValveZone(doc, ws[0]!, 96, { dims: true })!;
    expect(d.svg).toContain('>Valve<');
    expect(d.svg).toContain('>Shower head<');
  });

  it('a tub: the end wall with its valve, the tub depth wide, the spout and rim named', () => {
    const { doc, ws } = bath('tub', true);
    const hits = ws.map((w) => valveZone(doc, w)).filter((z) => z);
    expect(hits).toHaveLength(1);
    const z = hits[0]!;
    expect(z.typical).toBe(false);
    expect(z.to - z.from).toBeCloseTo(z.fixture.depth);
    const w = ws.find((x) => valveZone(doc, x))!;
    const d = drawValveZone(doc, w, 96, { dims: true })!;
    expect(d.svg).toContain('Tub spout');
    expect(d.svg).toContain('Tub rim');
  });

  it('gets its own D sheet after the vanity zones', () => {
    const { doc } = bath('shower', true);
    const ds = jobSheets(doc).filter((s) => s.kind === 'detail');
    expect(ds.map((s) => s.code)).toEqual(['D-1']);
    expect(ds[0]!.title).toContain('Shower valve');
  });

  it('a shower’s depth is wall to curb, the curb past it (owner, Dec 24): the drain and an end-wall valve center on the pan', () => {
    const { doc, ws, it } = bath('shower', false);
    it.depth = 32;
    const pts = defaultPoints(doc, it, 'new');
    expect(pts.find((p) => p.props.kind === 'showerDrain')!.depth).toBe(16);
    // Its left end meets wall 4 at that wall's right corner: the pan 32″ out, the curb to 36″.
    const e = endSpan(doc, it, 'left')!;
    expect(e.at).toBe(ws[3]!.length - 16);
    expect([ws[3]!.length - e.a, ws[3]!.length - e.b]).toEqual([36, 0]);
    expect(span(it)[3]).toBe(36);
    it.props.curb = 'curbless';
    expect(span(it)[3]).toBe(32);
  });
});

