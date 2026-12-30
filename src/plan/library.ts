/**
 * The object library (owner, Dec 18: "do we have or do we need to have an object library with front and side views
 * of our objects for reference across all views and drawings?"). One entry per thing: its standard numbers, and how
 * it's drawn from above, from the front and from the side, from its own numbers (a 48″ vanity gets two doors at the
 * right width, not a stretched picture). Step 1 is the Library sheet (Settings → Objects) to check the shapes; the
 * plan, the wall elevations and the sections move onto it next, one at a time.
 *
 * Every view is in inches, in the object's own frame:
 * - top: x along the wall (the item's `position` is its left edge), y out from the wall face (y = 0), the room down.
 * - front: x along the wall as faced from the room, y = −AFF (the floor at y = 0, up is negative).
 * - side: x out from the wall (the wall face at x = 0, the room to the right), y = −AFF.
 * Classes: `lb` the object's outline, `lb2` its lighter inner lines.
 */
import type { Item } from '../data/model';
import { formatInches } from '../lib/inches';
import { startOf } from '../settings/myNumbers';
import { EXISTING } from './standards';
import { CURB_DEEP, curbRun, DOOR_JAMBS, TOILET_REACH, TOILET_WIDTH, newPlanItem, reach, roughIn, topOverhang, type PlanItemType } from './items';

export interface LibSize {
  label: string;
  value: number;
  /** "AFF", or what it's measured to. */
  note?: string;
  /** A count, not inches. */
  count?: boolean;
}

/** Things the vanity builder adds that aren't on the floor plan (owner, Dec 19: "add any items not in the library that are in the vanity builder"). */
export type VanityLibType = 'pedestal-sink' | 'floating-vanity' | 'wall-sink' | 'vanity-light' | 'sconce' | 'storage-cabinet';
/** Shower and tub trim (owner, Dec 21): drawn where the plumbing points are, `trimItem` makes one from a point. */
export type TrimLibType = 'valve-trim' | 'shower-head' | 'handheld' | 'tub-spout';
export type LibType = Exclude<PlanItemType, 'bulkhead'> | VanityLibType | TrimLibType;

export interface LibEntry {
  type: LibType;
  name: string;
  /** Where it comes from, for the Objects screen: the floor plan, or the vanity builder only. */
  from?: 'vanity' | 'trim';
  /** Its standard numbers: where a new one starts. What you measure on the job wins. */
  sizes: LibSize[];
  /** A standard one, at the left corner, for the Library sheet. */
  sample(): Item;
  /** `wallLength`: a vanity's top stops at the ends of its wall. */
  top(it: Item, wallLength?: number): string;
  front(it: Item, wallLength?: number): string;
  side(it: Item): string;
}

/** Standard numbers that only the library knows (the rest come from the item's defaults). */
export const STD = {
  wall: 4.5,
  toeKickHigh: 4,
  toeKickDeep: 3,
  topThick: 1.5,
  splash: 4,
  tankDeep: 8,
  tankOff: 1,
  seatThick: 1.8,
  tubLip: 2.5,
  // Owner, Dec 18: "pan is 1″ (really depends on what each person uses) and the curb is 4″ deep by 3″ tall".
  showerPan: 1,
  curbDeep: CURB_DEEP,
  curbHigh: 3,
  mirrorThick: 1,
  cabinetRecess: 3.5,
  cabinetSurface: 5,
  doorSlab: 1.375,
  sillDeep: 2,
};

const r2 = (v: number) => Math.round(v * 100) / 100;
/** A box from `a0` to `a1` AFF (front and side views). */
const box = (x: number, w: number, a0: number, a1: number, cls = 'lb', rx = 0) =>
  `<rect class="${cls}" x="${r2(Math.min(x, x + w))}" y="${r2(-Math.max(a0, a1))}" width="${r2(Math.abs(w))}" height="${r2(Math.abs(a1 - a0))}"${rx ? ` rx="${rx}"` : ''}/>`;
/** A box in the top view. */
const tbox = (x: number, y: number, w: number, h: number, cls = 'lb', rx = 0) =>
  `<rect class="${cls}" x="${r2(x)}" y="${r2(y)}" width="${r2(Math.max(0, w))}" height="${r2(Math.max(0, h))}"${rx ? ` rx="${rx}"` : ''}/>`;
const path = (d: string, cls = 'lb2') => `<path class="${cls}" d="${d}"/>`;

const num = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d);

/**
 * The faucet (owner, Dec 18: "make the faucet rectangular so you can show some thickness"): a base on the deck, a
 * square post up, the arm over the bowl and the spout turned down, all 1″ thick.
 */
export const FAUCET = { high: 9, reach: 5, thick: 1, drop: 1.5, base: 3 };
export function faucet(c: number, deck: number, top: number): string {
  const t = FAUCET.thick;
  const h = Math.max(top, deck + 3 * t);
  const p0 = c + t / 2;
  const p1 = c - t / 2;
  const tip = c - FAUCET.reach;
  const pts: [number, number][] = [
    [p0, deck + 0.75],
    [p0, h],
    [tip, h],
    [tip, h - t - FAUCET.drop],
    [tip + t, h - t - FAUCET.drop],
    [tip + t, h - t],
    [p1, h - t],
    [p1, deck + 0.75],
  ];
  return box(c - FAUCET.base, 2 * FAUCET.base, deck, deck + 0.75) + `<path class="lb" d="M${pts.map(([x, a]) => `${r2(x)} ${r2(-a)}`).join('L')}Z"/>`;
}
/** The same from the side: the post behind the bowl, the arm out over it. */
function faucetSide(x: number, deck: number, top: number): string {
  const t = FAUCET.thick;
  const tip = x + FAUCET.reach;
  const pts: [number, number][] = [
    [x, deck + 0.75],
    [x, top],
    [tip, top],
    [tip, top - t - FAUCET.drop],
    [tip - t, top - t - FAUCET.drop],
    [tip - t, top - t],
    [x + t, top - t],
    [x + t, deck + 0.75],
  ];
  return box(x - 1.5, t + 3, deck, deck + 0.75) + `<path class="lb" d="M${pts.map(([px, a]) => `${r2(px)} ${r2(-a)}`).join('L')}Z"/>`;
}

/** A wall-mount faucet: the spout and its two handles on the wall. */
export function wallFaucet(c: number, spout: number): string {
  return box(c - 1.5, 3, spout, spout + 3) + `<circle class="lb" cx="${r2(c - 5)}" cy="${r2(-(spout + 2))}" r="1.4"/><circle class="lb" cx="${r2(c + 5)}" cy="${r2(-(spout + 2))}" r="1.4"/>`;
}

/** A vanity's sinks along it: the vanity builder's centers (from the vanity's left edge), or one in the middle. */
/** A floating vanity's bottom AFF (its cabinet off the floor), or null for one on the floor. */
export function floatBottom(it: Item): number | null {
  if (it.props.mount !== 'float') return null;
  const top = it.height ?? EXISTING.vanityTop;
  return Math.max(0, top - STD.topThick - num(it.props.boxHigh, 23));
}

function sinkCenters(it: Item): number[] {
  if (Array.isArray(it.props.faucets) && (it.props.faucets as number[]).length) return it.props.faucets as number[];
  if (Array.isArray(it.props.sinkAt) && (it.props.sinkAt as number[]).length) return (it.props.sinkAt as number[]).map((d) => it.position + d);
  return [it.position + it.width / 2];
}

