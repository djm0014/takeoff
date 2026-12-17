/**
 * The floor plan's readout (owner, Dec 9, from the "Fresh look" mockup): what's
 * under the drawing outside Build. Walls (number, what's on it, length), In the
 * room (each thing's size, written one way, and the number that matters most),
 * MEP (each point with where it is). Read only: Build edits.
 */
import type { Item, JobDoc, Wall } from '../data/model';
import { formatInches } from '../lib/inches';
import { visibleIn, type PlanView } from './draw';
import { ITEM_NAMES, isPlanItem, toiletCenter, type PlanItemType } from './items';
import { isPoint, pointInfo, pointName, type PointInfo } from './points';
import { minorWall, roomWalls } from './room';
import { pointWords } from './pointDetail';
import { wallName } from './wallNames';
import { readVanity, vanityItemOf, vanityOutletPoints } from '../vanity/bind';

export interface ReadRow {
  /** Wall number tag, walls only. */
  tag?: string;
  title: string;
  sub: string;
  /** The size or length at the end of the line. */
  end: string;
  /** What a tap shows: a wall ('wall:<id>'), a wall's vanity tab ('vanity:<id>') or an item's id. */
  open: string;
  defaults?: number;
}

const inch = (v: number) => formatInches(v);
/** Lengths at the end of a wall row: 4' 9", plain inches under 2′. */
// Plain marks: the app font has no ′ and shows a gap (as on paper, Dec 8).
export const wallLength = (v: number): string => (v >= 24 ? formatInches(v, { feet: true }).replace("'-", "' ").replace('″', '"') : inch(v));

/** The plan's things (no points) on this wall, in the view. */
function thingsOn(doc: JobDoc, w: Wall, view: PlanView): (Item & { type: PlanItemType })[] {
  return doc.items.filter((it) => it.wallId === w.id && isPlanItem(it) && visibleIn(view, it)).sort((a, b) => a.position - b.position) as (Item & { type: PlanItemType })[];
}
function pointsOn(doc: JobDoc, w: Wall, view: PlanView): Item[] {
  const pts = doc.items.filter((it) => it.wallId === w.id && isPoint(it) && visibleIn(view, it));
  for (const vo of vanityOutlets(doc, w)) if (visibleIn(view, vo)) pts.push(vo);
  return pts.sort((a, b) => a.position - b.position);
}
/** The vanity tab's outlets (vanity, bidet, wall), kept with the vanity's settings: plain outlets (owner, Dec 11). */
function vanityOutlets(doc: JobDoc, w: Wall): Item[] {
  if (!vanityItemOf(doc, w.id)) return [];
  return vanityOutletPoints(readVanity(doc, w.id), w.id);
}

const plural = (n: string): string => (/(x|ch|sh|s)$/.test(n) ? n + 'es' : /[^aeiou]y$/.test(n) ? n.slice(0, -1) + 'ies' : n + 's');

/** "2 outlets, valve" from a list of names. */
export function tally(names: string[]): string {
  const counts = new Map<string, number>();
  for (const n of names) counts.set(n, (counts.get(n) ?? 0) + 1);
  return [...counts]
    .map(([n, k]) => {
      const low = n.charAt(0).toLowerCase() + n.slice(1);
      return k > 1 ? `${k} ${plural(low)}` : low;
    })
    .join(', ')
    .replace(/^./, (c) => c.toUpperCase());
}

export function wallRows(doc: JobDoc, roomId: string, view: PlanView): ReadRow[] {
  return roomWalls(doc, roomId)
    .filter((w) => !minorWall(doc, w))
    .map((w) => {
      const things = thingsOn(doc, w, view);
      const pts = pointsOn(doc, w, view);
      return {
        tag: String(w.number),
        // Its name (owner, Dec 9), then what's on it.
        title: wallName(doc, w),
        sub:
          [things.length ? tally(things.map((t) => ITEM_NAMES[t.type])) : '', pts.length ? tally(pts.map((p) => pointName(p))) : '']
            .filter(Boolean)
            .join(' · ') || 'Nothing on it',
        end: w.length > 0 ? wallLength(w.length) : '—',
        open: `wall:${w.id}`,
      };
    });
}

