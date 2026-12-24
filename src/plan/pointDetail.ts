/**
 * Simple or detailed MEP points (owner, Dec 9: "when the user is adding these
 * points they can select 'simple' or 'detailed'. simple just says 'light box'
 * or 'outlet'. some may want to use simple nomenclature for existing
 * conditions to save time and detailed for specifying in the design").
 *
 * The owner's lists, nothing else for now. Kept on the point as
 * `props.detail` (the choices) and `props.detailed` (true = show them).
 */
import type { Item } from '../data/model';
import { kindOf, pointName, type PointKind } from './points';
import { formatInches, parseInches } from '../lib/inches';

export interface DetailField {
  key: string;
  label: string;
  /** Choices, 'number' for a typed number (fan CFM), or 'inches' for a length (the fan's box). */
  options: [string, string][] | 'number' | 'inches';
  unit?: string;
}

const GANGS: DetailField = { key: 'gangs', label: 'Gangs', options: [['1', '1'], ['2', '2'], ['3', '3']] };
const SUPPLY: DetailField[] = [
  { key: 'size', label: 'Size', options: [['1/2', '1/2″'], ['3/8', '3/8″']] },
  { key: 'material', label: 'Pipe', options: [['copper', 'Copper'], ['pex', 'PEX'], ['steel', 'Steel'], ['cpvc', 'CPVC']] },
];
const DRAIN: DetailField[] = [{ key: 'size', label: 'Size', options: [['1 1/2', '1 1/2″'], ['2', '2″']] }];

/** What can be said about each kind (the owner's list, Dec 9). Kinds not here have no details (valve: "just leave as valve"). */
export const DETAIL_FIELDS: Partial<Record<PointKind, DetailField[]>> = {
  outlet: [GANGS, { key: 'type', label: 'Type', options: [['standard', 'Standard'], ['gfci', 'GFCI'], ['afci', 'AFCI']] }],
  switch: [GANGS, { key: 'type', label: 'Type', options: [['toggle', 'Toggle'], ['rocker', 'Rocker'], ['dimmer', 'Dimmer'], ['timer', 'Fan timer']] }],
  light: [
    { key: 'shape', label: 'Box', options: [['round', 'Round'], ['square', 'Square']] },
    { key: 'feeds', label: 'Feeds', options: [['vanity', 'Vanity light'], ['sconce', 'Sconce'], ['ceiling', 'Ceiling light']] },
  ],
  toiletSupply: SUPPLY,
  sinkHot: SUPPLY,
  sinkCold: SUPPLY,
  sinkDrain: DRAIN,
  tubDrain: DRAIN,
  showerDrain: DRAIN,
  fan: [
    { key: 'cfm', label: 'CFM', options: 'number' },
    { key: 'duct', label: 'Duct', options: [['4', '4″'], ['6', '6″']] },
    // The housing's rough opening (owner, Dec 24, docs/mep-dimensions.md: "if rough-in is known and input, dimension
    // the box shape"): along its wall, and out from it.
    { key: 'boxW', label: 'Box, along the wall', options: 'inches' },
    { key: 'boxL', label: 'Box, out from the wall', options: 'inches' },
  ],
};

export const detailFields = (it: Item): DetailField[] => DETAIL_FIELDS[kindOf(it)] ?? [];
export const hasDetails = (it: Item): boolean => detailFields(it).length > 0;
export const isDetailed = (it: Item): boolean => hasDetails(it) && it.props.detailed === true;
export function detailOf(it: Item): Record<string, string> {
  const d = it.props.detail;
  return d && typeof d === 'object' ? (d as Record<string, string>) : {};
}
export function setDetail(it: Item, key: string, value: string | null): void {
  const d = { ...detailOf(it) };
  if (value === null || value === '') delete d[key];
  else d[key] = value;
  it.props.detail = d;
}
export function setDetailed(it: Item, on: boolean): void {
  if (on) it.props.detailed = true;
  else delete it.props.detailed;
}

const label = (f: DetailField, v: string | undefined): string | null => {
  if (!v) return null;
  if (f.options === 'number') return `${v}${f.key === 'cfm' ? ' CFM' : ''}`;
  if (f.options === 'inches') return `${v}″`;
  return f.options.find(([k]) => k === v)?.[1] ?? null;
};

/**
 * The point in words. Simple: its name. Detailed: what was picked, in trade
 * words: "2-gang GFCI outlet", "Round box · vanity light", "Sink hot supply ·
 * 1/2″ PEX", "Tub drain · 1 1/2″", "Exhaust fan · 80 CFM · 4″ duct".
 */
export function pointWords(it: Item): string {
  const name = pointName(it);
  if (!isDetailed(it)) return name;
  const d = detailOf(it);
  const kind = kindOf(it);
  const f = (key: string) => {
    const field = detailFields(it).find((x) => x.key === key)!;
    return label(field, d[key]);
  };
  if (kind === 'outlet' || kind === 'switch') {
    const g = d.gangs ? `${d.gangs}-gang` : null;
    const t0 = f('type');
    const t = t0 && !/^[A-Z]+$/.test(t0) ? t0.toLowerCase() : t0; // GFCI, AFCI stay capitals
    const noun = kind === 'outlet' ? 'outlet' : 'switch';
    const words = [g, t === 'standard' ? null : t, kind === 'switch' && t === 'fan timer' ? null : noun].filter(Boolean).join(' ');
    return words.charAt(0).toUpperCase() + words.slice(1);
  }
  if (kind === 'light') {
    const shape = f('shape');
    return [shape ? `${shape} light box` : name, f('feeds')?.toLowerCase()].filter(Boolean).join(' · ');
  }
  if (kind === 'toiletSupply' || kind === 'sinkHot' || kind === 'sinkCold') {
    const pipe = [f('size'), f('material')].filter(Boolean).join(' ');
    return pipe ? `${name} · ${pipe}` : name;
  }
  const box = fanBox(it);
  const rest = detailFields(it)
    .filter((x) => x.key !== 'boxW' && x.key !== 'boxL')
    .map((x) => (x.key === 'duct' ? (f('duct') ? `${f('duct')} duct` : null) : f(x.key)))
    .concat(box ? [`${fmtIn(box.w)} × ${fmtIn(box.l)} box`] : [])
    .filter(Boolean);
  return rest.length ? `${name} · ${rest.join(' · ')}` : name;
}

/** The exhaust fan's box (both sides typed, Detailed on), in inches: `w` along its wall, `l` out from it. */
export function fanBox(it: Item): { w: number; l: number } | null {
  if (kindOf(it) !== 'fan' || !isDetailed(it)) return null;
  const d = detailOf(it);
  const w = parseInches(d.boxW ?? '');
  const l = parseInches(d.boxL ?? '');
  return w && l && w > 0 && l > 0 ? { w, l } : null;
}
const fmtIn = (v: number) => formatInches(v);

/** The last choice per view, so existing points can start simple and design points detailed. Kept on this phone. */
const MODE_KEY = 'bathroom-tools:point-detail';
export function lastMode(view: string): boolean {
  try {
    return (JSON.parse(localStorage.getItem(MODE_KEY) ?? '{}') as Record<string, boolean>)[view] === true;
  } catch {
    return false;
  }
}
export function rememberMode(view: string, detailed: boolean): void {
  try {
    const m = JSON.parse(localStorage.getItem(MODE_KEY) ?? '{}') as Record<string, boolean>;
    m[view] = detailed;
    localStorage.setItem(MODE_KEY, JSON.stringify(m));
  } catch {
    /* fine without */
  }
}