const toilet: LibEntry = {
  type: 'toilet',
  name: 'Toilet',
  sizes: [
    { label: 'Rough-in', value: 12, note: 'wall to flange center' },
    { label: 'Tank width', value: TOILET_WIDTH },
    { label: 'Tank top', value: EXISTING.toiletTank, note: 'AFF' },
    { label: 'Seat', value: EXISTING.toiletSeat, note: 'AFF' },
    { label: 'Bowl past the rough-in', value: TOILET_REACH },
  ],
  sample: () => newPlanItem('toilet', '', 'new'),
  top(it) {
    const c = it.position + it.width / 2;
    const d = it.depth;
    const t0 = 9.75;
    return tbox(c - 10, 0.75, 20, 8.5, 'lb', 1.2) + `<ellipse class="lb" cx="${r2(c)}" cy="${r2((t0 + d) / 2)}" rx="7.5" ry="${r2(Math.max(1, (d - t0) / 2))}"/><ellipse class="lb2" cx="${r2(c)}" cy="${r2((t0 + d) / 2 + 1)}" rx="5" ry="${r2(Math.max(1, (d - t0) / 2 - 3))}"/>`;
  },
  front(it) {
    // Tank and its handle, seat, bowl, base (as the wall elevations draw it).
    const c = it.position + it.width / 2;
    const seat = num(it.props.seat, EXISTING.toiletSeat);
    const tank = num(it.props.tank, EXISTING.toiletTank);
    return (
      box(c - 9.5, 19, seat + STD.seatThick, tank) +
      path(`M${c - 7} ${-(tank - 3.5)}h3.5`) +
      box(c - 8.5, 17, seat, seat + STD.seatThick) +
      path(`M${c - 7.5} ${-seat}C${c - 7.5} ${-(seat - 7)} ${c - 3.5} ${-(seat - 9)} ${c} ${-(seat - 9)}S${c + 7.5} ${-(seat - 7)} ${c + 7.5} ${-seat}M${c - 3.5} ${-(seat - 8.6)}V0h7V${-(seat - 8.6)}`, 'lb')
    );
  },
  side(it) {
    // Tank against the wall, the seat out to the bowl's front, the bowl curving down to the base around the flange.
    const ri = roughIn(it);
    const reach = ri + TOILET_REACH;
    const seat = num(it.props.seat, EXISTING.toiletSeat);
    const tank = num(it.props.tank, EXISTING.toiletTank);
    const t0 = STD.tankOff;
    return (
      box(t0, STD.tankDeep, seat + STD.seatThick, tank - 1) +
      box(t0 - 0.25, STD.tankDeep + 0.5, tank - 1, tank) +
      box(t0 + 1, reach - t0 - 1, seat, seat + STD.seatThick * 0.6) +
      path(`M${reach} ${-seat}C${reach} ${-(seat - 6)} ${ri + 6} ${-(seat - 9)} ${ri + 4} ${-4}L${ri + 4} 0H${ri - 5}L${ri - 5} ${-4}C${ri - 7} ${-8} ${t0 + 3} ${-(seat - 3)} ${t0 + 2} ${-seat}`, 'lb') +
      path(`M${ri} 0v-1.2`)
    );
  },
};

const vanity: LibEntry = {
  type: 'vanity',
  name: 'Vanity',
  sizes: [
    { label: 'Width', value: 30 },
    { label: 'Depth', value: 21 },
    { label: 'Top', value: EXISTING.vanityTop, note: 'AFF' },
    { label: 'Top thickness', value: STD.topThick },
    { label: 'Top past the front', value: topOverhang({ props: {} } as Item).front },
    { label: 'Top past each side', value: topOverhang({ props: {} } as Item).side },
    { label: 'Toe kick', value: STD.toeKickHigh, note: `high, ${formatInches(STD.toeKickDeep)} deep` },
    { label: 'Backsplash', value: STD.splash, note: 'high' },
  ],
  sample: () => newPlanItem('vanity', '', 'new'),
  top(it, wallLength = Infinity) {
    if (it.props.sink === 'ped') return pedestal.top(it);
    // The top's outline, the cabinet under it dashed when the top runs past it; the top stops at the wall's ends.
    const o = topOverhang(it);
    const x0 = it.position;
    const w = it.width;
    const d = it.depth;
    const t0 = Math.max(Math.min(0, x0), x0 - o.side);
    const t1 = Math.min(Math.max(wallLength, x0 + w), x0 + w + o.side);
    const past = t0 < x0 - 1e-6 || t1 > x0 + w + 1e-6 || o.front > 1e-6;
    // A bowl at each sink (the vanity builder's sinks; one in the middle to start).
    const at = sinkCenters(it);
    const rx = Math.max(2, Math.min(w / (2 * at.length) - 3, 9));
    const bowls = at.map((c) => `<ellipse class="lb2" cx="${r2(c)}" cy="${r2(d / 2 + 1)}" rx="${r2(rx)}" ry="${r2(Math.max(2, Math.min(d / 2 - 3, 7)))}"/>`).join('');
    return tbox(t0, 0, t1 - t0, d + o.front) + (past ? tbox(x0, 0, w, d, 'lb2 lb-dash') : '') + bowls;
  },
  front(it, wallLength = Infinity) {
    if (it.props.sink === 'ped') return pedestal.front(it);
    // Top past the cabinet (stopping at the wall's ends), doors with pulls, legs, the backsplash when it has one,
    // and a faucet on each sink's centerline (the vanity builder passes its sinks and faucet heights).
    const x0 = it.position;
    const w = it.width;
    const top = it.height ?? EXISTING.vanityTop;
    const o = topOverhang(it).side;
    // A floating vanity (owner, Dec 30): the cabinet hung off the floor, no legs or toe kick.
    const hung = floatBottom(it);
    const leg = hung ?? STD.toeKickHigh;
    const doors = w >= 48 ? 4 : w >= 24 ? 2 : 1;
    const t0 = Math.max(Math.min(0, x0), x0 - o);
    const t1 = Math.min(Math.max(wallLength, x0 + w), x0 + w + o);
    let s = box(t0, t1 - t0, top - STD.topThick, top) + box(x0, w, leg, top - STD.topThick);
    if (hung === null) s += path(`M${x0 + 1.5} ${-leg}v${leg}M${x0 + w - 1.5} ${-leg}v${leg}`);
    for (let k = 1; k < doors; k++) s += path(`M${x0 + (w * k) / doors} ${-leg}V${-(top - STD.topThick)}`);
    const py = -(leg + (top - STD.topThick - leg) * 0.72);
    if (doors === 1) s += path(`M${x0 + w - 3} ${py}v2.5`);
    // Pulls each side of where a pair of doors meets.
    for (let k = 0; k < doors / 2; k++) {
      const m = x0 + (w * (2 * k + 1)) / doors;
      s += path(`M${m - 2} ${py}v2.5M${m + 2} ${py}v2.5`);
    }
    const splash = num(it.props.splash, 0);
    if (splash > 0) s += box(x0, w, top, top + splash);
    // The sinks (the vanity builder's type): a vessel on the top, an undermount's bowl dashed under it.
    const vessel = it.props.sink === 'vessel';
    const rim = vessel ? top + num(it.props.vesselHigh, 5) : top;
    const base = num(it.props.faucetBase, rim);
    const ftop = num(it.props.faucetTop, base + num(it.props.faucetHigh, FAUCET.high));
    for (const c of sinkCenters(it)) {
      if (vessel) s += path(`M${r2(c - 8)} ${r2(-rim)}H${r2(c + 8)}Q${r2(c + 7)} ${r2(-top)} ${r2(c)} ${r2(-top)}Q${r2(c - 7)} ${r2(-top)} ${r2(c - 8)} ${r2(-rim)}Z`, 'lb');
      else if (it.props.sink === 'under') s += path(`M${r2(c - 8)} ${r2(-(top - 1.5))}V${r2(-(top - 7))}H${r2(c + 8)}V${r2(-(top - 1.5))}`, 'lb2 lb-dash');
      // A drop-in: its rim on the top, the bowl under it.
      else if (it.props.sink === 'dropin') s += box(c - 9, 18, top, top + 0.4) + path(`M${r2(c - 8)} ${r2(-top)}V${r2(-(top - 7))}H${r2(c + 8)}V${r2(-top)}`, 'lb2 lb-dash');
      s += it.props.faucetWall ? wallFaucet(c, num(it.props.spout, rim + 4)) : faucet(c, base, ftop);
    }
    return s;
  },
  side(it) {
    if (it.props.sink === 'ped') return pedestal.side(it);
    // Cabinet off the wall with its toe kick, the top past the front, the backsplash against the wall.
    const d = it.depth;
    const top = it.height ?? EXISTING.vanityTop;
    const o = topOverhang(it).front;
    const hung = floatBottom(it);
    const low = hung ?? STD.toeKickHigh;
    let s = box(0, d, low, top - STD.topThick);
    if (hung === null) s += box(0, d - STD.toeKickDeep, 0, STD.toeKickHigh);
    s += box(0, d + o, top - STD.topThick, top);
    s += box(0, 0.75, top, top + STD.splash);
    // The doors' face, and the faucet behind the bowl.
    s += path(`M${d - 0.75} ${-low}V${-(top - STD.topThick)}`) + faucetSide(4, top, top + FAUCET.high);
    return s;
  },
};

