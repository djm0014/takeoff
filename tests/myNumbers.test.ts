import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { myStarts, startOf, hasMine, loadMyNumbers, planRules, PLAN_CHECKS, ruleSource, saveMyNumbers, setName, usingMine } from '../src/settings/myNumbers';
import { PLAN_RULES } from '../src/plan/rules';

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

describe('my numbers', () => {
  it('uses the standard until you change it', () => {
    const R = planRules();
    expect(R.toiletSide.value).toBe(15);
    expect(R.off('toiletSide')).toBe(false);
  });

  it('uses your number and keeps the sheet row', () => {
    saveMyNumbers({ values: { toiletSide: 16, toiletFront: 24 }, off: ['tubFront'] });
    const R = planRules();
    expect(R.toiletSide).toEqual({ value: 16, key: PLAN_RULES.toiletSide.key });
    expect(R.toiletFront.value).toBe(24);
    expect(R.sinkFront.value).toBe(21);
    expect(R.off('tubFront')).toBe(true);
  });

  it('Default can be picked without losing yours', () => {
    saveMyNumbers({ values: { toiletFront: 24 }, off: ['tubFront'], name: 'Moore standard', use: 'default' });
    const m = loadMyNumbers();
    expect(hasMine(m)).toBe(true);
    expect(usingMine(m)).toBe(false);
    expect(planRules().toiletFront.value).toBe(21);
    expect(planRules().off('tubFront')).toBe(false);
    saveMyNumbers({ ...m, use: undefined });
    expect(planRules().toiletFront.value).toBe(24);
    expect(setName(loadMyNumbers())).toBe('Moore standard');
    expect(setName({ values: {}, off: [] })).toBe('My numbers');
  });

  it('starting heights: yours when in use, Default otherwise', () => {
    expect(startOf('outlet')).toBe(42);
    saveMyNumbers({ values: {}, off: [], starts: { outlet: 44, sinkDrain: 20 } });
    expect(startOf('outlet')).toBe(44);
    expect(startOf('switch')).toBe(48);
    expect(myStarts()).toEqual({ outlet: 44, sinkDrain: 20 });
    saveMyNumbers({ ...loadMyNumbers(), use: 'default' });
    expect(startOf('outlet')).toBe(42);
    expect(myStarts()).toEqual({});
  });

  it('a new point and a new vanity wall start at your heights', async () => {
    const { TYPICAL } = await import('../src/plan/points');
    expect(TYPICAL.sinkDrain).toBe(19);
    saveMyNumbers({ values: {}, off: [], starts: { sinkDrain: 20, head: 84 } });
    expect(TYPICAL.sinkDrain).toBe(20);
    expect(TYPICAL.head).toBe(84);
  });

  it('drops anything it does not know', () => {
    mem.set('myNumbers', JSON.stringify({ values: { nope: 3, toiletSide: -1, sinkFront: 22 }, off: ['what', 'showerMin'], starts: { nope: 1, outlet: 300 } }));
    expect(loadMyNumbers()).toEqual({ values: { sinkFront: 22 }, off: ['showerMin'] });
  });

  it('clears the setting when nothing is yours', () => {
    saveMyNumbers({ values: { toiletSide: 16 }, off: [] });
    saveMyNumbers({ values: {}, off: [] });
    expect(mem.has('myNumbers')).toBe(false);
  });

  it('covers every rule and names its source', () => {
    const used = PLAN_CHECKS.flatMap((c) => c.numbers.map((n) => n.rule)).sort();
    expect(used).toEqual(Object.keys(PLAN_RULES).sort());
    expect(ruleSource('toiletSide')).toBe('Code · IRC P2705.1');
    expect(ruleSource('fixtureClearWidth')).toMatch(/old layout tool/);
  });
});
