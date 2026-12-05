import { describe, expect, it } from 'vitest';
import { accept, acceptAll, defaultCount, guessedKeys, isDefault, markDefaults } from '../src/data/defaults';
import { createJob } from '../src/data/model';
import { drawExisting } from '../src/plan/elevation';
import { newPlanItem } from '../src/plan/items';
import { newPoint } from '../src/plan/points';
import { ensureRoom, makeRectangle, roomWalls } from '../src/plan/room';
import { newAccessory } from '../src/vanity/wallItems';

// Owner, Dec 5: "anything ... that is a default should have a check mark next to it to indicate that it needs to be accepted."
describe('defaults to accept', () => {
  it('marks the guessed numbers of a new thing; typing or ✓ accepts one; accept all clears', () => {
    const win = markDefaults(newPlanItem('window', 'w', 'existing'));
    expect(win.defaults).toEqual(['place', 'sill', 'head']);
    expect(accept(win, 'sill')).toBe(true);
    expect(accept(win, 'sill')).toBe(false);
    expect(isDefault(win, 'sill')).toBe(false);
    expect(defaultCount(win)).toBe(2);
    accept(win, 'place');
    accept(win, 'head');
    expect(win.defaults).toBeUndefined();
    const out = markDefaults(newPoint('outlet', 'w', 'existing', 10, 42));
    expect(out.defaults).toEqual(['place', 'height']);
    expect(acceptAll(out)).toBe(true);
    expect(defaultCount(out)).toBe(0);
    expect(guessedKeys(newPoint('flange', 'w', 'existing', 10, 12))).toEqual(['place', 'out']);
    expect(guessedKeys(newAccessory('towelBar', 'w', 60))).toEqual(['place', 'height']);
  });

  it('old things (no defaults field) count as accepted', () => {
    const door = newPlanItem('door', 'w', 'existing');
    expect(defaultCount(door)).toBe(0);
    expect(isDefault(door, 'head')).toBe(false);
  });

  it('the drawing shows an open ✓ on things with defaults, only when asked', () => {
    const doc = createJob({ preset: 'comfort' });
    const room = ensureRoom(doc);
    makeRectangle(doc, room.id, 60, 96);
    const wall = roomWalls(doc, room.id)[1]!;
    const win = markDefaults(newPlanItem('window', wall.id, 'existing'));
    doc.items.push(win);
    expect(drawExisting(doc, wall, 96, { tap: true, defaults: true }).svg).toContain('def-badge');
    expect(drawExisting(doc, wall, 96, { tap: true }).svg).not.toContain('def-badge');
    acceptAll(win);
    expect(drawExisting(doc, wall, 96, { tap: true, defaults: true }).svg).not.toContain('def-badge');
  });
});