const tub: LibEntry = {
  type: 'tub',
  name: 'Tub',
  sizes: [
    { label: 'Length', value: 60 },
    { label: 'Width', value: 30 },
    { label: 'Rim', value: EXISTING.tubRim, note: 'AFF' },
  ],
  sample: () => newPlanItem('tub', '', 'new'),
  top(it) {
    const x0 = it.position;
    const w = it.width;
    const d = it.depth;
    const dx = it.props.drain === 'right' ? x0 + w - 7 : x0 + 7;
    return tbox(x0, 0, w, d) + tbox(x0 + STD.tubLip, STD.tubLip, w - 2 * STD.tubLip, d - 2 * STD.tubLip, 'lb2', 7) + `<circle class="lb2" cx="${r2(dx)}" cy="${r2(d / 2)}" r="1.3"/>`;
  },
  front(it) {
    // The apron, the rim along its top.
    const rim = it.height ?? EXISTING.tubRim;
    return box(it.position, it.width, 0, rim) + path(`M${it.position} ${-(rim - 1.5)}H${it.position + it.width}`);
  },
  side(it) {
    // From its end: the rim lip each side, the basin dropping inside.
    const d = it.depth;
    const rim = it.height ?? EXISTING.tubRim;
    const L = STD.tubLip;
    return box(0, d, 0, rim) + path(`M${L} ${-rim}C${L} ${-3} ${L + 3} ${-2} ${d / 2} ${-2}S${d - L} ${-3} ${d - L} ${-rim}`, 'lb2 lb-dash');
  },
};

/**
 * Shower glass (owner, Dec 21: "establish curb vs curbless and shower door type. there are 2 really. sliding double
 * doors and a hinged glass door with an accompanying fixed glass panel"). Typical numbers; the glass stands on the
 * curb's center, or at the edge of the shower floor when curbless. The hinged door hangs off the wall at its end
 * and swings out into the room; the fixed panel fills the rest.
 */
export const GLASS = { high: 72, door: 24, minPanel: 6, overlap: 2, rail: 1.5, track: 0.75, handle: 8, handleAt: 42, bar: 12 };

/**
 * The shower's glass, one enclosure (owner, Dec 27: "I just want this to be something anyone can figure out"), picked
 * from pictures in its card: none, a fixed panel only (walk-in), a hinged door, a hinged door + panel, sliding doors,
 * or a door with glass on the pony wall across the front. The app places the pieces from the room.
 */
export type ShowerGlass = 'none' | 'panel' | 'door' | 'hinged' | 'sliding' | 'pony';
export const SHOWER_GLASS: [ShowerGlass, string][] = [
  ['none', 'None'],
  ['panel', 'Fixed panel'],
  ['door', 'Hinged door'],
  ['hinged', 'Door + panel'],
  ['sliding', 'Sliding doors'],
  ['pony', 'Door + pony glass'],
];
/** A door wider than this on its own gets a fixed panel beside it (the door the usual width). */
export const DOOR_ALONE_MAX = 36;
/** A walk-in panel's opening to start. */
export const WALK_IN_OPEN = 24;

/** A shower's entry and glass, from its props: curb (the default) or curbless; the glass as picked. */
export function showerSetup(it: Item) {
  const curbless = it.props.curb === 'curbless';
  const g0 = it.props.glass;
  const glass: ShowerGlass = SHOWER_GLASS.some(([k]) => k === g0) ? (g0 as ShowerGlass) : 'none';
  const right = it.props.doorSide !== 'left';
  // The glass stands on the curb: across the opening when the curb is only part of the front (Dec 25).
  const run = curbRun(it);
  const x0 = run ? run.a : it.position;
  const w = run ? run.b - run.a : it.width;
  /** The pan, wall to the inside of the curb; the curb is past it (Dec 24). */
  const d = it.depth;
  /** Out from the wall to the glass's line: the curb's center, or the pan's edge when curbless. */
  const gy = curbless ? d - 0.5 : d + STD.curbDeep / 2;
  /** The glass's bottom and top, AFF. */
  const base = curbless ? 0 : STD.curbHigh;
  // One top for every piece (Dec 27): typed in the card, or 72″ of glass.
  const typedTop = Number(it.props.glassTop);
  const top = typedTop > base + 12 ? typedTop : base + GLASS.high;
  const doorW = Number(it.props.doorW) > 0 ? Number(it.props.doorW) : GLASS.door;
  // The door and the fixed panel beside it, by what was picked.
  let door = 0;
  let panel = 0;
  if (glass === 'door') door = w;
  else if (glass === 'hinged') door = w - doorW < GLASS.minPanel ? w : doorW;
  else if (glass === 'pony') door = w <= DOOR_ALONE_MAX || w - doorW < GLASS.minPanel ? w : doorW;
  if (glass === 'door' || glass === 'hinged' || glass === 'pony') panel = w - door;
  // A walk-in panel: the opening on the "door" side, the panel the rest.
  const open = glass === 'panel' ? Math.min(Number(it.props.doorW) > 0 ? Number(it.props.doorW) : WALK_IN_OPEN, Math.max(0, w - GLASS.minPanel)) : 0;
  if (glass === 'panel') panel = w - open;
  const dx0 = right ? x0 + w - door : x0;
  const px0 = glass === 'panel' ? (right ? x0 : x0 + open) : right ? x0 : x0 + door;
  return { curbless, glass, right, x0, w, d, gy, base, top, door, dx0, px0, panel, open };
}

