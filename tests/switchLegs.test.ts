import { describe, expect, it } from 'vitest';
import { newPoint, POINTS } from '../src/plan/points';
import { autoSwitch, controlsOf, legChain, legPath, switchesFor, toggleControl } from '../src/plan/switchLegs';
import type { JobDoc } from '../src/data/model';

const doc = (items: ReturnType<typeof newPoint>[]) => ({ items }) as unknown as JobDoc;

describe('overhead lights', () => {
  it('are ceiling points on the electrical plan', () => {
    for (const k of ['ceilingLight', 'recessed', 'pendant'] as const) {
      expect(POINTS[k].place).toBe('ceiling');
      expect(POINTS[k].trade).toBe('electrical');
    }
    const p = newPoint('recessed', 'w1', 'new', 30, 40);
    expect(p.depth).toBe(40);
    expect(p.elevation).toBeNull();
  });
});

describe('switch legs', () => {
  it('a switch turns fixtures on and off', () => {
    const sw = newPoint('switch', 'w1', 'new', 10, 48);
    const a = newPoint('recessed', 'w1', 'new', 30, 40);
    toggleControl(sw, a.id);
    expect(controlsOf(sw)).toEqual([a.id]);
    expect(switchesFor(doc([sw, a]), a)).toEqual([sw]);
    toggleControl(sw, a.id);
    expect(controlsOf(sw)).toEqual([]);
    expect('controls' in sw.props).toBe(false);
  });

  it('a new light goes on the only switch of its kind of work', () => {
    const sw = newPoint('switch', 'w1', 'new', 10, 48);
    const old = newPoint('switch', 'w2', 'existing', 10, 48);
    const a = newPoint('pendant', 'w1', 'new', 30, 40);
    autoSwitch(doc([sw, old, a]), a);
    expect(controlsOf(sw)).toEqual([a.id]);
    expect(controlsOf(old)).toEqual([]);
    const b = newPoint('pendant', 'w1', 'new', 30, 40);
    const sw2 = newPoint('switch', 'w3', 'new', 10, 48);
    autoSwitch(doc([sw, sw2, b]), b);
    expect(controlsOf(sw)).not.toContain(b.id);
  });

  it('runs from the switch to the nearest fixture, then fixture to fixture', () => {
    const runs = legChain({ x: 0, y: 0 }, [{ x: 100, y: 0 }, { x: 10, y: 0 }, { x: 50, y: 0 }]);
    expect(runs.map(([a, b]) => [a.x, b.x])).toEqual([
      [0, 10],
      [10, 50],
      [50, 100],
    ]);
  });

  it('draws a curve bowed off the straight line', () => {
    expect(legPath({ x: 0, y: 0 }, { x: 100, y: 0 })).toBe('M0 0Q50 40 100 0');
  });
});
