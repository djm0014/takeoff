/**
 * Plumbing and electrical points (new, Nov 29, 2026): the toilet flange, drains,
 * supplies, valve, shower head, spout, light box, outlets and switch, each its
 * own item on a wall so it stays when its fixture is demoed and the design can
 * tie into it (plan: docs/combined-app-plan.md, "Existing, demo, design").
 *
 * Stored like other items: `position` is the point's center along its wall
 * from the left corner (width 0); a floor point (flange, tub or shower drain)
 * keeps its distance out from the wall in `depth`; a wall point keeps its
 * height above the floor in `elevation`. `props.kind` says what it is,
 * `props.of` the fixture it came with. Status: existing, new, or remove
 * (shown as "Cap": nothing goes there any more).
 */
import { DETAIL_FIELDS, lastMode } from './pointDetail';
import { newId, type Id, type Item, type ItemStatus, type JobDoc } from '../data/model';
import { geometry, roomWalls } from './room';
import { curbOut, curbRun, roughIn, toiletCenter } from './items';

export type PointKind = 'flange' | 'toiletSupply' | 'sinkDrain' | 'sinkHot' | 'sinkCold' | 'tubDrain' | 'showerDrain' | 'valve' | 'head' | 'handheld' | 'spout' | 'light' | 'outlet' | 'switch' | 'fan' | 'register' | 'ceilingLight' | 'recessed' | 'pendant';

/** MEP (owner, Dec 4): mechanical, electrical, plumbing, as on traditional plans. */
export type Trade = 'mechanical' | 'electrical' | 'plumbing';

/**
 * Which points a drawing shows: 'all' (the sheets, Demo), 'none' (MEP off), one trade, or the trades switched on
 * (owner, Dec 24: "each trade is an on off switch").
 */
export type MepOn = 'all' | 'none' | Trade | readonly Trade[];
/** True when this trade's points show. */
export const mepHas = (m: MepOn, t: Trade): boolean => m === 'all' || m === t || (typeof m !== 'string' && m.includes(t));
/** The trades switched on, or null for 'all' and 'none'. */
export const mepTrades = (m: MepOn): Trade[] | null => (m === 'all' || m === 'none' ? null : typeof m === 'string' ? [m] : m.length ? [...m] : null);

export interface PointInfo {
  name: string;
  /** One or two letters on the plan. */
  tag: string;
  /** Floor and ceiling points sit out from the wall (on the plan); wall points at a height. */
  place: 'floor' | 'wall' | 'ceiling';
  trade: Trade;
}

export const POINTS: Record<PointKind, PointInfo> = {
  flange: { name: 'Toilet flange', tag: 'F', place: 'floor', trade: 'plumbing' },
  toiletSupply: { name: 'Toilet supply', tag: 'S', place: 'wall', trade: 'plumbing' },
  sinkDrain: { name: 'Sink drain', tag: 'D', place: 'wall', trade: 'plumbing' },
  sinkHot: { name: 'Sink hot supply', tag: 'H', place: 'wall', trade: 'plumbing' },
  sinkCold: { name: 'Sink cold supply', tag: 'C', place: 'wall', trade: 'plumbing' },
  tubDrain: { name: 'Tub drain', tag: 'D', place: 'floor', trade: 'plumbing' },
  showerDrain: { name: 'Shower drain', tag: 'D', place: 'floor', trade: 'plumbing' },
  valve: { name: 'Valve', tag: 'V', place: 'wall', trade: 'plumbing' },
  head: { name: 'Shower head', tag: 'SH', place: 'wall', trade: 'plumbing' },
  handheld: { name: 'Handheld shower', tag: 'HH', place: 'wall', trade: 'plumbing' },
  spout: { name: 'Tub spout', tag: 'SP', place: 'wall', trade: 'plumbing' },
  light: { name: 'Light box', tag: 'L', place: 'wall', trade: 'electrical' },
  outlet: { name: 'Outlet', tag: 'O', place: 'wall', trade: 'electrical' },
  switch: { name: 'Switch', tag: 'SW', place: 'wall', trade: 'electrical' },
  // Mechanical (Dec 4): the exhaust fan in the ceiling, a heat or AC register in the floor.
  fan: { name: 'Exhaust fan', tag: 'EF', place: 'ceiling', trade: 'mechanical' },
  register: { name: 'Register', tag: 'R', place: 'floor', trade: 'mechanical' },
  // Overhead lighting (owner, Dec 11: "add overhead lighting into the electrical plan"), placed like the fan.
  ceilingLight: { name: 'Ceiling light', tag: 'CL', place: 'ceiling', trade: 'electrical' },
  recessed: { name: 'Recessed light', tag: 'RL', place: 'ceiling', trade: 'electrical' },
  pendant: { name: 'Pendant', tag: 'PL', place: 'ceiling', trade: 'electrical' },
};

/** What a switch can turn on: the lights, the light box, the fan. */
export const SWITCHED: PointKind[] = ['ceilingLight', 'recessed', 'pendant', 'light', 'fan'];

