/**
 * The title block, set up once and kept on this phone for every job
 * (localStorage, like the prices). Owner, Dec 11, 2026: "the title block should
 * be customizable. the user should be able to set it up however they like ...
 * some people who want a title block and some who do not care for it at all."
 *
 * Four styles (None, Simple, Strip, Band; new users start on Simple) and a list
 * of lines in three groups: the company (typed once), the job (filled in from
 * each job), and each sheet. Each line can be switched off and moved up or down
 * in its group. The date and the sheet number are always on.
 */

export type TbStyle = 'none' | 'simple' | 'strip' | 'band';
export type TbGroup = 'company' | 'job' | 'sheet';

export const STYLES: { key: TbStyle; label: string; hint: string }[] = [
  { key: 'none', label: 'None', hint: 'Just the drawing, the sheet number and the scale.' },
  { key: 'simple', label: 'Simple', hint: 'One line along the bottom: company, job, date, sheet. Takes the least room from the drawing.' },
  { key: 'strip', label: 'Strip', hint: 'A column down the right, the way architects do it. Room for a logo and status.' },
  { key: 'band', label: 'Band', hint: 'A full block across the bottom. Fits the general notes beside the job.' },
];

export const STATUSES = ['For pricing', 'For permit', 'Not for construction'];

/** A line in the title block. `text` is what was typed (company lines, drawn by, a line of your own) or the status picked. */
export interface TbLine {
  key: string;
  on: boolean;
  text?: string;
}

export interface TitleBlock {
  style: TbStyle;
  lines: TbLine[];
  /** The company logo, made small, as a PNG data URL. */
  logo?: string;
}

/** What each built-in line is: its group, its name on the setup screen, and whether it's typed there. */
export const LINE_INFO: Record<string, { group: TbGroup; label: string; typed?: string; hint?: string }> = {
  logo: { group: 'company', label: 'Logo' },
  company: { group: 'company', label: 'Company name', typed: 'Company name' },
  phone: { group: 'company', label: 'Phone', typed: 'Phone' },
  license: { group: 'company', label: 'License #', typed: 'License number' },
  email: { group: 'company', label: 'Email', typed: 'Email' },
  website: { group: 'company', label: 'Website', typed: 'Website' },
  job: { group: 'job', label: 'Job name', hint: 'From the job' },
  client: { group: 'job', label: 'Client and address', hint: 'From the job’s details' },
  room: { group: 'job', label: 'Room size', hint: 'From the floor plan' },
  status: { group: 'sheet', label: 'Status' },
  drawnBy: { group: 'sheet', label: 'Drawn by', typed: 'Initials' },
  general: { group: 'sheet', label: 'General notes', hint: 'Strip and Band only' },
};

export const GROUPS: { key: TbGroup; label: string }[] = [
  { key: 'company', label: 'Your company · set once' },
  { key: 'job', label: 'From each job · fills in' },
  { key: 'sheet', label: 'Each sheet' },
];

export const groupOf = (l: TbLine): TbGroup => LINE_INFO[l.key]?.group ?? 'sheet';
export const isCustom = (l: TbLine) => l.key.startsWith('custom:');

export function defaultTitleBlock(): TitleBlock {
  const on = (key: string, text?: string): TbLine => (text === undefined ? { key, on: true } : { key, on: true, text });
  return {
    style: 'simple',
    lines: [
      on('logo'),
      on('company', ''),
      on('phone', ''),
      on('license', ''),
      { key: 'email', on: false, text: '' },
      { key: 'website', on: false, text: '' },
      on('job'),
      on('client'),
      on('room'),
      on('status', STATUSES[0]),
      { key: 'drawnBy', on: false, text: '' },
      on('general'),
    ],
  };
}

const KEY = 'titleBlock';

/** Saved settings read back, with any line added since filled in from the defaults. */
export function cleanTitleBlock(raw: unknown): TitleBlock {
  const base = defaultTitleBlock();
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Partial<TitleBlock>;
  const style = STYLES.some((s) => s.key === r.style) ? (r.style as TbStyle) : base.style;
  const seen = new Set<string>();
  const lines: TbLine[] = [];
  for (const l of Array.isArray(r.lines) ? r.lines : []) {
    if (!l || typeof l.key !== 'string' || seen.has(l.key)) continue;
    if (!LINE_INFO[l.key] && !l.key.startsWith('custom:')) continue;
    seen.add(l.key);
    lines.push({ key: l.key, on: l.on !== false, ...(typeof l.text === 'string' ? { text: l.text } : {}) });
  }
  for (const l of base.lines) if (!seen.has(l.key)) lines.push(l);
  const out: TitleBlock = { style, lines: sortByGroup(lines) };
  if (typeof r.logo === 'string' && r.logo.startsWith('data:image/')) out.logo = r.logo;
  return out;
}

