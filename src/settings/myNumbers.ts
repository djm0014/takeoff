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
  /** Your set's name ("Moore Remodeling standard"); blank = "My numbers". */
  name?: string;
  /** Which set the app uses (owner, Dec 13): Default is always there to go back to. Missing = yours. */
  use?: 'default' | 'mine';
}

export const MY_NUMBERS_NAME = 'My numbers';

/** True once anything differs from Default: only then is there a set of your own. */
export function hasMine(m: MyNumbers): boolean {
  return Object.keys(m.values).length > 0 || m.off.length > 0;
}

export function setName(m: MyNumbers): string {
  return m.name?.trim() || MY_NUMBERS_NAME;
}

/** Your set is in use: it exists and Default isn't picked. */
export function usingMine(m: MyNumbers): boolean {
  return hasMine(m) && m.use !== 'default';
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
    const out: MyNumbers = { values, off };
    if (typeof v?.name === 'string' && v.name.trim()) out.name = v.name.slice(0, 60);
    if (v?.use === 'default') out.use = 'default';
    return out;
  } catch {
    return { values: {}, off: [] };
  }
}

export function saveMyNumbers(m: MyNumbers): void {
  try {
    if (!hasMine(m) && !m.name?.trim()) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, JSON.stringify(m));
  } catch {
    /* private mode */
  }
}

export type PlanRules = { [K in RuleName]: Rule } & { off: (checkId: string) => boolean };

/** The numbers the floor plan checks use: yours where set, else the standard. */
export function planRules(saved: MyNumbers = loadMyNumbers()): PlanRules {
  const m = usingMine(saved) ? saved : EMPTY;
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
