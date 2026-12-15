import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createJob } from '../src/data/model';
import { ensureRoom, geometry, makeRectangle, roomWalls } from '../src/plan/room';
import { casingOf, casingShown, newPlanItem } from '../src/plan/items';
import { drawPlan } from '../src/plan/draw';
import { runChecks } from '../src/plan/checks';
import { saveDoors } from '../src/settings/doors';

const mem = new Map<string, string>();
beforeEach(() => {
  mem.clear();
  (globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => void mem.set(k, v),
    removeItem: (k: string) => void mem.delete(k),
  };
});
afterEach(() => delete (globalThis as { localStorage?: unknown }).localStorage);

/** 5′ × 8′ bath, a 30″ door 6″ from wall 2's left corner. */
function bath() {
  const doc = createJob();
  const room = ensureRoom(doc);
  makeRectangle(doc, room.id, 60, 96);
  const w = roomWalls(doc, room.id);
  const door = newPlanItem('door', w[1]!.id, 'existing');
  doc.items.push(door);
  return { doc, w, door, g: geometry(doc, room.id) };
}

describe('door casings (owner, Dec 15)', () => {
  it('a new door starts with the Settings width; each door keeps its own', () => {
    expect(bath().door.props.casing).toBe(2.25);
    saveDoors({ casing: true, width: 3.5 });
    const { door } = bath();
    expect(casingOf(door)).toBe(3.5);
    door.props.casing = 2.5;
    expect(casingShown(door)).toBe(2.5);
  });

  it('drawn on the plan when shown, gone when hidden', () => {
    const { doc, w, g } = bath();
    const draw = () => drawPlan({ room: g, walls: w, items: doc.items, view: 'existing', zones: [] });
    expect(draw()).toContain('class="casing"');
    saveDoors({ casing: false, width: 2.25 });
    expect(draw()).not.toContain('class="casing"');
  });

  it('warns when something tight to the wall runs into the casing', () => {
    const { doc, w, g, door } = bath();
    const v = newPlanItem('vanity', w[1]!.id, 'existing');
    v.position = door.position + door.width + 1; // 1″ past the jamb: inside a 2 1/4″ casing
    v.width = 18;
    doc.items.push(v);
    const texts = () => runChecks({ room: g, walls: w, items: doc.items }).checks.map((c) => c.text);
    expect(texts().some((t) => /runs into the door casing/.test(t))).toBe(true);
    saveDoors({ casing: false, width: 2.25 });
    expect(texts().some((t) => /runs into the door casing/.test(t))).toBe(false);
  });
});