/** One rule for sizes (owner, Dec 9: "an object gets its length and width. the door gets its width."). */
export function sizeOf(it: Item): string {
  if (it.type === 'bulkhead' && Array.isArray(it.props.shape)) return `${inch(it.elevation ?? 0)} AFF`;
  if (it.type === 'door') return inch(typeof it.props.size === 'number' ? it.props.size : it.width);
  if (it.type === 'window' || it.type === 'mirror' || it.type === 'medicine-cabinet') return it.height ? `${inch(it.width)} × ${inch(it.height)}` : inch(it.width);
  if (it.type === 'toilet') return `${inch(typeof it.props.roughIn === 'number' ? it.props.roughIn : 12)} RI`;
  return it.depth ? `${inch(it.width)} × ${inch(it.depth)}` : inch(it.width);
}

/** The number that matters most for each kind of thing. */
function keyLine(it: Item, w: Wall): string {
  const parts = [`Wall ${w.number}`];
  const fromLeft = (u: number) => `${inch(u)} from the left`;
  switch (it.type) {
    case 'tub':
    case 'shower': {
      if (it.position < 0.5 && Math.abs(it.position + it.width - w.length) < 0.5) parts.push('wall to wall');
      else parts.push(fromLeft(it.position));
      if (it.type === 'tub') parts.push(`drain ${it.props.drain === 'right' ? 'right' : 'left'}`);
      break;
    }
    case 'toilet':
      parts.push(`${inch(toiletCenter(it))} to center from the left`);
      break;
    case 'vanity':
      parts.push(`centered ${inch(it.position + it.width / 2)} from the left`);
      if (it.height) parts.push(`${inch(it.height)} tall`);
      break;
    case 'door':
      parts.push(`swings ${it.props.swing === 'out' ? 'out' : 'in'}, hinge ${it.props.hinge === 'right' ? 'right' : 'left'}`);
      break;
    case 'bulkhead':
      parts.push(Array.isArray(it.props.shape) ? `outline, ${(it.props.shape as unknown[]).length} sides` : it.props.full ? 'full length' : fromLeft(it.position), `bottom ${inch(it.elevation ?? 0)} AFF`);
      if (it.props.across) parts.push('to the far wall');
      break;
    case 'window':
    case 'mirror':
    case 'medicine-cabinet':
      if (it.elevation != null) parts.push(`${it.type === 'window' ? 'sill' : 'bottom'} ${inch(it.elevation)} AFF`);
      break;
  }
  return parts.join(' · ');
}

export function thingRows(doc: JobDoc, roomId: string, view: PlanView): ReadRow[] {
  const ws = roomWalls(doc, roomId);
  const order = ['tub', 'shower', 'toilet', 'vanity', 'mirror', 'medicine-cabinet', 'door', 'window', 'bulkhead'];
  const out: ReadRow[] = [];
  for (const type of order)
    for (const w of ws)
      for (const it of thingsOn(doc, w, view).filter((t) => t.type === type))
        out.push({ title: ITEM_NAMES[it.type] + (view === 'design' && it.status === 'new' ? ' (new)' : view === 'demo' && it.status === 'remove' ? ' (out)' : ''), sub: keyLine(it, w), end: sizeOf(it), open: it.id, defaults: it.defaults?.length ?? 0 });
  return out;
}

export interface MepGroup {
  trade: PointInfo['trade'];
  title: string;
  rows: ReadRow[];
}

/** Every point, by trade, with where it is. */
export function mepGroups(doc: JobDoc, roomId: string, view: PlanView): MepGroup[] {
  const ws = roomWalls(doc, roomId);
  const trades: [PointInfo['trade'], string][] = [
    ['electrical', 'Electrical'],
    ['plumbing', 'Plumbing'],
    ['mechanical', 'Mechanical'],
  ];
  return trades
    .map(([trade, title]) => {
      const rows: ReadRow[] = [];
      for (const w of ws)
        for (const p of pointsOn(doc, w, view).filter((x) => pointInfo(x).trade === trade)) {
          const info = pointInfo(p);
          const where = info.place === 'wall' ? `${inch(p.elevation ?? 0)} AFF` : `${inch(p.depth)} out from the wall`;
          const status = view === 'design' && p.status === 'new' ? ' (new)' : view === 'demo' && p.status === 'remove' ? ' (cap)' : '';
          // The vanity tab's outlets open its wall's vanity tab, where they live; "by the vanity" is only a way finder.
          const open = p.id.startsWith('vanity-outlet:') ? `vanity:${w.id}` : p.id;
          const at = typeof p.props.at === 'string' ? `${p.props.at} · ` : '';
          rows.push({ title: pointWords(p) + status, sub: `Wall ${w.number} · ${at}${inch(p.position)} from the left · ${where}`, end: '', open });
        }
      return { trade, title, rows };
    })
    .filter((g) => g.rows.length);
}
