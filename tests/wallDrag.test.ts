import { describe, expect, it } from 'vitest';
import { markDefaults } from '../src/data/defaults';
import { newPlanItem } from '../src/plan/items';
import { newPoint } from '../src/plan/points';
import { dragGuide, dragReadout, dragTo, dragWay, grip, lockAxis } from '../src/plan/wallDrag';
import { newAccessory } from '../src/vanity/wallItems';

// Owner, Dec 6: wall-hung things drag both ways; floor-plan things drag side to side once unlocked.
const L = 60;
const H = 96;

describe('dragging on a wall elevation', () => {
  it('which way things drag', () => {
    expect(dragWay(newPoint('outlet', 'w', 'existing', 20, 42), false)).toBe('xy');
    expect(dragWay(newPoint('sinkDrain', 'w', 'existing', 20, 18), false)).toBe('xy');
    expect(dragWay(newAccessory('towelBar', 'w', L, 'existing'), false)).toBe('xy');
    expect(dragWay(newPlanItem('mirror', 'w', 'existing'), false)).toBe('xy');
    for (const t of ['vanity', 'toilet', 'tub', 'door', 'window'] as const) {
      expect(dragWay(newPlanItem(t, 'w', 'existing'), false)).toBeNull();
      expect(dragWay(newPlanItem(t, 'w', 'existing'), true)).toBe('x');
    }
  });

  it('an outlet moves both ways in 1/2″ steps and accepts its defaults', () => {
    const o = markDefaults(newPoint('outlet', 'w', 'existing', 20, 42));
    expect(o.defaults?.length).toBeGreaterThan(0);
    const g = grip(o);
    expect(dragTo(o, g, 3.3, 5.8, L, H, 'xy')).toBe(true);
    expect(o.position).toBe(23.5);
    expect(o.elevation).toBe(48);
    expect(o.defaults ?? []).not.toContain('place');
    expect(o.defaults ?? []).not.toContain('height');
    expect(dragReadout(o)).toContain('48″ AFF');
  });

  it('snaps to the middle of the wall and stays on it', () => {
    const o = newPoint('switch', 'w', 'existing', 20, 48);
    dragTo(o, grip(o), 9.4, 0, L, H, 'xy');
    expect(o.position).toBe(30);
    dragTo(o, grip(o), 500, 500, L, H, 'xy');
    expect(o.position).toBe(L);
    expect(o.elevation).toBe(H);
  });

  it('an unlocked vanity slides along the wall only, kept on the wall', () => {
    const v = newPlanItem('vanity', 'w', 'existing');
    v.position = 4;
    const elev = v.elevation;
    dragTo(v, grip(v), 6, 30, L, H, 'x');
    expect(v.position).toBe(10);
    expect(v.elevation).toBe(elev);
    dragTo(v, grip(v), 999, 0, L, H, 'x');
    expect(v.position).toBe(L - v.width);
  });

  it('a mirror drags by its center and bottom', () => {
    const m = newPlanItem('mirror', 'w', 'existing');
    m.position = 10;
    const cx = m.position + m.width / 2;
    dragTo(m, grip(m), 2, 1, L, H, 'xy');
    expect(m.position + m.width / 2).toBe(cx + 2);
    expect(m.elevation).toBe(41);
  });

  it('one direction per drag: the first move picks it, drift the other way is ignored', () => {
    expect(lockAxis('xy', 2, 12)).toBe('y');
    expect(lockAxis('xy', -9, 3)).toBe('x');
    expect(lockAxis('x', 0, 20)).toBeNull();
    expect(lockAxis('x', 9, 2)).toBe('x');
    const o = newPoint('outlet', 'w', 'existing', 20, 42);
    const g = grip(o);
    dragTo(o, g, 1.8, 6, L, H, 'y');
    expect(o.position).toBe(20);
    expect(o.elevation).toBe(48);
    expect(dragReadout(o, 'y')).toBe('Outlet: 48″ AFF');
    dragTo(o, grip(o), 3, -7, L, H, 'x');
    expect(o.position).toBe(23);
    expect(o.elevation).toBe(48);
    expect(dragReadout(o, 'x')).toBe('Outlet: ℄ 23″ from the left corner');
    expect(dragGuide(o, 'x', L, H)).toContain('y1="48"');
    expect(dragGuide(o, 'y', L, H)).toContain('x1="23"');
  });
});