/** Lines kept in group order (company, job, sheet), each group's own order kept. */
export function sortByGroup(lines: TbLine[]): TbLine[] {
  const rank = (g: TbGroup) => GROUPS.findIndex((x) => x.key === g);
  return lines.map((l, i) => ({ l, i })).sort((a, b) => rank(groupOf(a.l)) - rank(groupOf(b.l)) || a.i - b.i).map((x) => x.l);
}

export function loadTitleBlock(): TitleBlock {
  try {
    return cleanTitleBlock(JSON.parse(localStorage.getItem(KEY) ?? 'null'));
  } catch {
    return defaultTitleBlock();
  }
}

export function saveTitleBlock(tb: TitleBlock): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(tb));
    return true;
  } catch {
    /* private mode or full (a big logo): kept until the app closes */
    return false;
  }
}

/** Move a line up (-1) or down (+1) within its group. */
export function moveLine(tb: TitleBlock, key: string, by: -1 | 1): TitleBlock {
  const lines = tb.lines.slice();
  const i = lines.findIndex((l) => l.key === key);
  if (i < 0) return tb;
  const g = groupOf(lines[i]!);
  let j = i + by;
  while (j >= 0 && j < lines.length && groupOf(lines[j]!) !== g) j += by;
  if (j < 0 || j >= lines.length) return tb;
  [lines[i], lines[j]] = [lines[j]!, lines[i]!];
  return { ...tb, lines };
}

/** A line of your own, at the end of "Each sheet". */
export function addLine(tb: TitleBlock, text: string): TitleBlock {
  const key = `custom:${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
  return { ...tb, lines: sortByGroup([...tb.lines, { key, on: true, text }]) };
}

export function removeLine(tb: TitleBlock, key: string): TitleBlock {
  return { ...tb, lines: tb.lines.filter((l) => l.key !== key) };
}

/** A line as it prints on a sheet, from the job. */
export interface TbJob {
  name: string;
  client: string;
  address: string;
  contractor: string;
  roomLine: string;
}

export interface TbText {
  key: string;
  text: string;
  /** Typed nothing yet: shown only in the setup preview, as a gray stand-in. */
  stand?: boolean;
}

/** The lines that are on, in order, as text (logo and general notes left out: they're drawn on their own). */
export function tbTexts(tb: TitleBlock, job: TbJob, standIns = false): TbText[] {
  const out: TbText[] = [];
  for (const l of tb.lines) {
    if (!l.on || l.key === 'logo' || l.key === 'general') continue;
    const typed = (l.text ?? '').trim();
    let t = '';
    let stand = '';
    switch (l.key) {
      case 'company':
        t = typed || job.contractor.trim();
        stand = '[Your company]';
        break;
      case 'phone':
        t = typed;
        stand = '[Phone]';
        break;
      case 'license':
        t = typed ? `Lic. ${typed}` : '';
        stand = 'Lic. [License #]';
        break;
      case 'email':
        t = typed;
        stand = '[Email]';
        break;
      case 'website':
        t = typed;
        stand = '[Website]';
        break;
      case 'job':
        t = job.name.trim();
        stand = '[Job name]';
        break;
      case 'client':
        t = [job.address, job.client].map((x) => x.trim()).filter(Boolean).join(' · ');
        stand = '[Address] · [Client]';
        break;
      case 'room':
        t = job.roomLine;
        break;
      case 'status':
        t = typed ? `STATUS: ${typed}` : '';
        break;
      case 'drawnBy':
        t = typed ? `Drawn by ${typed}` : '';
        stand = 'Drawn by [Initials]';
        break;
      default:
        t = typed;
    }
    if (t) out.push({ key: l.key, text: t });
    else if (standIns && stand) out.push({ key: l.key, text: stand, stand: true });
  }
  return out;
}

export const lineOn = (tb: TitleBlock, key: string) => tb.lines.some((l) => l.key === key && l.on);
