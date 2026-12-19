import { describe, expect, it } from 'vitest';
import { LIBRARY, libraryOf, libraryView } from '../src/plan/library';
import { parseRoute } from '../src/router';
import { createJob } from '../src/data/model';
import { ensureRoom, geometry, makeRectangle, roomWalls } from '../src/plan/room';
import { newPlanItem } from '../src/plan/items';
import { drawPlan } from '../src/plan/draw';
import { drawExisting } from '../src/plan/elevation';
import { addSection, drawSection } from '../src/plan/sections';

describe('object library (owner, Dec 18)', () => {
  it('every thing on the plan has an entry with standard numbers and all three views', () => {
    expect(LIBRARY.map((e) => e.type)).toEqual(['toilet', 'vanity', 'tub', 'shower', 'mirror', 'medicine-cabinet', 'door', 'window', 'pedestal-sink', 'vanity-light', 'sconce', 'storage-cabinet']);
    for (const e of LIBRARY) {
      expect(e.sizes.length).toBeGreaterThan(0);
      for (const v of ['top', 'front', 'side'] as const) {
        const svg = libraryView(e, v);
        expect(svg).toMatch(/^<svg class="lib-svg" viewBox="[-\d. ]+"/);
        expect(svg).not.toContain('NaN');
        expect(svg).toContain('class="lb');
      }
    }
  });

  it('drawn from its own numbers: a 48″ vanity gets two doors across 48″', () => {
    const v = libraryOf('vanity')!;
    const it = v.sample();
    it.width = 48;
    it.position = 10; // off the corner, so the top runs past both sides
    const front = v.front(it);
    expect(front).toContain('width="49"'); // the top: 48″ plus 1/2″ past each side
    expect(front).toContain('M34 -4V');
  });

  it('Settings → Objects', () => {
    expect(parseRoute('#/settings/objects')).toEqual({ name: 'settings', page: 'objects' });
  });

  it('owner, Dec 18: the shower pan 1″, the curb 4″ deep and 3″ tall', () => {
    const sh = libraryOf('shower')!;
    const it = sh.sample();
    expect(sh.side(it)).toBe('<rect class="lb" x="0" y="-1" width="32" height="1"/><rect class="lb" x="32" y="-3" width="4" height="3"/>');
    expect(sh.front(it)).toContain('height="3"');
  });

  it('the plan, the walls and the sections all draw from it', () => {
    const doc = createJob();
    const room = ensureRoom(doc);
    makeRectangle(doc, room.id, 60, 96);
    const w = roomWalls(doc, room.id);
    const sh = newPlanItem('shower', w[1]!.id, 'existing');
    const t = newPlanItem('toilet', w[0]!.id, 'existing');
    t.position = 30;
    doc.items.push(sh, t);
    const plan = drawPlan({ room: geometry(doc, room.id), walls: w, items: doc.items, view: 'existing', zones: [] });
    // The curb line across the shower, 4″ in from its open side.
    expect(plan).toContain('M0 32H36');
    // The shower's curb on its wall, 3″ tall.
    expect(drawExisting(doc, w[1]!, 96, { tap: true }).svg).toContain('<rect class="ex-fx" x="0" y="-3" width="36" height="3"/>');
    // A cut across the toilet: its side, the bowl curving down to the base.
    const d = drawSection(doc, addSection(doc, w[0]!.id, 40), false)!;
    expect(d.svg).toMatch(/sc-farfx" d="M29 -15C29/);
  });
});