const shower: LibEntry = {
  type: 'shower',
  name: 'Shower',
  sizes: [
    { label: 'Width', value: 36 },
    { label: 'Depth', value: 36, note: 'wall to curb' },
    { label: 'Pan', value: STD.showerPan, note: 'thick' },
    { label: 'Curb', value: STD.curbDeep, note: `deep past the pan, ${formatInches(STD.curbHigh)} tall (or curbless)` },
    { label: 'Glass', value: GLASS.high, note: 'tall, on the curb' },
    { label: 'Hinged door', value: GLASS.door, note: 'wide, the fixed panel the rest' },
  ],
  sample: () => newPlanItem('shower', '', 'new'),
  top(it) {
    // The pan with its drain, the curb past it along the open side (curbless: the floor runs out to the room).
    const g = showerSetup(it);
    const { x0, w, d, gy } = g;
    const p = d;
    // The pan the shower's full width, the curb only along its run (a pony wall can take the rest, Dec 25).
    const sx = it.position;
    const sw = it.width;
    const run = curbRun(it);
    let s = tbox(sx, 0, sw, p) + (run ? tbox(run.a, p, run.b - run.a, reach(it) - p) : '') + path(`M${sx} 0L${sx + sw} ${p}M${sx + sw} 0L${sx} ${p}`) + `<circle class="lb2" cx="${r2(sx + sw / 2)}" cy="${r2(p / 2)}" r="1.6"/>`;
    if (g.glass !== 'sliding') {
      // The fixed panel; the door open into the room off its wall, with its swing.
      if (g.panel > 0) s += path(`M${r2(g.px0)} ${r2(gy)}H${r2(g.px0 + g.panel)}`, 'lb');
      if (g.door > 0) {
        const hx = g.right ? x0 + w : x0;
        const tip = g.right ? g.dx0 : g.dx0 + g.door;
        s += path(`M${r2(hx)} ${r2(gy)}V${r2(gy + g.door)}`, 'lb') + path(`M${r2(tip)} ${r2(gy)}A${r2(g.door)} ${r2(g.door)} 0 0 ${g.right ? 0 : 1} ${r2(hx)} ${r2(gy + g.door)}`, 'lb2 lb-dash');
      }
    } else {
      // Two doors on two tracks, overlapping in the middle.
      const m = x0 + w / 2;
      s += path(`M${r2(x0)} ${r2(gy - 0.5)}H${r2(m + GLASS.overlap / 2)}M${r2(m - GLASS.overlap / 2)} ${r2(gy + 0.5)}H${r2(x0 + w)}`, 'lb');
    }
    return s;
  },
  front(it) {
    // From the room: the curb across the opening, the glass standing on it.
    const g = showerSetup(it);
    const { x0, w, base, top } = g;
    let s = g.curbless ? '' : box(x0, w, 0, STD.curbHigh);
    const bar = (x: number, len: number) => box(x - 0.4, 0.8, GLASS.handleAt - len / 2, GLASS.handleAt + len / 2, 'lb', 0.4);
    if (g.glass !== 'sliding') {
      if (g.panel > 0) s += box(g.px0, g.panel, base, top, 'lb2');
      if (g.door > 0) {
        s += box(g.dx0, g.door, base, top, 'lb2');
        // Hinges on the wall side, the handle at the free edge.
        const hx = g.right ? g.dx0 + g.door - 1.25 : g.dx0 + 0.25;
        s += box(hx, 1, top - 13, top - 10, 'lb') + box(hx, 1, base + 10, base + 13, 'lb');
        s += bar(g.right ? g.dx0 + 2.5 : g.dx0 + g.door - 2.5, GLASS.handle);
      }
    } else {
      const m = x0 + w / 2;
      const o = GLASS.overlap / 2;
      s += box(x0, w, top - GLASS.rail, top, 'lb') + box(x0, w, base, base + GLASS.track, 'lb');
      s += box(x0 + 0.5, w / 2 + o - 0.5, base + GLASS.track, top - GLASS.rail, 'lb2') + box(m - o, w / 2 + o - 0.5, base + GLASS.track, top - GLASS.rail, 'lb2');
      // A towel-bar handle on each, near where they meet.
      s += bar(m - o - 3, GLASS.bar) + bar(m + o + 3, GLASS.bar);
    }
    return s;
  },
  side(it) {
    // The pan from the wall to the curb, the curb at the front, the glass on it.
    const g = showerSetup(it);
    const d = it.depth;
    let s = g.curbless ? box(0, d, 0, STD.showerPan) : box(0, d, 0, STD.showerPan) + box(d, STD.curbDeep, 0, STD.curbHigh);
    if (g.glass !== 'sliding' && g.door + g.panel > 0) s += box(g.gy - 0.2, 0.4, g.base, g.top, 'lb');
    else if (g.glass === 'sliding') s += box(g.gy - 1, 2, g.top - GLASS.rail, g.top, 'lb') + box(g.gy - 0.7, 0.4, g.base, g.top - GLASS.rail, 'lb') + box(g.gy + 0.3, 0.4, g.base, g.top - GLASS.rail, 'lb');
    return s;
  },
};

const mirror: LibEntry = {
  type: 'mirror',
  name: 'Mirror',
  sizes: [
    { label: 'Width', value: 30 },
    { label: 'Height', value: 36 },
    { label: 'Bottom', value: 40, note: 'AFF' },
  ],
  sample: () => newPlanItem('mirror', '', 'new'),
  top(it) {
    return tbox(it.position, 0, it.width, STD.mirrorThick);
  },
  front(it) {
    // A frame, then the glass with its glints.
    const x0 = it.position;
    const w = it.width;
    const b = it.elevation ?? 40;
    const h = it.height ?? 36;
    const f = Math.min(2, w / 8, h / 8);
    return box(x0, w, b, b + h) + box(x0 + f, w - 2 * f, b + f, b + h - f, 'lb2') + path(`M${x0 + w * 0.3} ${-(b + h * 0.8)}l${-w * 0.08} ${w * 0.08}M${x0 + w * 0.7} ${-(b + h * 0.7)}l${-w * 0.35} ${w * 0.35}`);
  },
  side(it) {
    const b = it.elevation ?? 40;
    return box(0, STD.mirrorThick, b, b + (it.height ?? 36));
  },
};

const medicine: LibEntry = {
  type: 'medicine-cabinet',
  name: 'Medicine cabinet',
  sizes: [
    { label: 'Width', value: 16 },
    { label: 'Height', value: 26 },
    { label: 'Bottom', value: 44, note: 'AFF' },
    { label: 'Into the wall, recessed', value: STD.cabinetRecess },
    { label: 'Off the wall, surface', value: STD.cabinetSurface },
  ],
  sample: () => newPlanItem('medicine-cabinet', '', 'new'),
  top(it) {
    const surface = it.props.mount === 'surface';
    return surface ? tbox(it.position, 0, it.width, STD.cabinetSurface) : tbox(it.position, -STD.cabinetRecess, it.width, STD.cabinetRecess, 'lb2 lb-dash') + tbox(it.position - 0.75, 0, it.width + 1.5, 0.75);
  },
  front(it) {
    const x0 = it.position;
    const w = it.width;
    const b = it.elevation ?? 44;
    const h = it.height ?? 26;
    const f = Math.min(2, w / 8, h / 8);
    return box(x0, w, b, b + h) + box(x0 + f, w - 2 * f, b + f, b + h - f, 'lb2') + path(`M${x0 + w / 2} ${-(b + f)}V${-(b + h - f)}`);
  },
  side(it) {
    const b = it.elevation ?? 44;
    const h = it.height ?? 26;
    // Recessed: the box in the wall (dashed), the door face on it.
    if (it.props.mount === 'surface') return box(0, STD.cabinetSurface, b, b + h);
    return box(-STD.cabinetRecess, STD.cabinetRecess, b, b + h, 'lb2 lb-dash') + box(0, 0.75, b - 0.75, b + h + 0.75);
  },
};

