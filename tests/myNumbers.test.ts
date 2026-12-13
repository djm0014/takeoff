import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { hasMine, loadMyNumbers, planRules, PLAN_CHECKS, ruleSource, saveMyNumbers, setName, usingMine } from '../src/settings/myNumbers';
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

  it('drops anything it does not know', () => {
    mem.set('myNumbers', JSON.stringify({ values: { nope: 3, toiletSide: -1, sinkFront: 22 }, off: ['what', 'showerMin'] }));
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
