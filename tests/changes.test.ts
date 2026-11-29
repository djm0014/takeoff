import { describe, expect, it } from 'vitest';
import { createJob, type Item } from '../src/data/model';
import { planChanges, changesText } from '../src/plan/changes';
import { newPlanItem } from '../src/plan/items';
import { defaultPoints } from '../src/plan/points';
import { ensureRoom, makeRectangle, roomWalls } from '../src/plan/room';

/** 5′ × 8′ bath, existing toilet and vanity on wall 2 with their points measured. */
function bath() {
  const doc = createJob({ name: 'Changes test' });
  const room = ensureRoom(doc);
  makeRectangle(doc, room.id, 60, 96);
  const w = roomWalls(doc, room.id);
  const toilet = newPlanItem('toilet', w[1]!.id, 'existing');
  toilet.position = 40; // centerline 50
  const vanity = newPlanItem('vanity', w[1]!.id, 'existing');
  vanity.position = 66; // centerline 81
  doc.items.push(toilet, vanity, ...defaultPoints(doc, toilet, 'existing'), ...defaultPoints(doc, vanity, 'existing'));
  return { doc, w, toilet, vanity };
}
/** "Move it in the design": the old one comes out, a new one goes in its place. */
function replace(doc: ReturnType<typeof bath>['doc'], it: Item): Item {
  it.status = 'remove';
  const copy: Item = { ...structuredClone(it), id: crypto.randomUUID(), status: 'new' };
  doc.items.push(copy);
  return copy;
}

describe('plumbing changes', () => {
  it('a vanity in the same place reuses its drain and supplies', () => {
    const { doc, vanity } = bath();
    replace(doc, vanity);
    const c = planChanges(doc);
    expect(c.counts).toMatchObject({ reuse: 3, move: 0, new: 0 });
  });

  it('a vanity moved 3″ right moves its drain and supplies 3″ right; under 1″ is no change', () => {
    const { doc, vanity } = bath();
    const v = replace(doc, vanity);
    v.position += 3;
    const c = planChanges(doc);
    expect(c.counts.move).toBe(3);
    expect(c.list.find((x) => x.action === 'move')!.text).toBe('Move the sink drain 3″ right for the vanity (wall 2)');
    v.position -= 2.25; // 3/4″ right of where it was
    expect(planChanges(doc).counts).toMatchObject({ reuse: 3, move: 0 });
  });

  it('a 12″ toilet over a 10″ flange is flagged; unused points are listed to cap', () => {
    const { doc, toilet, vanity } = bath();
    const flange = doc.items.find((i) => i.props.kind === 'flange')!;
    flange.depth = 10;
    replace(doc, toilet);
    vanity.status = 'remove'; // vanity comes out, nothing new goes in
    const c = planChanges(doc);
    expect(c.list.find((x) => x.action === 'move')!.text).toBe('Move the toilet flange 2″ farther from the wall for the toilet (wall 2)');
    expect(c.list.some((x) => x.action === 'check' && /12″ rough-in; the flange is 10″/.test(x.text))).toBe(true);
    expect(c.counts.unused).toBe(3);
    expect(changesText(doc)).toContain('MOVE\n- Move the toilet flange 2″');
  });

  it('a new fixture with no plumbing there needs new points; a new mirror needs a light box on its centerline', () => {
    const { doc, w } = bath();
    const shower = newPlanItem('shower', w[3]!.id, 'new');
    shower.position = 60;
    const mirror = newPlanItem('mirror', w[1]!.id, 'new');
    mirror.position = 66;
    doc.items.push(shower, mirror);
    const c = planChanges(doc);
    expect(c.list.filter((x) => x.action === 'new').map((x) => x.text.split(':')[0])).toEqual([
      'New shower drain for the shower (wall 4)',
      'New valve for the shower (wall 4)',
      'New shower head for the shower (wall 4)',
      'New light box for the mirror (wall 2)',
    ]);
  });
});