/** The vanity builder's pedestal sink: the basin at its rim height on a column, the faucet on it. */
const pedestal: LibEntry = {
  type: 'pedestal-sink',
  name: 'Pedestal sink',
  from: 'vanity',
  sizes: [
    { label: 'Width', value: 24 },
    { label: 'Depth', value: 18, note: 'wall to front' },
    { label: 'Rim', value: 34, note: 'AFF' },
    { label: 'Basin', value: 7.5, note: 'deep, rim to its bottom' },
  ],
  sample: () => ({ ...newPlanItem('vanity', '', 'new'), type: 'pedestal-sink', width: 24, depth: 18, height: 34, props: {} }) as unknown as Item,
  top(it) {
    const x0 = it.position;
    const w = it.width;
    const d = it.depth;
    const c = x0 + w / 2;
    return path(`M${r2(x0)} 0H${r2(x0 + w)}V${r2(d * 0.4)}Q${r2(x0 + w)} ${r2(d)} ${r2(c)} ${r2(d)}Q${r2(x0)} ${r2(d)} ${r2(x0)} ${r2(d * 0.4)}Z`, 'lb') + `<ellipse class="lb2" cx="${r2(c)}" cy="${r2(d * 0.5)}" rx="${r2(Math.max(2, w / 2 - 3))}" ry="${r2(Math.max(2, d / 2 - 3))}"/>`;
  },
  front(it) {
    const x0 = it.position;
    const w = it.width;
    const x1 = x0 + w;
    const c = x0 + w / 2;
    const hw = w / 2;
    const rim = it.height ?? 34;
    const bt = rim - 7.5;
    // A wall-mounted sink (owner, Dec 30): no column, its trap showing under it.
    let s = it.props.mount === 'wall'
      ? path(`M${r2(c)} ${r2(-bt)}V${r2(-(bt - 5))}Q${r2(c)} ${r2(-(bt - 8))} ${r2(c + 2.5)} ${r2(-(bt - 8))}Q${r2(c + 5)} ${r2(-(bt - 8))} ${r2(c + 5)} ${r2(-(bt - 5))}`, 'lb2')
      : path(`M${r2(c - 4)} 0L${r2(c - 3)} ${r2(-(bt - 0.5))}H${r2(c + 3)}L${r2(c + 4)} 0Z`, 'lb') + box(c - 5, 10, 0, 1);
    s += path(`M${r2(x0)} ${r2(-rim)}H${r2(x1)}V${r2(-(rim - 2))}Q${r2(x1 - 1)} ${r2(-bt)} ${r2(c + hw * 0.5)} ${r2(-bt)}H${r2(c - hw * 0.5)}Q${r2(x0 + 1)} ${r2(-bt)} ${r2(x0)} ${r2(-(rim - 2))}Z`, 'lb');
    s += path(`M${r2(c - hw + 3)} ${r2(-(rim - 1))}Q${r2(c)} ${r2(-(bt + 2))} ${r2(c + hw - 3)} ${r2(-(rim - 1))}`, 'lb2 lb-dash');
    const base = num(it.props.faucetBase, rim);
    if (it.props.faucetWall) s += wallFaucet(c, num(it.props.spout, rim + 4));
    else s += faucet(c, base, num(it.props.faucetTop, base + num(it.props.faucetHigh, FAUCET.high)));
    return s;
  },
  side(it) {
    const d = it.depth;
    const rim = it.height ?? 34;
    const bt = rim - 7.5;
    const m = d * 0.45;
    let s = it.props.mount === 'wall'
      ? path(`M${r2(m)} ${r2(-bt)}V${r2(-(bt - 5))}Q${r2(m)} ${r2(-(bt - 8))} ${r2(m - 3)} ${r2(-(bt - 8))}H0`, 'lb2')
      : path(`M${r2(m - 4)} 0L${r2(m - 3)} ${r2(-(bt - 0.5))}H${r2(m + 3)}L${r2(m + 4)} 0Z`, 'lb');
    s += path(`M0 ${r2(-rim)}H${r2(d)}V${r2(-(rim - 2))}Q${r2(d - 1)} ${r2(-bt)} ${r2(d * 0.6)} ${r2(-bt)}H0Z`, 'lb');
    return s + (it.props.faucetWall ? box(0, FAUCET.reach, num(it.props.spout, rim + 4), num(it.props.spout, rim + 4) + 1) : faucetSide(2, rim, rim + FAUCET.high));
  },
};

/** The vanity builder's light bar over the mirror, with its bulbs. */
const vanityLight: LibEntry = {
  type: 'vanity-light',
  name: 'Light bar',
  from: 'vanity',
  sizes: [
    { label: 'Width', value: 24 },
    { label: 'Height', value: 6 },
    { label: 'Off the wall', value: 5 },
    { label: 'Above the mirror', value: 3 },
  ],
  sample: () => ({ ...newPlanItem('mirror', '', 'new'), type: 'vanity-light', width: 24, height: 6, depth: 5, elevation: 76, props: {} }) as unknown as Item,
  top(it) {
    return tbox(it.position, 0, it.width, it.depth, 'lb', 1);
  },
  front(it) {
    const x = it.position;
    const w = it.width;
    const b = it.elevation ?? 76;
    const h = it.height ?? 6;
    let s = box(x, w, b, b + h, 'lb', 1);
    const n = Math.max(2, Math.round(w / 8));
    for (let i = 0; i < n; i++) s += `<circle class="lb2" cx="${r2(x + (w * (i + 0.5)) / n)}" cy="${r2(-(b + h / 2))}" r="${r2(Math.min(2, h / 3))}"/>`;
    return s;
  },
  side(it) {
    const b = it.elevation ?? 76;
    const h = it.height ?? 6;
    return box(0, 0.75, b, b + h) + box(0.75, Math.max(1, it.depth - 0.75), b + h * 0.15, b + h * 0.85, 'lb', 1);
  },
};

/** The vanity builder's sconces, one each side of the mirror: a shade on an arm off a plate. */
const sconce: LibEntry = {
  type: 'sconce',
  name: 'Sconce',
  from: 'vanity',
  sizes: [
    { label: 'Width', value: 5 },
    { label: 'Height', value: 12 },
    { label: 'Off the wall', value: 7 },
    { label: 'From the mirror’s edge', value: 4 },
  ],
  sample: () => ({ ...newPlanItem('mirror', '', 'new'), type: 'sconce', width: 5, height: 12, depth: 7, elevation: 60, props: {} }) as unknown as Item,
  top(it) {
    return tbox(it.position + it.width / 2 - 0.5, 0, 1, it.depth - it.width) + tbox(it.position, it.depth - it.width, it.width, it.width, 'lb', it.width / 2);
  },
  front(it) {
    const b = it.elevation ?? 60;
    return box(it.position, it.width, b, b + (it.height ?? 12), 'lb', it.width / 2);
  },
  side(it) {
    const b = it.elevation ?? 60;
    const h = it.height ?? 12;
    const w = it.width;
    const d = Math.max(it.depth, w + 1);
    return box(0, 0.75, b + h * 0.3, b + h * 0.7) + path(`M0.75 ${r2(-(b + h / 2))}H${r2(d - w)}`) + box(d - w, w, b, b + h, 'lb', w / 2);
  },
};

/** The vanity builder's built-in cabinet: drawers or a door, on a toe kick when it sits on the floor. */
const storage: LibEntry = {
  type: 'storage-cabinet',
  name: 'Built-in cabinet',
  from: 'vanity',
  sizes: [
    { label: 'Width', value: 18 },
    { label: 'Depth', value: 18 },
    { label: 'Top', value: 34.5, note: 'AFF' },
    { label: 'Bottom', value: 0, note: 'AFF, higher if wall-hung' },
    { label: 'Drawers', value: 4, count: true },
  ],
  sample: () => ({ ...newPlanItem('vanity', '', 'new'), type: 'storage-cabinet', width: 18, depth: 18, elevation: 0, height: 34.5, props: { drawers: 4 } }) as unknown as Item,
  top(it) {
    return tbox(it.position, 0, it.width, it.depth);
  },
  front(it) {
    const x = it.position;
    const w = it.width;
    const b = it.elevation ?? 0;
    const t = b + (it.height ?? 34.5);
    const kick = b < 0.01 ? STD.toeKickHigh : 0;
    const bb = b + kick;
    let s = kick ? box(x + STD.toeKickDeep, Math.max(0, w - STD.toeKickDeep), 0, kick) : '';
    s += box(x, w, bb, t);
    const n = Math.max(0, Math.round(num(it.props.drawers, 0)));
    const ih = t - bb - 1.5;
    if (n > 0)
      for (let i = 0; i < n; i++) {
        const hh = ih / n;
        const y0 = bb + 0.75 + i * hh;
        s += box(x + 0.75, w - 1.5, y0 + 0.2, y0 + hh - 0.2, 'lb2') + path(`M${r2(x + w / 2 - 2)} ${r2(-(y0 + hh / 2))}h4`);
      }
    else s += box(x + 0.75, w - 1.5, bb + 0.75, t - 0.75, 'lb2') + path(`M${r2(x + w - 3)} ${r2(-(bb + ih / 2 - 2))}v-4`);
    return s;
  },
  side(it) {
    const d = it.depth;
    const b = it.elevation ?? 0;
    const t = b + (it.height ?? 34.5);
    const kick = b < 0.01 ? STD.toeKickHigh : 0;
    return (kick ? box(0, d - STD.toeKickDeep, 0, kick) : '') + box(0, d, b + kick, t) + path(`M${r2(d - 0.75)} ${r2(-(b + kick))}V${r2(-t)}`);
  },
};

