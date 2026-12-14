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

/**
 * Starting heights (owner, Dec 13): where a new thing starts, AFF. A thing already placed keeps its
 * number; a change on one job stays on that job. One number feeds both the floor plan's points
 * and the vanity wall, so the two always start alike.
 */
export interface StartDef {
  id: string;
  name: string;
  group: 'Electrical' | 'Plumbing' | 'Vanity wall';
  std: number;
  /** Plain words on what it is measured to. */
  to: string;
}

export const START_HEIGHTS = [
  { id: 'outlet', name: 'Outlet', group: 'Electrical', std: 42, to: 'Center of the box, AFF. Outlets on the plan and the vanity outlet.' },
  { id: 'lowOutlet', name: 'Low wall outlet', group: 'Electrical', std: 16, to: 'Center of the box, AFF. The vanity wall’s outlet near the floor.' },
  { id: 'bidet', name: 'Bidet outlet', group: 'Electrical', std: 20, to: 'Center of the box, AFF, beside the toilet.' },
  { id: 'switch', name: 'Switch', group: 'Electrical', std: 48, to: 'Center of the box, AFF.' },
  { id: 'wallLight', name: 'Wall light', group: 'Electrical', std: 80, to: 'Center of the box, AFF.' },
  { id: 'sinkDrain', name: 'Sink drain', group: 'Plumbing', std: 19, to: 'Center of the drain at the wall, AFF.' },
  { id: 'sinkSupply', name: 'Sink supplies', group: 'Plumbing', std: 22, to: 'Center of the stub-outs, AFF.' },
  { id: 'toiletSupply', name: 'Toilet supply', group: 'Plumbing', std: 8, to: 'Center of the stub-out, AFF.' },
  { id: 'tubValve', name: 'Tub valve', group: 'Plumbing', std: 28, to: 'Center of the valve, AFF.' },
  { id: 'showerValve', name: 'Shower valve', group: 'Plumbing', std: 48, to: 'Center of the valve, AFF.' },
  { id: 'head', name: 'Shower head', group: 'Plumbing', std: 80, to: 'Shower arm outlet, AFF.' },
  // The job's Standard preset sets this on a new vanity wall (32″); yours wins.
  { id: 'counter', name: 'Counter height', group: 'Vanity wall', std: 32, to: 'Top of the counter, AFF.' },
] as const satisfies readonly StartDef[];

export type StartId = (typeof START_HEIGHTS)[number]['id'];
const START_IDS = new Set<string>(START_HEIGHTS.map((d) => d.id));

export interface MyNumbers {
  /** Your starting heights, where they differ from Default. */
  starts?: Partial<Record<StartId, number>>;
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
  return Object.keys(m.values).length > 0 || m.off.length > 0 || Object.keys(m.starts ?? {}).length > 0;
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
    const starts: MyNumbers['starts'] = {};
    for (const [k, n] of Object.entries(v?.starts ?? {})) {
      if (START_IDS.has(k) && typeof n === 'number' && n > 0 && n < 120) starts[k as StartId] = n;
    }
    if (Object.keys(starts).length) out.starts = starts;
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

/** Where a new thing starts: yours when your numbers are in use, else Default. */
export function startOf(id: StartId, saved: MyNumbers = loadMyNumbers()): number {
  const mine = usingMine(saved) ? saved.starts?.[id] : undefined;
  return mine ?? START_HEIGHTS.find((d) => d.id === id)!.std;
}

/** "Code · IRC P2705.1", "Carried over from the old tool". */
export function ruleSource(rule: RuleName): string {
  const key = PLAN_RULES[rule].key;
  if (!key) return 'Carried over from the old layout tool';
  const row = keyDimension(key);
  return [row.basis, row.source].filter(Boolean).join(' · ');
}

export { EMPTY as MY_NUMBERS_EMPTY };

/** Your starting heights, only where yours differ and are in use (for a new vanity wall). */
export function myStarts(saved: MyNumbers = loadMyNumbers()): Partial<Record<StartId, number>> {
  return usingMine(saved) ? { ...(saved.starts ?? {}) } : {};
}