/** A floor or ceiling point: placed out from the wall rather than at a height. */
export const isOut = (info: PointInfo): boolean => info.place !== 'wall';
export const POINT_KINDS = Object.keys(POINTS) as PointKind[];

/** A handheld sits this far off the valve and shower head line (owner, Nov 29: "offset ... by 6”"). */
export const HANDHELD_OFFSET = 6;

export const isPoint = (it: Item): boolean => it.type === 'point';
export const kindOf = (it: Item): PointKind => (typeof it.props.kind === 'string' && it.props.kind in POINTS ? (it.props.kind as PointKind) : 'outlet');
export const pointInfo = (it: Item): PointInfo => POINTS[kindOf(it)];
export const pointName = (it: Item): string => pointInfo(it).name;
/** Points that came with this fixture. */
export const pointsOf = (doc: JobDoc, fixture: Item): Item[] => doc.items.filter((i) => isPoint(i) && i.props.of === fixture.id);

/** Status words for a point: removing one means capping it. */
export const POINT_STATUS: [ItemStatus, string][] = [
  ['existing', 'Existing'],
  ['new', 'New'],
  ['remove', 'Cap'],
];

/** A point on a wall: `at` along the wall from the left corner, `h` its height AFF (wall points) or `out` from the wall (floor points). */
export function newPoint(kind: PointKind, wallId: Id, status: ItemStatus, at: number, hOrOut: number, of?: Id): Item {
  const floor = POINTS[kind].place !== 'wall';
  return {
    id: newId(),
    wallId,
    type: 'point',
    status,
    position: Math.round(at * 16) / 16,
    width: 0,
    depth: floor ? Math.round(hOrOut * 16) / 16 : 0,
    height: null,
    elevation: floor ? null : Math.round(hOrOut * 16) / 16,
    label: '',
    // Simple or detailed: a new point starts the way the last one of its status was set (owner, Dec 9).
    props: { kind, ...(of ? { of } : {}), ...(DETAIL_FIELDS[kind] && lastMode(status === 'new' ? 'new' : 'existing') ? { detailed: true } : {}) },
  };
}

import { startOf } from '../settings/myNumbers';

/** Typical heights (Key Dimensions rows), where a new point starts. */
// Heights come from Bath settings → My numbers (starting heights, Dec 13), read when a point is made.
export const TYPICAL = {
  get toiletSupply() { return startOf('toiletSupply'); }, // about 8″ AFF, up to 6″ left of centerline
  toiletSupplyLeft: 6,
  get sinkDrain() { return startOf('sinkDrain'); }, // 18–20″ AFF; 19″ as the vanity wall has it
  get sinkSupply() { return startOf('sinkSupply'); }, // 20–22″ AFF, 4″ each side of centerline
  sinkSupplySide: 4,
  get tubValve() { return startOf('tubValve'); }, // about 28″ AFF
  get showerValve() { return startOf('showerValve'); }, // 48″ AFF typical
  get head() { return startOf('head'); }, // about 80″ AFF
  spoutOverRim: 4, // about 4″ above the tub rim
  tubDrainFromEnd: 7,
};

/**
 * The points a fixture usually has, where Key Dimensions puts them, for you
 * to measure and correct. A tub's valve, spout and head go on the wall at its
 * drain end, centered on its depth (as the framing plan has it) when that end
 * is against a wall.
 */
export function defaultPoints(doc: JobDoc, it: Item, status: ItemStatus): Item[] {
  const out: Item[] = [];
  const c = it.position + it.width / 2;
  switch (it.type) {
    case 'toilet': {
      const tc = toiletCenter(it);
      out.push(newPoint('flange', it.wallId, status, tc, roughIn(it), it.id));
      out.push(newPoint('toiletSupply', it.wallId, status, tc - TYPICAL.toiletSupplyLeft, TYPICAL.toiletSupply, it.id));
      break;
    }
    case 'vanity':
      out.push(newPoint('sinkDrain', it.wallId, status, c, TYPICAL.sinkDrain, it.id));
      out.push(newPoint('sinkHot', it.wallId, status, c - TYPICAL.sinkSupplySide, TYPICAL.sinkSupply, it.id));
      out.push(newPoint('sinkCold', it.wallId, status, c + TYPICAL.sinkSupplySide, TYPICAL.sinkSupply, it.id));
      break;
    case 'tub': {
      const right = it.props.drain === 'right';
      const dx = right ? it.position + it.width - TYPICAL.tubDrainFromEnd : it.position + TYPICAL.tubDrainFromEnd;
      out.push(newPoint('tubDrain', it.wallId, status, dx, it.depth / 2, it.id));
      const rim = typeof it.height === 'number' ? it.height : 15;
      const end = endWall(doc, it, right ? 'right' : 'left');
      if (end) {
        out.push(newPoint('valve', end.wallId, status, end.at, TYPICAL.tubValve, it.id));
        out.push(newPoint('spout', end.wallId, status, end.at, rim + TYPICAL.spoutOverRim, it.id));
        out.push(newPoint('head', end.wallId, status, end.at, TYPICAL.head, it.id));
      }
      break;
    }
    case 'shower':
      out.push(newPoint('showerDrain', it.wallId, status, c, it.depth / 2, it.id));
      // Which wall the valve goes on is asked; it starts on the shower's own wall, head in line above it.
      out.push(newPoint('valve', it.wallId, status, c, TYPICAL.showerValve, it.id));
      out.push(newPoint('head', it.wallId, status, c, TYPICAL.head, it.id));
      break;
  }
  return out;
}