const door: LibEntry = {
  type: 'door',
  name: 'Door',
  sizes: [
    { label: 'Door', value: 30, note: 'slab' },
    { label: 'Jambs', value: DOOR_JAMBS / 2, note: 'each side' },
    { label: 'Head', value: EXISTING.doorHead, note: 'AFF' },
    { label: 'Casing', value: 2.25, note: 'wide (Settings → Doors)' },
  ],
  sample: () => newPlanItem('door', '', 'new'),
  top(it) {
    // The opening in the wall, the door open 90° into the room, its swing.
    const x0 = it.position;
    const x1 = x0 + it.width;
    const t = STD.wall;
    const sz = it.width - DOOR_JAMBS;
    const left = it.props.hinge !== 'right';
    const hu = left ? x0 + 0.75 : x1 - 0.75;
    const tip = left ? hu + sz : hu - sz;
    return (
      tbox(x0 - 12, -t, 12, t, 'lb-wall') +
      tbox(x1, -t, 12, t, 'lb-wall') +
      path(`M${x0} ${-t}V0M${x1} ${-t}V0`, 'lb') +
      path(`M${hu} 0V${sz}`, 'lb') +
      path(`M${tip} 0A${sz} ${sz} 0 0 ${left ? 1 : 0} ${hu} ${sz}`, 'lb2 lb-dash')
    );
  },
  front(it) {
    const x0 = it.position;
    const w = it.width;
    const head = it.height ?? EXISTING.doorHead;
    const c = typeof it.props.casing === 'number' ? (it.props.casing as number) : 2.25;
    return path(`M${x0 - c} 0V${-(head + c)}H${x0 + w + c}V0`, 'lb') + box(x0, w, 0, head, 'lb2') + `<circle class="lb2" cx="${r2(it.props.hinge === 'right' ? x0 + 3 : x0 + w - 3)}" cy="${-36}" r="1"/>`;
  },
  side(it) {
    // The doorway from the side (owner, Dec 18: "the outline of the door jamb should be the same as the wall thickness
    // ... no need to show the slab or trim"): the opening the wall's thickness, floor to head, the wall over it.
    const head = it.height ?? EXISTING.doorHead;
    const t = STD.wall;
    return box(-t, t, head, head + 6, 'lb-wall') + box(-t, t, 0, head);
  },
};

const windowE: LibEntry = {
  type: 'window',
  name: 'Window',
  sizes: [
    { label: 'Opening', value: 30, note: 'wide' },
    { label: 'Sill', value: EXISTING.windowSill, note: 'AFF' },
    { label: 'Head', value: EXISTING.windowHead, note: 'AFF' },
  ],
  sample: () => newPlanItem('window', '', 'new'),
  top(it) {
    const x0 = it.position;
    const x1 = x0 + it.width;
    const t = STD.wall;
    return tbox(x0 - 12, -t, 12, t, 'lb-wall') + tbox(x1, -t, 12, t, 'lb-wall') + path(`M${x0} ${-t}V0M${x1} ${-t}V0`, 'lb') + path(`M${x0} ${-t}H${x1}M${x0} ${-t / 2}H${x1}M${x0} 0H${x1}`);
  },
  front(it) {
    const x0 = it.position;
    const w = it.width;
    const sill = it.elevation ?? EXISTING.windowSill;
    const head = it.height ? sill + it.height : EXISTING.windowHead;
    return box(x0, w, sill, head) + box(x0 + 1.5, w - 3, sill + 1.5, head - 1.5, 'lb2') + path(`M${x0 + 1.5} ${-(sill + head) / 2}H${x0 + w - 1.5}`);
  },
  side(it) {
    const sill = it.elevation ?? EXISTING.windowSill;
    const head = it.height ? sill + it.height : EXISTING.windowHead;
    const t = STD.wall;
    return box(-t, t, 0, sill, 'lb-wall') + box(-t, t, head, head + 6, 'lb-wall') + box(-t / 2 - 0.75, 1.5, sill, head, 'lb2') + box(-t, t + STD.sillDeep, sill - 0.75, sill);
  },
};

/**
 * Shower and tub trim (owner, Dec 21: "I'm not seeing elevation views of shower head, valve or handheld ... I think
 * they should be visible in both plumbing MEP and with MEP off in elevation"). Each is drawn at its plumbing point:
 * the item from `trimItem` has the point's center as `position + width / 2` and its height as `elevation` (the
 * center, not the bottom). Sizes are a typical trim's; the point is what's measured.
 */
export const TRIM = {
  /** Valve trim: the round plate, its lever, how far it stands off the wall. */
  plate: 7,
  lever: 4,
  valveOut: 3,
  /** Shower head: the arm's flange, how far the arm reaches out and drops, the head across. */
  flange: 2.5,
  armOut: 6,
  armDrop: 2.5,
  headDia: 5,
  /** Handheld: the holder, the wand's length and head. */
  holder: 2.5,
  wand: 9,
  wandHead: 3.5,
  /** Tub spout: across, tall at its end, out from the wall. */
  spoutWide: 2.75,
  spoutTall: 2,
  spoutOut: 7,
};

const TRIM_KIND: Record<string, TrimLibType> = { valve: 'valve-trim', head: 'shower-head', handheld: 'handheld', spout: 'tub-spout' };
const TRIM_SIZE: Record<TrimLibType, [number, number, number]> = {
  // [width, height, depth]
  'valve-trim': [TRIM.plate, TRIM.plate, TRIM.valveOut],
  'shower-head': [TRIM.headDia, TRIM.flange + TRIM.armDrop + 2, TRIM.armOut + TRIM.headDia / 2],
  handheld: [TRIM.wandHead, TRIM.wand, 3],
  'tub-spout': [TRIM.spoutWide, TRIM.spoutTall + 1, TRIM.spoutOut],
};

/** The trim drawn at a plumbing point (valve, shower head, handheld, tub spout), or null for any other point. */
export function trimItem(p: Item): Item | null {
  const t = p.type === 'point' && typeof p.props.kind === 'string' ? TRIM_KIND[p.props.kind] : undefined;
  if (!t) return null;
  const [w, h, d] = TRIM_SIZE[t];
  return { ...p, type: t as unknown as Item['type'], position: p.position - w / 2, width: w, height: h, depth: d, elevation: p.elevation ?? 0 };
}

const circ = (cx: number, cy: number, r: number, cls = 'lb') => `<circle class="${cls}" cx="${r2(cx)}" cy="${r2(cy)}" r="${r2(r)}"/>`;
const mid = (it: Item) => it.position + it.width / 2;
const trimSample = (kind: string, aff: number) => () =>
  trimItem({ ...newPlanItem('mirror', '', 'new'), type: 'point', position: 12, elevation: aff, props: { kind } } as unknown as Item)!;

