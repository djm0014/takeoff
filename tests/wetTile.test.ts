import { describe, expect, it } from 'vitest';
import { createJob } from '../src/data/model';
import { newPlanItem } from '../src/plan/items';
import { ensureRoom, makeRectangle, roomWalls } from '../src/plan/room';
import { drawExisting } from '../src/plan/elevation';
import { tileDemoLines, wetTileOn } from '../src/plan/wetTile';
import { demoList } from '../src/plan/demo';

/** 5′ × 8′ bath: a 60″ tub across wall 1, corner to corner. */
function bath() {
  const doc = createJob();
  const room = ensureRoom(doc);
  makeRectangle(doc, room.id, 60, 96);
  const w = roomWalls(doc, room.id);
  const tub = newPlanItem('tub', w[0]!.id, 'existing');
  tub.height = 15;
  doc.items.push(tub);
  return { doc, w, tub };
}

describe('tile around a tub or shower as found (owner, Dec 11)', () => {
  it('covers the back wall from the rim to the ceiling, and each end wall over the tub depth', () => {
    const { doc, w, tub } = bath();
    expect(wetTileOn(doc, w[0]!, 96).map((t) => [t.a, t.b, t.lo, t.hi])).toEqual([[0, 60, 15, 96]]);
    const ends = [w[1]!, w[3]!].flatMap((x) => wetTileOn(doc, x, 96).map((t) => [x.number, t.b - t.a]));
    expect(ends).toEqual([
      [2, tub.depth],
      [4, tub.depth],
    ]);
    expect(wetTileOn(doc, w[2]!, 96)).toEqual([]);
  });

  it('stops at the ceiling and follows its own height', () => {
    const { doc, w, tub } = bath();
    tub.props.exTileTop = 84;
    expect(wetTileOn(doc, w[0]!, 80)[0]!.hi).toBe(80);
    expect(wetTileOn(doc, w[0]!, 96)[0]!.hi).toBe(84);
  });

  it('comes out with the tub unless marked on its own', () => {
    const { doc, w, tub } = bath();
    expect(wetTileOn(doc, w[0]!, 96)[0]!.out).toBe(false);
    tub.status = 'remove';
    expect(wetTileOn(doc, w[0]!, 96)[0]!.out).toBe(true);
    tub.props.exTileOut = false;
    expect(wetTileOn(doc, w[0]!, 96)[0]!.out).toBe(false);
  });

  it('is drawn on the existing elevation, not on a new tub', () => {
    const { doc, w, tub } = bath();
    expect(drawExisting(doc, w[0]!, 96).svg).toContain('data-wet');
    tub.status = 'new';
    expect(drawExisting(doc, w[0]!, 96).svg).not.toContain('data-wet');
  });

  it('tile coming out is a gut to the studs over the tiled area, on the demo lists (owner, Dec 14)', () => {
    const { doc, w, tub } = bath();
    doc.rooms[0]!.ceilingHeight = 96;
    expect(tileDemoLines(doc, w[0]!, 96)).toEqual([]);
    tub.props.exTileOut = true;
    expect(tileDemoLines(doc, w[0]!, 96)).toEqual(['Tile out, gut to the studs behind it: 60″ wide × 81″ tall (0″ to 60″ from the left corner, 15″ to 96″ AFF)']);
    expect(tileDemoLines(doc, w[1]!, 96)).toHaveLength(1);
    expect(demoList(doc).walls.filter((x) => /tile out/.test(x))).toHaveLength(3);
    // The whole wall gutted covers its tile.
    w[0]!.demo = 'gut';
    expect(tileDemoLines(doc, w[0]!, 96)).toEqual([]);
  });
});

describe('new tile in the design (owner, Dec 18)', () => {
  it('a new tub gets subway tile in the design, not as found; to the ceiling, on its wall and the end walls', () => {
    const { doc, w, tub } = bath();
    tub.status = 'new';
    expect(wetTileOn(doc, w[0]!, 96)).toEqual([]);
    const d = wetTileOn(doc, w[0]!, 96, true);
    expect(d.map((t) => [t.a, t.b, t.lo, t.hi, t.fresh])).toEqual([[0, 60, 15, 96, true]]);
    expect(wetTileOn(doc, w[1]!, 96, true)).toHaveLength(1);
    const svg = drawExisting(doc, w[0]!, 96, { tap: true, design: true }).svg;
    expect(svg).toContain('New tile');
    expect(svg).toContain('data-tile="1"');
    // As found: nothing there yet.
    expect(drawExisting(doc, w[0]!, 96, { tap: true }).svg).not.toContain('New tile');
  });

  it('an old tub that stays keeps its tile; its tile coming out means new tile', () => {
    const { doc, w, tub } = bath();
    expect(drawExisting(doc, w[0]!, 96, { tap: true, design: true }).svg).toContain('Tile stays');
    tub.props.exTileOut = true;
    expect(drawExisting(doc, w[0]!, 96, { tap: true, design: true }).svg).toContain('New tile');
    // A tub coming out: no tile in the design (the new one brings its own).
    tub.status = 'remove';
    expect(wetTileOn(doc, w[0]!, 96, true)).toEqual([]);
  });

  it('a tub wall opens on the wall itself until its tile layout is set up', async () => {
    const { defaultTab } = await import('../src/screens/wallTab');
    const { doc, w, tub } = bath();
    tub.status = 'new';
    expect(defaultTab(doc, w[0]!)).toBe('design');
  });
});

describe('placeholder tile (owner, Dec 18)', () => {
  it('its look and height come from the tub or shower, on every wall it touches', async () => {
    const { tileJoints, TILE_LOOKS } = await import('../src/plan/wetTile');
    const { doc, w, tub } = bath();
    tub.status = 'new';
    tub.props.newTileTop = 72;
    tub.props.newTileLook = 'square';
    expect(wetTileOn(doc, w[0]!, 96, true)[0]!.hi).toBe(72);
    expect(wetTileOn(doc, w[1]!, 96, true)[0]!.hi).toBe(72);
    const svg = drawExisting(doc, w[0]!, 96, { tap: true, design: true }).svg;
    expect(svg).toContain(`data-fixture="${tub.id}"`);
    // 4×4 square: no offset rows.
    expect(tileJoints(TILE_LOOKS.find((l) => l.key === 'square')!, 0, 8, 0, 8)).toBe('M0 4H8M4 0V4M4 4V8');
    expect(tileJoints(TILE_LOOKS[0]!, 0, 12, 0, 6)).toBe('M0 3H12M6 0V3M3 3V6M9 3V6');
  });

  it('the vanity builder draws it under everything on a wall by a shower', async () => {
    const { drawElevation } = await import('../src/vanity/draw');
    const { readVanity } = await import('../src/vanity/bind');
    const { solve } = await import('../src/vanity/solve');
    const { wetTileSvg } = await import('../src/plan/elevation');
    const { doc, w, tub } = bath();
    tub.status = 'new';
    const D = readVanity(doc, w[1]!.id);
    const R = solve(D);
    const svg = drawElevation(D, R, 'elev', { under: wetTileSvg(doc, w[1]!, R.H, 4, true).svg });
    expect(svg).toContain('New tile');
  });

  it('the tile builder stays out of the way: tub and shower walls open on the wall itself', async () => {
    const { defaultTab } = await import('../src/screens/wallTab');
    const { doc, w } = bath();
    w[0]!.tileLayout = { tileWidth: 3, tileHeight: 6, grout: 0.125, niche: null, settings: {} };
    expect(defaultTab(doc, w[0]!)).toBe('design');
  });
});
