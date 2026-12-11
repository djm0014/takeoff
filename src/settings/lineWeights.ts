/**
 * Line weights on paper (owner, Dec 11, 2026: "the line weight visualizer is a
 * good place to start. I think it will grow as time goes on"). Three pens, the
 * same on every sheet, plans and elevations alike, and the same thickness at any
 * scale or paper size. Kept on this phone. The screen keeps its own lines.
 */

export type Weight = 'heavy' | 'medium' | 'light';

export const WEIGHTS: { key: Weight; label: string; what: string }[] = [
  { key: 'heavy', label: 'Heavy', what: 'Walls cut through on the plan, the outline of a wall in elevation' },
  { key: 'medium', label: 'Medium', what: 'Fixtures, cabinets, doors, windows, mirrors' },
  { key: 'light', label: 'Light', what: 'Dimensions, hidden and dashed lines, studs, leaders, door swings' },
];

/** Standard pen sizes, mm (the ones on a technical pen set). */
export const PENS = [0.09, 0.13, 0.18, 0.25, 0.3, 0.35, 0.5, 0.7, 1.0];

export type LineWeights = Record<Weight, number>;

export const STANDARD: LineWeights = { heavy: 0.5, medium: 0.3, light: 0.13 };

const KEY = 'lineWeights';

export function cleanWeights(raw: unknown): LineWeights {
  const out = { ...STANDARD };
  if (!raw || typeof raw !== 'object') return out;
  for (const w of WEIGHTS) {
    const v = (raw as Record<string, unknown>)[w.key];
    if (typeof v === 'number' && PENS.includes(v)) out[w.key] = v;
  }
  return out;
}

export function loadWeights(): LineWeights {
  try {
    return cleanWeights(JSON.parse(localStorage.getItem(KEY) ?? 'null'));
  } catch {
    return { ...STANDARD };
  }
}

export function saveWeights(lw: LineWeights): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(lw));
  } catch {
    /* private mode or full: kept until the app closes */
  }
}

/** The next pen up (+1) or down (-1). */
export function stepPen(mm: number, by: -1 | 1): number {
  const i = PENS.indexOf(mm);
  const j = Math.min(PENS.length - 1, Math.max(0, (i < 0 ? PENS.indexOf(0.3) : i) + by));
  return PENS[j]!;
}

/** Millimeters as page units (96 to the inch). */
export const mmToPx = (mm: number) => Math.round(((mm / 25.4) * 96) * 1000) / 1000;

/** The page's CSS variables for the three weights. */
export const weightVars = (lw: LineWeights) => `--lw-h:${mmToPx(lw.heavy)}px;--lw-m:${mmToPx(lw.medium)}px;--lw-l:${mmToPx(lw.light)}px`;

export const fmtMm = (mm: number) => `${mm.toFixed(2)} mm`;
