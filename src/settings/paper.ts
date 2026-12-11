/**
 * Paper size and scale (owner, Dec 11, 2026: "what happens when the user wants
 * to print 11x17 or 24x18? ... an economical option might be simple 8.5x11
 * with a 'to fit' option for plans and elevations. some may want a scale for
 * sure. but some may want to max out the drawing on a printer they have at
 * home."). Kept on this phone for every job, like the title block. The
 * drawings screen can change both for one set without changing these.
 *
 * On bigger paper the title block keeps its printed size; the drawing gets the
 * extra room.
 */

export type PaperKey = 'letter' | 'tabloid' | 'archC' | 'archD';
export type ScaleMode = 'scale' | 'fit';

/** Sizes in inches, portrait (short side first). */
export const PAPERS: { key: PaperKey; label: string; w: number; h: number; hint: string }[] = [
  { key: 'letter', label: '8½×11', w: 8.5, h: 11, hint: 'Any home or office printer' },
  { key: 'tabloid', label: '11×17', w: 11, h: 17, hint: 'Office printers with a big tray' },
  { key: 'archC', label: '18×24', w: 18, h: 24, hint: 'Print shop or plotter' },
  { key: 'archD', label: '24×36', w: 24, h: 36, hint: 'Print shop or plotter (full size plans)' },
];

export const SCALE_MODES: { key: ScaleMode; label: string; hint: string }[] = [
  { key: 'scale', label: 'Standard scale', hint: "The biggest architect’s scale that fits (½″ = 1'-0″ and so on), with a scale bar. For people who scale off the sheet." },
  { key: 'fit', label: 'To fit', hint: 'The drawing as big as the page allows. Not to scale: the written dimensions govern. No scale bar.' },
];

export interface PaperSettings {
  paper: PaperKey;
  mode: ScaleMode;
}

export const paperOf = (k: PaperKey) => PAPERS.find((p) => p.key === k) ?? PAPERS[0]!;

export const defaultPaper = (): PaperSettings => ({ paper: 'letter', mode: 'scale' });

export function cleanPaper(raw: unknown): PaperSettings {
  const d = defaultPaper();
  if (!raw || typeof raw !== 'object') return d;
  const r = raw as Partial<PaperSettings>;
  return {
    paper: PAPERS.some((p) => p.key === r.paper) ? (r.paper as PaperKey) : d.paper,
    mode: SCALE_MODES.some((m) => m.key === r.mode) ? (r.mode as ScaleMode) : d.mode,
  };
}

const KEY = 'paper';

export function loadPaper(): PaperSettings {
  try {
    return cleanPaper(JSON.parse(localStorage.getItem(KEY) ?? 'null'));
  } catch {
    return defaultPaper();
  }
}

export function savePaper(p: PaperSettings): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    /* private mode or full: kept until the app closes */
  }
}
