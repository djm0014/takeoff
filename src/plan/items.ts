/**
 * Doors, windows and fixtures on the floor plan: their fields, defaults and
 * footprints. Fields and defaults match the old Bathroom Floor Plan tool.
 *
 * Every item is stored the same way (position, width, depth along its wall);
 * the fields here translate to and from what you measure in the field, like a
 * toilet's centerline or a door's leaf size.
 */
import { newId, type Id, type Item, type ItemStatus } from '../data/model';
import { loadDoors } from '../settings/doors';

export const PLAN_ITEM_TYPES = ['door', 'window', 'tub', 'shower', 'toilet', 'vanity', 'mirror', 'medicine-cabinet', 'bulkhead'] as const;
export type PlanItemType = (typeof PLAN_ITEM_TYPES)[number];

export const ITEM_NAMES: Record<PlanItemType, string> = {
  door: 'Door',
  window: 'Window',
  tub: 'Tub',
  shower: 'Shower',
  toilet: 'Toilet',
  vanity: 'Vanity',
  mirror: 'Mirror',
  'medicine-cabinet': 'Medicine cabinet',
  bulkhead: 'Bulkhead',
};

export const isPlanItem = (it: Item): it is Item & { type: PlanItemType } =>
  (PLAN_ITEM_TYPES as readonly string[]).includes(it.type);
export const isFixture = (it: Item): boolean => ['tub', 'shower', 'toilet', 'vanity'].includes(it.type);
export const isOpening = (it: Item): boolean => it.type === 'door' || it.type === 'window';
/** Hung on the wall, off the floor: drawn on the wall's face, no clearance zone. */
export const isWallHung = (it: Item): boolean => it.type === 'mirror' || it.type === 'medicine-cabinet';

/** Toilet footprint: 20″ wide tank, bowl reaching rough-in + 17″ from the wall. */
export const TOILET_WIDTH = 20;
export const TOILET_REACH = 17;
/** A door's opening is the leaf plus 3/4″ jambs each side. */
export const DOOR_JAMBS = 1.5;

export interface NumberField {
  key: string;
  label: string;
  get(it: Item): number;
  set(it: Item, v: number): void;
}
export interface ChoiceField {
  key: string;
  label: string;
  options: [string, string][];
  get(it: Item): string;
  set(it: Item, v: string): void;
  /** Only shown when this says so (a shower's door side, only with a hinged door). */
  shown?(it: Item): boolean;
}

const num = (v: unknown, d = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : d);

const position: NumberField = {
  key: 'position',
  label: 'From left corner',
  get: (it) => it.position,
  set: (it, v) => (it.position = v),
};
const width = (label: string): NumberField => ({
  key: 'width',
  label,
  get: (it) => it.width,
  set: (it, v) => (it.width = v),
});
const depth: NumberField = { key: 'depth', label: 'Depth', get: (it) => it.depth, set: (it, v) => (it.depth = v) };

/** Mirror and medicine cabinet: measured by their centerline (what the vanity wall lines up on), size and bottom AFF. */
const wallHungFields: NumberField[] = [
  { key: 'center', label: 'Centerline from left corner', get: (it) => it.position + it.width / 2, set: (it, v) => (it.position = v - it.width / 2) },
  {
    key: 'width',
    label: 'Width',
    get: (it) => it.width,
    set: (it, v) => {
      const c = it.position + it.width / 2;
      it.width = v;
      it.position = c - v / 2;
    },
  },
  { key: 'height', label: 'Height', get: (it) => it.height ?? 0, set: (it, v) => (it.height = v) },
  { key: 'elevation', label: 'Bottom AFF', get: (it) => it.elevation ?? 0, set: (it, v) => (it.elevation = v) },
];

export const doorSize = (it: Item) => num(it.props.size, it.width - DOOR_JAMBS);
/** A door's casing width (owner, Dec 15): its own, else the Settings width. 0 = none. */
export const casingOf = (it: Item) => (typeof it.props.casing === 'number' ? (it.props.casing as number) : loadDoors().width);
/** The casing drawn on this door: Settings → Doors has casings showing, and it has one. */
export const casingShown = (it: Item) => (it.type === 'door' && loadDoors().casing ? casingOf(it) : 0);
/** How far a casing stands off the wall face. */
export const CASING_THICK = 0.75;
export const roughIn = (it: Item) => num(it.props.roughIn, 12);
export const toiletCenter = (it: Item) => it.position + it.width / 2;