const valveTrim: LibEntry = {
  type: 'valve-trim',
  name: 'Shower valve trim',
  from: 'trim',
  get sizes() {
    return [
      { label: 'Plate across', value: TRIM.plate },
      { label: 'Lever', value: TRIM.lever },
      { label: 'Off the wall', value: TRIM.valveOut },
      { label: 'Center, tub', value: startOf('tubValve'), note: 'AFF' },
      { label: 'Center, shower', value: startOf('showerValve'), note: 'AFF' },
    ];
  },
  sample: () => trimSample('valve', startOf('showerValve'))(),
  top(it) {
    const c = mid(it);
    return tbox(c - TRIM.plate / 2, 0, TRIM.plate, 0.5) + tbox(c - 1, 0.5, 2, 1.5) + tbox(c - 0.4, 2, TRIM.lever, 0.8, 'lb', 0.4);
  },
  front(it) {
    const c = mid(it);
    const y = -(it.elevation ?? 0);
    // The plate, the handle's hub, the lever out to the right.
    return circ(c, y, TRIM.plate / 2) + circ(c, y, 1, 'lb2') + `<rect class="lb" x="${r2(c - 0.4)}" y="${r2(y - 0.4)}" width="${r2(TRIM.lever + 0.4)}" height="0.8" rx="0.4"/>`;
  },
  side(it) {
    const a = it.elevation ?? 0;
    return box(0, 0.5, a - TRIM.plate / 2, a + TRIM.plate / 2) + box(0.5, 1.5, a - 1, a + 1) + box(2, 1, a - 0.4, a + 0.4, 'lb', 0.4);
  },
};

const showerHead: LibEntry = {
  type: 'shower-head',
  name: 'Shower head',
  from: 'trim',
  get sizes() {
    return [
      { label: 'Arm out from the wall', value: TRIM.armOut },
      { label: 'Head across', value: TRIM.headDia },
      { label: 'Arm at the wall', value: startOf('head'), note: 'AFF' },
    ];
  },
  sample: () => trimSample('head', startOf('head'))(),
  top(it) {
    const c = mid(it);
    return tbox(c - TRIM.flange / 2, 0, TRIM.flange, 0.4) + tbox(c - 0.375, 0.4, 0.75, TRIM.armOut - 0.4) + circ(c, TRIM.armOut, TRIM.headDia / 2);
  },
  front(it) {
    const c = mid(it);
    const a = it.elevation ?? 0;
    const f = TRIM.flange / 2;
    const top = a - TRIM.armDrop; // where the arm meets the head
    const hw = TRIM.headDia / 2;
    // The flange on the wall, the arm dropping to the head, the head widening to its face.
    return circ(c, -a, f) + `<rect class="lb2" x="${r2(c - 0.375)}" y="${r2(-a)}" width="0.75" height="${r2(TRIM.armDrop)}"/>` + path(`M${r2(c - 0.9)} ${r2(-top)}L${r2(c - hw)} ${r2(-(top - 2))}H${r2(c + hw)}L${r2(c + 0.9)} ${r2(-top)}Z`, 'lb') + path(`M${r2(c - hw + 0.6)} ${r2(-(top - 1.6))}H${r2(c + hw - 0.6)}`);
  },
  side(it) {
    const a = it.elevation ?? 0;
    const x = TRIM.armOut - 1;
    const y = a - TRIM.armDrop;
    return box(0, 0.4, a - TRIM.flange / 2, a + TRIM.flange / 2) + path(`M0.4 ${r2(-a)}L${r2(x)} ${r2(-y)}`, 'lb') + path(`M${r2(x - 1)} ${r2(-(y + 0.6))}L${r2(x + 3.2)} ${r2(-(y - 1.6))}L${r2(x + 2.4)} ${r2(-(y - 3))}L${r2(x - 1.6)} ${r2(-(y - 0.6))}Z`, 'lb');
  },
};

const handheld: LibEntry = {
  type: 'handheld',
  name: 'Handheld shower',
  from: 'trim',
  sizes: [
    { label: 'Holder', value: TRIM.holder },
    { label: 'Wand', value: TRIM.wand },
    { label: 'Off the valve line', value: 6 },
  ],
  sample: trimSample('handheld', 60),
  top(it) {
    const c = mid(it);
    return tbox(c - TRIM.holder / 2, 0, TRIM.holder, 0.5) + tbox(c - 0.6, 0.5, 1.2, 2) + circ(c, 3, TRIM.wandHead / 2);
  },
  front(it) {
    const c = mid(it);
    const a = it.elevation ?? 0;
    const low = a - (TRIM.wand - TRIM.wandHead) + 1; // the handle's end, below the holder
    // The holder on the wall, the wand sitting in it with its head up, the hose hanging in a loop.
    return circ(c, -a, TRIM.holder / 2) + `<rect class="lb" x="${r2(c - 0.6)}" y="${r2(-(a + 1.5))}" width="1.2" height="${r2(a + 1.5 - low)}" rx="0.6"/>` + circ(c, -(a + 1.5 + TRIM.wandHead / 2), TRIM.wandHead / 2) + path(`M${r2(c)} ${r2(-low)}C${r2(c)} ${r2(-(low - 16))} ${r2(c - 5)} ${r2(-(low - 16))} ${r2(c - 5)} ${r2(-(low - 6))}`);
  },
  side(it) {
    const a = it.elevation ?? 0;
    const low = a - (TRIM.wand - TRIM.wandHead) + 1;
    return box(0, 0.5, a - TRIM.holder / 2, a + TRIM.holder / 2) + path(`M1.2 ${r2(-low)}L2.2 ${r2(-(a + 1.5))}`, 'lb') + circ(2.6, -(a + 1.5 + TRIM.wandHead / 2), TRIM.wandHead / 2);
  },
};

const tubSpout: LibEntry = {
  type: 'tub-spout',
  name: 'Tub spout',
  from: 'trim',
  sizes: [
    { label: 'Across', value: TRIM.spoutWide },
    { label: 'Out from the wall', value: TRIM.spoutOut },
    { label: 'Over the tub rim', value: 4 },
  ],
  sample: trimSample('spout', 19),
  top(it) {
    const c = mid(it);
    return tbox(c - TRIM.spoutWide / 2 - 0.25, 0, TRIM.spoutWide + 0.5, 0.5) + tbox(c - TRIM.spoutWide / 2, 0.5, TRIM.spoutWide, TRIM.spoutOut - 0.5, 'lb', 1.2);
  },
  front(it) {
    const c = mid(it);
    const a = it.elevation ?? 0;
    const w = TRIM.spoutWide;
    // The spout's end, as seen from the tub, and its opening underneath.
    return `<rect class="lb" x="${r2(c - w / 2)}" y="${r2(-(a + 1))}" width="${r2(w)}" height="${r2(TRIM.spoutTall)}" rx="0.8"/>` + path(`M${r2(c - w / 2 + 0.6)} ${r2(-(a - 0.6))}H${r2(c + w / 2 - 0.6)}`);
  },
  side(it) {
    const a = it.elevation ?? 0;
    const o = TRIM.spoutOut;
    return box(0, 0.5, a - 1.4, a + 1.4) + path(`M0.5 ${r2(-(a + 1))}H${r2(o - 1.2)}Q${r2(o)} ${r2(-(a + 1))} ${r2(o)} ${r2(-(a - 0.2))}V${r2(-(a - 1))}H${r2(o - 1.4)}V${r2(-(a - 0.2))}H0.5Z`, 'lb');
  },
};

/** The classes a view is drawn with, for where it's used: `lb` the outline, `lb2` inner lines, `dash` dashed inner lines. */
export function restyle(svg: string, cls: { lb: string; lb2: string; dash?: string }): string {
  return svg.replace(/class="lb2 lb-dash"/g, `class="${cls.dash ?? cls.lb2}"`).replace(/class="lb2"/g, `class="${cls.lb2}"`).replace(/class="lb"/g, `class="${cls.lb}"`);
}