/** The wall a tub's end runs into, and where along it the tub's depth is centered. */
export function endWall(doc: JobDoc, it: Item, side: 'left' | 'right'): { wallId: Id; at: number } | null {
  const room = doc.rooms[0];
  if (!room) return null;
  const walls = roomWalls(doc, room.id);
  const k = walls.findIndex((w) => w.id === it.wallId);
  const wall = walls[k];
  if (!wall) return null;
  let wg;
  try {
    wg = geometry(doc, room.id).walls[k];
  } catch {
    return null;
  }
  if (!wg) return null;
  if (side === 'left') {
    if (it.position > 1 || wg.leftCorner !== 'inside') return null;
    const w = walls[wg.leftNeighbor];
    return w ? { wallId: w.id, at: w.length - it.depth / 2 } : null;
  }
  if (it.position + it.width < wall.length - 1 || wg.rightCorner !== 'inside') return null;
  const w = walls[wg.rightNeighbor];
  return w ? { wallId: w.id, at: it.depth / 2 } : null;
}

/**
 * Where a tub or shower meets its end wall, along that wall: from the corner out past the curb (a shower's pan is
 * centered on `at`, its curb beyond, Dec 24).
 */
export function endSpan(doc: JobDoc, it: Item, side: 'left' | 'right'): { wallId: Id; at: number; a: number; b: number } | null {
  const e = endWall(doc, it, side);
  if (!e) return null;
  const a = e.at - it.depth / 2;
  const b = e.at + it.depth / 2;
  // The curb reaches this end wall only if its run does (a pony wall can take that end, Dec 25).
  const run = curbRun(it);
  const reaches = !run || (side === 'left' ? run.a <= it.position + 0.5 : run.b >= it.position + it.width - 0.5);
  const c = reaches ? curbOut(it) : 0;
  // A left end meets the wall's right corner, so the room side runs toward its left.
  return side === 'left' ? { ...e, a: a - c, b } : { ...e, a, b: b + c };
}

/** Where a point is, in words: "18″ AFF" or "12″ from the wall". */
export const pointHeightLabel = (it: Item) => (pointInfo(it).place !== 'wall' ? 'Out from the wall' : 'Height AFF');

/** The valve, spout, shower head and handheld: what moves when the valve goes to another wall. */
export const VALVE_SET: PointKind[] = ['valve', 'spout', 'head', 'handheld'];

export interface ValveSpot {
  key: 'back' | 'left' | 'right';
  label: string;
  wallId: Id;
  /** The valve's centerline along that wall. */
  at: number;
}

/**
 * Where a tub's or shower's valve can go (owner, Dec 11: "you should be able to
 * choose which wall the shower head and valve go on"): its own wall, centered on
 * it, or an end wall it runs into at an inside corner, centered on its depth.
 */
export function valveSpots(doc: JobDoc, it: Item): ValveSpot[] {
  const out: ValveSpot[] = [{ key: 'back', label: 'Back wall', wallId: it.wallId, at: it.position + it.width / 2 }];
  const l = endWall(doc, it, 'left');
  if (l) out.push({ key: 'left', label: 'Left end', ...l });
  const r = endWall(doc, it, 'right');
  if (r) out.push({ key: 'right', label: 'Right end', ...r });
  return out;
}

/** The spot the valve is at now, if it's on one of them. */
export function valveSpotOf(doc: JobDoc, it: Item): ValveSpot['key'] | null {
  const v = pointsOf(doc, it).find((p) => kindOf(p) === 'valve');
  if (!v) return null;
  return valveSpots(doc, it).find((s) => s.wallId === v.wallId)?.key ?? null;
}

/** Move the valve and what goes with it to a spot, centered there; the handheld keeps its offset from the head. */
export function moveValve(doc: JobDoc, it: Item, spot: ValveSpot): void {
  const set = pointsOf(doc, it).filter((p) => VALVE_SET.includes(kindOf(p)));
  const valve = set.find((p) => kindOf(p) === 'valve') ?? set[0];
  if (!valve) return;
  const shift = spot.at - valve.position;
  const moved = valve.wallId !== spot.wallId;
  for (const p of set) {
    p.position = Math.round((moved ? spot.at + (kindOf(p) === 'handheld' ? HANDHELD_OFFSET : 0) : p.position + shift) * 16) / 16;
    p.wallId = spot.wallId;
  }
}