export const NUMBER_FIELDS: Record<PlanItemType, NumberField[]> = {
  door: [
    { ...position, label: 'Jamb from left corner' },
    {
      key: 'size',
      label: 'Door size',
      get: doorSize,
      set: (it, v) => {
        it.props.size = v;
        it.width = v + DOOR_JAMBS;
      },
    },
    { key: 'casing', label: 'Casing width', get: casingOf, set: (it, v) => (it.props.casing = v) },
  ],
  window: [{ ...position, label: 'Opening from left corner' }, width('Opening width')],
  tub: [position, width('Length'), depth],
  shower: [position, width('Width'), { ...depth, label: 'Depth (wall to curb)' }],
  toilet: [
    {
      key: 'center',
      label: 'Centerline from left corner',
      get: toiletCenter,
      set: (it, v) => (it.position = v - it.width / 2),
    },
    {
      key: 'roughIn',
      label: 'Rough-in from wall',
      get: roughIn,
      set: (it, v) => {
        it.props.roughIn = v;
        it.depth = v + TOILET_REACH;
      },
    },
  ],
  vanity: [
    position,
    width('Width'),
    depth,
    { key: 'topSide', label: 'Top past sides', get: (it) => topOverhang(it).side, set: (it, v) => (it.props.topSide = Math.max(0, v)) },
    { key: 'topFront', label: 'Top past front', get: (it) => topOverhang(it).front, set: (it, v) => (it.props.topFront = Math.max(0, v)) },
  ],
  mirror: wallHungFields,
  'medicine-cabinet': wallHungFields,
  // Typing a length or a depth turns Full length or To the far wall off (src/plan/bulkheads.ts).
  bulkhead: [
    { ...position, set: (it, v) => ((it.position = v), delete it.props.full) },
    { key: 'width', label: 'Length along the wall', get: (it) => it.width, set: (it, v) => ((it.width = v), delete it.props.full) },
    { key: 'depth', label: 'Out from the wall', get: (it) => it.depth, set: (it, v) => ((it.depth = v), delete it.props.across) },
    { key: 'elevation', label: 'Bottom AFF', get: (it) => it.elevation ?? 0, set: (it, v) => (it.elevation = v) },
  ],
};

const prop = (key: string, label: string, options: [string, string][], dflt: string): ChoiceField => ({
  key,
  label,
  options,
  get: (it) => (typeof it.props[key] === 'string' ? (it.props[key] as string) : dflt),
  set: (it, v) => (it.props[key] = v),
});

export const CHOICE_FIELDS: Record<PlanItemType, ChoiceField[]> = {
  door: [
    prop('hinge', 'Hinge side', [['left', 'Left'], ['right', 'Right']], 'left'),
    prop('swing', 'Swings', [['in', 'In'], ['out', 'Out']], 'in'),
  ],
  window: [],
  tub: [prop('drain', 'Drain end', [['left', 'Left'], ['right', 'Right']], 'left')],
  // Owner, Dec 21: "establish curb vs curbless and shower door type. there are 2 really. sliding double doors and a
  // hinged glass door with an accompanying fixed glass panel" (`showerSetup` in src/plan/library.ts).
  shower: [
    prop('curb', 'Entry', [['curb', 'Curb'], ['curbless', 'Curbless']], 'curb'),
    prop('glass', 'Glass', [['hinged', 'Hinged door + panel'], ['sliding', 'Sliding doors'], ['none', 'None']], 'none'),
    { ...prop('doorSide', 'Door on the', [['left', 'Left'], ['right', 'Right']], 'right'), shown: (it) => it.props.glass === 'hinged' },
  ],
  toilet: [],
  vanity: [],
  mirror: [],
  bulkhead: [],
  'medicine-cabinet': [
    {
      key: 'mount',
      label: 'Mounted',
      options: [
        ['recessed', 'Recessed'],
        ['surface', 'Surface'],
      ],
      get: (it) => (it.props.mount === 'surface' ? 'surface' : 'recessed'),
      set: (it, v) => {
        it.props.mount = v;
        it.depth = v === 'surface' ? 5 : 0;
      },
    },
  ],
};