/** How tall a thing stands, for its label: the vanity top, tub rim, toilet tank, shower curb. */
export function topOf(it: Item): number {
  if (it.type === 'vanity') return it.height ?? EXISTING.vanityTop;
  if (it.type === 'tub') return it.height ?? EXISTING.tubRim;
  if (it.type === 'toilet') return EXISTING.toiletTank;
  if (it.type === 'shower') return STD.curbHigh;
  if (it.type === 'mirror' || it.type === 'medicine-cabinet') return (it.elevation ?? 40) + (it.height ?? 30);
  const t = it.type as string;
  if (t === 'vanity-light' || t === 'sconce' || t === 'storage-cabinet') return (it.elevation ?? 0) + (it.height ?? 6);
  if (t === 'pedestal-sink' || t === 'wall-sink') return it.height ?? 34;
  return 6;
}

/**
 * A floating vanity (owner, Dec 30, from a wall-mount vanity's spec sheet): the top 36″ × 22″, 1½″ thick, with a 4″
 * splash; the box 34″ wide, 21¾″ deep and 23″ tall; on the back a 4¾″ hanging rail across the top (the blocking goes
 * behind it) and open 14½″ between that and a 3¾″ bottom rail for the drain and supplies. Set by its top AFF.
 */
const floatingVanity: LibEntry = {
  type: 'floating-vanity',
  name: 'Floating vanity',
  from: 'vanity',
  sizes: [
    { label: 'Width', value: 36, note: 'top; 24, 30, 36, 48, 60 made' },
    { label: 'Depth', value: 22, note: 'top' },
    { label: 'Top', value: 34, note: 'AFF, set by you' },
    { label: 'Top thickness', value: STD.topThick },
    { label: 'Cabinet', value: 23, note: 'high, 34″ wide, 21¾″ deep' },
    { label: 'Hanging rail', value: 4.75, note: 'across the top of the back' },
    { label: 'Open back', value: 14.5, note: 'between the rails, 3¾″ bottom rail' },
    { label: 'Sink cutout', value: 17.75, note: '× 11¾″, 4½″ off the front' },
    { label: 'Backsplash', value: STD.splash, note: 'high' },
  ],
  sample: () => ({ ...newPlanItem('vanity', '', 'new'), width: 34, depth: 21.75, height: 34, props: { mount: 'float', boxHigh: 23, topSide: 1, topFront: 0.25, sink: 'under', splash: STD.splash } }) as unknown as Item,
  top: (it, wl) => vanity.top(it, wl),
  front: (it, wl) => vanity.front(it, wl),
  side: (it) => vanity.side(it),
};

/** A wall-mounted sink: the basin on its hanger, no cabinet or column, the trap showing. */
const wallSink: LibEntry = {
  type: 'wall-sink',
  name: 'Wall-mounted sink',
  from: 'vanity',
  sizes: [
    { label: 'Width', value: 20 },
    { label: 'Depth', value: 18, note: 'wall to front' },
    { label: 'Rim', value: 34, note: 'AFF' },
  ],
  sample: () => ({ ...newPlanItem('vanity', '', 'new'), type: 'wall-sink', width: 20, depth: 18, height: 34, props: { mount: 'wall' } }) as unknown as Item,
  top: (it) => pedestal.top(it),
  front: (it) => pedestal.front(it),
  side: (it) => pedestal.side(it),
};

export const LIBRARY: LibEntry[] = [toilet, vanity, floatingVanity, tub, shower, mirror, medicine, door, windowE, pedestal, wallSink, vanityLight, sconce, storage, valveTrim, showerHead, handheld, tubSpout];
export const libraryOf = (type: string): LibEntry | undefined => LIBRARY.find((e) => e.type === type);

/** One view of a standard one, as a whole SVG, at `scale` px per inch, with the wall and floor for reference. */
export function libraryView(e: LibEntry, view: 'top' | 'front' | 'side', scale = 2.2): string {
  const it = e.sample();
  const inner = e[view](it);
  // What it covers, from its numbers: enough room around it to read.
  const pad = 6;
  let x0: number;
  let x1: number;
  let y0: number;
  let y1: number;
  let ref = '';
  const t = it.type as string;
  const hung = it.type === 'mirror' || it.type === 'medicine-cabinet' || t === 'vanity-light' || t === 'sconce' || t === 'storage-cabinet';
  const tall = it.type === 'door' ? (it.height ?? EXISTING.doorHead) + 8 : it.type === 'window' ? EXISTING.windowHead + 8 : hung ? (it.elevation ?? 40) + (it.height ?? 30) + 4 : (it.height ?? EXISTING.toiletTank) + 6;
  const top = Math.max(tall, it.type === 'toilet' ? EXISTING.toiletTank + 3 : it.type === 'vanity' ? EXISTING.vanityTop + 8 : it.type === 'shower' && showerSetup(it).glass !== 'none' ? showerSetup(it).top + 4 : 20);
  if (e.from === 'trim') {
    // Trim: just the thing and the wall behind it, not the floor.
    const a = it.elevation ?? 0;
    const hh = (it.height ?? 6) / 2 + 3;
    if (view === 'top') {
      x0 = it.position - 3;
      x1 = it.position + it.width + 3;
      y0 = -STD.wall - 1;
      y1 = it.depth + 3;
      ref = `<rect class="lb-wall" x="${r2(x0)}" y="${r2(-STD.wall)}" width="${r2(x1 - x0)}" height="${STD.wall}"/>`;
    } else if (view === 'front') {
      x0 = it.position - 4;
      x1 = it.position + it.width + 4 + (it.type === ('valve-trim' as Item['type']) ? TRIM.lever : 0);
      y0 = -(a + hh + 3);
      y1 = -(a - hh - (it.type === ('handheld' as Item['type']) ? 12 : 0));
    } else {
      x0 = -STD.wall - 2;
      x1 = it.depth + 4;
      y0 = -(a + hh + 3);
      y1 = -(a - hh);
      ref = `<rect class="lb-wall" x="${r2(-STD.wall)}" y="${r2(y0)}" width="${STD.wall}" height="${r2(y1 - y0)}"/>`;
    }
  } else if (view === 'top') {
    x0 = it.position - (it.type === 'door' || it.type === 'window' ? 14 : 3);
    x1 = it.position + it.width + (it.type === 'door' || it.type === 'window' ? 14 : 3);
    y0 = -STD.wall - 1;
    y1 = Math.max(reach(it), it.type === 'door' ? it.width : 2, it.type === 'shower' && showerSetup(it).door > 0 ? showerSetup(it).gy + showerSetup(it).door : 0) + 3;
    if (it.type !== 'door' && it.type !== 'window') ref = `<rect class="lb-wall" x="${r2(x0)}" y="${r2(-STD.wall)}" width="${r2(x1 - x0)}" height="${STD.wall}"/>`;
  } else if (view === 'front') {
    x0 = it.position - 4;
    x1 = it.position + it.width + 4;
    y0 = -top;
    y1 = 1;
    ref = `<path class="lb-floor" d="M${r2(x0)} 0H${r2(x1)}"/>`;
  } else {
    x0 = -STD.wall - 2;
    x1 = Math.max(reach(it) + (it.type === 'vanity' ? 2 : 0), 8) + 4;
    y0 = -top;
    y1 = 1;
    ref = (it.type === 'door' || it.type === 'window' ? '' : `<rect class="lb-wall" x="${r2(-STD.wall)}" y="${r2(-top)}" width="${STD.wall}" height="${r2(top)}"/>`) + `<path class="lb-floor" d="M${r2(x0)} 0H${r2(x1)}"/>`;
  }
  x0 -= pad / 2;
  x1 += pad / 2;
  y0 -= pad / 2;
  y1 += pad / 2;
  const w = x1 - x0;
  const h = y1 - y0;
  return `<svg class="lib-svg" viewBox="${r2(x0)} ${r2(y0)} ${r2(w)} ${r2(h)}" width="${r2(w * scale)}" height="${r2(h * scale)}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${e.name}, ${view}">${ref}${inner}</svg>`;
}
