/**
 * My numbers (owner, Dec 4/10/12; first part Dec 13): your own clearance checks, kept on this
 * phone in Bath settings. "this isn't an architect stamping app but a way for builders to keep
 * rules and applicable codes within reach." Each floor plan check can take your number (toilet
 * side room 15″ → 16″) or be turned off; the standard number and where it comes from stay shown.
 * Starting numbers (outlet, vanity, mirror heights) come next.
 */
import { keyDimension } from '../data/keyDimensions';
import { PLAN_RULES, type Rule } from '../plan/rules';

export type RuleName = keyof typeof PLAN_RULES;

/** One check as the builder sees it: a name and the numbers it uses. */
export interface CheckDef {
  id: string;
  name: string;
  numbers: { rule: RuleName; label: string; unit?: 'sq in' }[];
}

export const PLAN_CHECKS: CheckDef[] = [
  { id: 'toiletSide', name: 'Toilet: room each side of center', numbers: [{ rule: 'toiletSide', label: 'Each side' }] },
  {
    id: 'toiletFront',
    name: 'Toilet: clear floor in front',
    numbers: [
      { rule: 'toiletFront', label: 'In front' },
      { rule: 'fixtureClearWidth', label: 'Width (toilet and sink)' },
    ],
  },
  { id: 'sinkFront', name: 'Sink: clear floor in front', numbers: [{ rule: 'sinkFront', label: 'In front' }] },
  {
    id: 'tubFront',
    name: 'Tub: clear floor in front',
    numbers: [
      { rule: 'tubFront', label: 'In front' },
      { rule: 'tubFrontWidth', label: 'Width' },
    ],
  },
  { id: 'showerFront', name: 'Shower: clear floor in front of the opening', numbers: [{ rule: 'showerFront', label: 'In front' }] },
  {
    id: 'showerMin',
    name: 'Shower: smallest size',
    numbers: [
      { rule: 'showerMinSide', label: 'Each way' },
      { rule: 'showerMinArea', label: 'Floor area', unit: 'sq in' },
    ],
  },
];

export interface MyNumbers {
  /** Your number for a rule, where it differs from the standard. */
  values: Partial<Record<RuleName, number>>;
  /** Checks turned off, by CheckDef id. */
  off: string[];
}

const KEY = 'myNumbers';
const EMPTY: MyNumbers = { values: {}, off: [] };

export function loadMyNumbers(): MyNumbers {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<MyNumbers> | null;
    const values: MyNumbers['values'] = {};
    for (const [k, n] of Object.entries(v?.values ?? {})) {
      if (k in PLAN_RULES && typeof n === 'number' && n > 0) values[k as RuleName] = n;
    }
    const off = Array.isArray(v?.off) ? v!.off.filter((x): x is string => PLAN_CHECKS.some((c) => c.id === x)) : [];
    return { values, off };
  } catch {
    return { values: {}, off: [] };
  }
}

export function saveMyNumbers(m: MyNumbers): void {
  try {
    if (!Object.keys(m.values).length && !m.off.length) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, JSON.stringify(m));
  } catch {
    /* private mode */
  }
}

export type PlanRules = { [K in RuleName]: Rule } & { off: (checkId: string) => boolean };

/** The numbers the floor plan checks use: yours where set, else the standard. */
export function planRules(m: MyNumbers = loadMyNumbers()): PlanRules {
  const out = { off: (id: string) => m.off.includes(id) } as PlanRules;
  for (const [k, r] of Object.entries(PLAN_RULES) as [RuleName, Rule][]) {
    const mine = m.values[k];
    (out as Record<RuleName, Rule>)[k] = mine !== undefined ? { ...r, value: mine } : r;
  }
  return out;
}

/** "Code · IRC P2705.1", "Carried over from the old tool". */
export function ruleSource(rule: RuleName): string {
  const key = PLAN_RULES[rule].key;
  if (!key) return 'Carried over from the old layout tool';
  const row = keyDimension(key);
  return [row.basis, row.source].filter(Boolean).join(' · ');
}

export { EMPTY as MY_NUMBERS_EMPTY };