/** A new item with the old tool's defaults. */
export function newPlanItem(type: PlanItemType, wallId: Id, status: ItemStatus): Item {
  const base: Item = {
    id: newId(),
    wallId,
    type,
    status,
    position: 0,
    width: 0,
    depth: 0,
    height: null,
    elevation: null,
    label: '',
    props: {},
  };
  switch (type) {
    case 'door':
      return { ...base, position: 6, width: 30 + DOOR_JAMBS, props: { size: 30, hinge: 'left', swing: 'in', casing: loadDoors().width } };
    case 'window':
      return { ...base, position: 12, width: 30 };
    case 'tub':
      return { ...base, position: 0, width: 60, depth: 30, props: { drain: 'left' } };
    case 'shower':
      return { ...base, position: 0, width: 36, depth: 36, props: { curb: 'curb', glass: 'hinged', doorSide: 'right' } };
    case 'toilet':
      return { ...base, position: 18 - TOILET_WIDTH / 2, width: TOILET_WIDTH, depth: 12 + TOILET_REACH, props: { roughIn: 12 } };
    case 'vanity':
      return { ...base, position: 0, width: 30, depth: 21 };
    case 'mirror':
      return { ...base, position: 0, width: 30, depth: 0, height: 36, elevation: 40 };
    case 'medicine-cabinet':
      return { ...base, position: 0, width: 16, depth: 0, height: 26, elevation: 44, props: { mount: 'recessed' } };
    case 'bulkhead':
      // Full length to start; the floor plan sets the bottom a foot under the ceiling.
      return { ...base, position: 0, width: 36, depth: 24, elevation: 84, props: { full: true }, defaults: ['depth', 'elevation'] };
  }
}

/**
 * A vanity's top past the cabinet (owner, Dec 11: "let's add the overhang for
 * the vanity. tight spaces may need that precision"). Width and depth stay the
 * cabinet's; the top runs past each side and the front by these.
 */
export const TOP_SIDE = 0.5;
export const TOP_FRONT = 1;
const numProp = (it: Item, key: string, dflt: number) => (typeof it.props[key] === 'number' && Number.isFinite(it.props[key]) ? (it.props[key] as number) : dflt);
export function topOverhang(it: Item): { side: number; front: number } {
  return { side: numProp(it, 'topSide', TOP_SIDE), front: numProp(it, 'topFront', TOP_FRONT) };
}

/**
 * What sticks out into the room, for clearances: a vanity's top, else its
 * footprint. The top stops at the ends of its wall: tight to a corner, it
 * butts the side wall there (owner, Dec 11: "the top now moves into the wall").
 */
export function outline(it: Item, wallLength = Infinity): [number, number, number, number] {
  const s = span(it);
  if (it.type !== 'vanity') return s;
  const o = topOverhang(it);
  return [Math.max(Math.min(0, s[0]), s[0] - o.side), Math.min(Math.max(wallLength, s[1]), s[1] + o.side), 0, s[3] + o.front];
}

/** A shower curb's depth (owner, Dec 18: "the curb is 4″ deep by 3″ tall"). */
export const CURB_DEEP = 4;

/**
 * Past the shower's pan: its curb (owner, Dec 24: "that shower pan rectangle if it has a curb, should start from the
 * curb to the wall. so the curb should probably get added to the outside of the rectangle"). A shower's depth is its
 * pan, wall to the inside of the curb; the curb is outside it. Curbless and everything else: nothing.
 */
export const curbOut = (it: Item): number => (it.type === 'shower' && it.props.curb !== 'curbless' ? CURB_DEEP : 0);

/**
 * A shower's curb along its front, from its left (owner, Dec 25: "the pony wall creates the shower entrance ... the
 * curb then becomes the width of the opening like a threshold"): `props.curbAt` from the shower's left edge,
 * `props.curbW` its length; full width to start. Null when curbless.
 */
export function curbRun(it: Item): { a: number; b: number } | null {
  if (curbOut(it) === 0) return null;
  const at = Math.max(0, Math.min(num(it.props.curbAt, 0), it.width - 1));
  const len = num(it.props.curbW, 0) > 0 ? num(it.props.curbW, 0) : it.width - at;
  const a = it.position + at;
  return { a, b: Math.min(it.position + it.width, a + len) };
}

/** How far a thing reaches out from its wall: its depth, and a shower's curb past its pan. */
export const reach = (it: Item): number => it.depth + curbOut(it);

/** Footprint in wall-local coordinates: [u0, u1, v0, v1]. A shower's includes its curb. */
export function span(it: Item): [number, number, number, number] {
  return [it.position, it.position + it.width, 0, reach(it)];
}

export function itemName(it: Item): string {
  return isPlanItem(it) ? ITEM_NAMES[it.type] : it.type;
}
