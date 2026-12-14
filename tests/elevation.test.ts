import { describe, expect, it } from 'vitest';
import { createJob } from '../src/data/model';
import { planChanges } from '../src/plan/changes';
import { drawExisting } from '../src/plan/elevation';
import { newPlanItem } from '../src/plan/items';
import { defaultPoints } from '../src/plan/points';
import { ensureRoom, makeRectangle, roomWalls } from '../src/plan/room';
import { addVanity, readVanity, writeVanity } from '../src/vanity/bind';

function bath() {
  const doc = createJob({ name: 'Elevation test' });
  const room = ensureRoom(doc);
  makeRectangle(doc, room.id, 60, 96);
  const w = roomWalls(doc, room.id);
  const vanity = newPlanItem('vanity', w[1]!.id, 'existing');
  vanity.position = 60; // center 75
  const mirror = newPlanItem('mirror', w[1]!.id, 'existing');
  mirror.position = 60;
  doc.items.push(vanity, mirror, ...defaultPoints(doc, vanity, 'existing'));
  return { doc, room, w, vanity };
}

describe('wall as found', () => {
  it('draws the wall with its points at their heights and the centerlines', () => {
    const { doc, room, w } = bath();
    const d = drawExisting(doc, w[1]!, room.ceilingHeight);
    expect(d.svg).toContain('℄ drain 75″');
    // The drain's centerline runs from the floor to the drain only (19″ AFF), not up the wall.
    expect((d.svg.match(/class="ex-cl"/g) ?? []).length).toBe(2);
    expect(d.svg).toContain('℄ mirror 75″');
    expect((d.svg.match(/class="ex-pt /g) ?? []).length).toBe(3);
    expect(d.svg).toContain('>19″<');
  });

  it('the vanity tab reads the existing drain and light box from the floor plan', () => {
    const { doc, w } = bath();
    doc.items.push({ ...defaultPoints(doc, doc.items[0]!, 'existing')[0]!, id: 'lb', props: { kind: 'light' }, position: 74, elevation: 78 });
    const D = readVanity(doc, w[1]!.id);
    expect([D.exdx, D.lbx, D.lbh]).toEqual(['75', '74', '78']);
    expect(D._plan).toBe('exdx,lbx,lbh');
  });

  it("a new vanity is compared on the vanity tab's sink centerline and heights", () => {
    const { doc, w, vanity } = bath();
    vanity.status = 'remove';
    const nv = addVanity(doc, w[1]!); // new, centered on the 96″ wall: sink at 48″
    const D = readVanity(doc, w[1]!.id);
    D.drain = '21'; // the existing drain starts at 19″
    writeVanity(doc, w[1]!.id, D);
    const drain = planChanges(doc).list.find((c) => /sink drain/.test(c.text))!;
    expect(drain.action).toBe('move');
    expect(drain.text).toMatch(/^Move the sink drain 27″ left, 2″ up/);
    expect(nv.status).toBe('new');
  });
});
