import { describe, expect, it } from 'vitest';
import { createJob } from '../src/data/model';
import { drawExisting } from '../src/plan/elevation';
import { drawPlan } from '../src/plan/draw';
import { addSection, drawSection } from '../src/plan/sections';
import { geometry } from '../src/plan/room';
import { newPlanItem } from '../src/plan/items';
import { addPartition, ensureRoom, findPartition, makeRectangle, ponyOf, roomWalls, setPartition } from '../src/plan/room';

/** 10′ × 8′ bath, a 4 1/2″ partition 36″ off wall 1's left corner, 30″ into the room. */
function bath() {
  const doc = createJob();
  const room = ensureRoom(doc);
  room.ceilingHeight = 96;
  makeRectangle(doc, room.id, 120, 96);
  const w = roomWalls(doc, room.id);
  const v = newPlanItem('vanity', w[0]!.id, 'new');
  v.position = 60;
  v.width = 30;
  doc.items.push(v);
  const r = addPartition(doc, w[0]!.id, 36, 30) as { walls: ReturnType<typeof roomWalls> };
  return { doc, walls: r.walls };
}

describe('pony walls (owner, Dec 24: "we need a way to specify the height of the pony wall")', () => {
  it('a partition is full height until a height is typed; blank takes it back', () => {
    const { doc, walls } = bath();
    expect(findPartition(doc, walls[0]!.id)!.height).toBeNull();
    expect(ponyOf(doc, walls[0]!, 96)).toBeNull();
    setPartition(doc, findPartition(doc, walls[0]!.id)!, 36, 30, 4.5, 42);
    expect([walls[1], walls[2], walls[3]].map((w) => w!.height)).toEqual([42, 42, 42]);
    expect(ponyOf(doc, walls[0]!, 96)).toMatchObject({ h: 42, side: false, offL: 0 });
    expect(ponyOf(doc, walls[4]!, 96)).toMatchObject({ offL: 40.5, extR: 0 });
    setPartition(doc, findPartition(doc, walls[0]!.id)!, 36, 30, 4.5, null);
    expect(ponyOf(doc, walls[0]!, 96)).toBeNull();
  });

  it('the back wall shows the whole wall: the pony end on at its size, the rest of the wall beside it', () => {
    const { doc, walls } = bath();
    setPartition(doc, findPartition(doc, walls[0]!.id)!, 36, 30, 4.5, 42);
    const left = drawExisting(doc, walls[0]!, 96, { design: true, dims: true, tap: true, mep: 'none' });
    expect(left.svg).toContain('class="ex-ponyf"');
    expect(left.svg).toContain('Pony 4 1/2″ × 42″');
    // The vanity is on the other back wall: drawn light beside this one.
    expect(left.svg).toMatch(/class="ex-ctx"[^>]*>[\s\S]*Vanity/);
    // The view is as wide as the whole wall.
    const full = drawExisting(doc, walls[0]!, 96, { design: true, tap: true, mep: 'none' });
    setPartition(doc, findPartition(doc, walls[0]!.id)!, 36, 30, 4.5, null);
    const alone = drawExisting(doc, walls[0]!, 96, { design: true, tap: true, mep: 'none' });
    expect(Number(full.vb.split(' ')[2])).toBeGreaterThan(Number(alone.vb.split(' ')[2]) + 60);
  });

  it('its side is drawn only as tall as it is', () => {
    const { doc, walls } = bath();
    setPartition(doc, findPartition(doc, walls[0]!.id)!, 36, 30, 4.5, 42);
    const side = drawExisting(doc, walls[1]!, 96, { design: true, dims: true, tap: true, mep: 'none' }).svg;
    expect(side).toContain('class="ex-lead ex-ceil"');
    expect(side).toContain('>Pony wall<');
  });

  it('the floor plan draws it lighter, its height past its end (owner, Dec 25: "in some views the app can recognize a pony wall but in others it doesn’t")', () => {
    const { doc, walls } = bath();
    setPartition(doc, findPartition(doc, walls[0]!.id)!, 36, 30, 4.5, 42);
    const room = doc.rooms[0]!;
    const svg = drawPlan({ room: geometry(doc, room.id), walls: roomWalls(doc, room.id), items: doc.items, view: 'design', zones: [] });
    expect(svg).toContain('class="wall pony"');
    expect(svg).toContain('Pony 42″');
  });

  it('a section past it: its side covers only up to its height, the wall behind shows above', () => {
    const { doc, walls } = bath();
    setPartition(doc, findPartition(doc, walls[0]!.id)!, 36, 30, 4.5, 42);
    // Off wall 2 (the 96″ right wall as walked), looking at the back walls and the pony's end (it reaches 30″ out).
    const ws = roomWalls(doc, doc.rooms[0]!.id);
    const cut = addSection(doc, ws.find((w) => Math.abs(w.length - 96) < 0.1)!.id, 60);
    const d = [drawSection(doc, cut, true), drawSection(doc, { ...cut, look: 'right' }, true)].map((x) => x!.svg).join('');
    // A clip only as tall as the pony, not floor to ceiling.
    expect(d).toMatch(/<clipPath id="[^"]+"><rect [^>]*height="42"\/>/);
  });

  it('a cap and glass on top (owner, Dec 27): kept on the pony, drawn on the plan, its sides, its back wall and sections', () => {
    const { doc, walls } = bath();
    setPartition(doc, findPartition(doc, walls[0]!.id)!, 36, 30, 4.5, 42, { cap: 'stone', glassTop: 75 });
    const p = findPartition(doc, walls[0]!.id)!;
    expect([p.cap, p.glassTop]).toEqual(['stone', 75]);
    const room = doc.rooms[0]!;
    const plan = drawPlan({ room: geometry(doc, room.id), walls: roomWalls(doc, room.id), items: doc.items, view: 'design', zones: [] });
    expect(plan).toContain('class="pony-cap"');
    expect(plan).toContain('class="pony-glass"');
    expect(plan).toContain('stone cap, glass to 75″');
    // The side: the cap ¾″ on top of 42″, past the tip by ½″; the glass from the cap to 75″ across it.
    const side = drawExisting(doc, p.sideL, 96, { design: true }).svg;
    expect(side).toMatch(/class="ex-cap" x="(-0\.5|0)" y="53\.25" width="30\.5" height="0\.75"/);
    expect(side).toContain('class="ex-pglass" x="0" y="21" width="30" height="32.25"');
    expect(side).toContain('Fixed glass');
    // The back wall: end on, the cap 4 1/2″ + ½″ each side, the glass ⅜″ on its center.
    const back = drawExisting(doc, p.leftBack, 96, { design: true }).svg;
    expect(back).toContain('class="ex-cap" x="35.5" y="53.25" width="5.5"');
    expect(back).toMatch(/class="ex-pglass" x="38\.06" [^>]*width="0\.38"/);
    const ws = roomWalls(doc, room.id);
    const cut = addSection(doc, ws.find((w) => Math.abs(w.length - 96) < 0.1)!.id, 60);
    const sec = [drawSection(doc, cut, true), drawSection(doc, { ...cut, look: 'right' }, true)].map((x) => x!.svg).join('');
    expect(sec).toContain('sc-glass');
    // Taken off: none drawn.
    setPartition(doc, p, 36, 30, 4.5, 42, { cap: null, glassTop: null });
    expect(drawExisting(doc, p.sideL, 96, { design: true }).svg).not.toContain('ex-pglass');
    // Full height again: no cap or glass kept.
    setPartition(doc, findPartition(doc, walls[0]!.id)!, 36, 30, 4.5, null, { cap: 'tile', glassTop: 75 });
    expect(findPartition(doc, walls[0]!.id)!.cap).toBeNull();
  });
});
