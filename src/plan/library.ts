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
import { EXISTING } from './standards';
import { DOOR_JAMBS, TOILET_REACH, TOILET_WIDTH, newPlanItem, roughIn, topOverhang, type PlanItemType } from './items';

export interface LibSize {
  label: string;
  value: number;
  /** "AFF", or what it's measured to. */
  note?: string;
}

export interface LibEntry {
  type: Exclude<PlanItemType, 'bulkhead'>;
  name: string;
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
  curbDeep: 4,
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
    // The top's outline, the cabinet under it dashed when the top runs past it; the top stops at the wall's ends.
    const o = topOverhang(it);
    const x0 = it.position;
    const w = it.width;
    const d = it.depth;
    const t0 = Math.max(Math.min(0, x0), x0 - o.side);
    const t1 = Math.min(Math.max(wallLength, x0 + w), x0 + w + o.side);
    const past = t0 < x0 - 1e-6 || t1 > x0 + w + 1e-6 || o.front > 1e-6;
    return tbox(t0, 0, t1 - t0, d + o.front) + (past ? tbox(x0, 0, w, d, 'lb2 lb-dash') : '') + `<ellipse class="lb2" cx="${r2(x0 + w / 2)}" cy="${r2(d / 2 + 1)}" rx="${r2(Math.max(2, Math.min(w / 2 - 3, 9)))}" ry="${r2(Math.max(2, Math.min(d / 2 - 3, 7)))}"/>`;
  },
  front(it, wallLength = Infinity) {
    // Top past the cabinet (stopping at the wall's ends), doors with pulls, legs, the backsplash when it has one,
    // and a faucet on each sink's centerline (the vanity builder passes its sinks and faucet heights).
    const x0 = it.position;
    const w = it.width;
    const top = it.height ?? EXISTING.vanityTop;
    const o = topOverhang(it).side;
    const leg = STD.toeKickHigh;
    const doors = w >= 48 ? 4 : w >= 24 ? 2 : 1;
    const t0 = Math.max(Math.min(0, x0), x0 - o);
    const t1 = Math.min(Math.max(wallLength, x0 + w), x0 + w + o);
    let s = box(t0, t1 - t0, top - STD.topThick, top) + box(x0, w, leg, top - STD.topThick);
    s += path(`M${x0 + 1.5} ${-leg}v${leg}M${x0 + w - 1.5} ${-leg}v${leg}`);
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
    const base = num(it.props.faucetBase, top);
    const ftop = num(it.props.faucetTop, base + FAUCET.high);
    const at = Array.isArray(it.props.faucets) ? (it.props.faucets as number[]) : [x0 + w / 2];
    for (const c of at) s += faucet(c, base, ftop);
    return s;
  },
  side(it) {
    // Cabinet off the wall with its toe kick, the top past the front, the backsplash against the wall.
    const d = it.depth;
    const top = it.height ?? EXISTING.vanityTop;
    const o = topOverhang(it).front;
    let s = box(0, d, STD.toeKickHigh, top - STD.topThick);
    s += box(0, d - STD.toeKickDeep, 0, STD.toeKickHigh);
    s += box(0, d + o, top - STD.topThick, top);
    s += box(0, 0.75, top, top + STD.splash);
    // The doors' face, and the faucet behind the bowl.
    s += path(`M${d - 0.75} ${-STD.toeKickHigh}V${-(top - STD.topThick)}`) + faucetSide(4, top, top + FAUCET.high);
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

const shower: LibEntry = {
  type: 'shower',
  name: 'Shower',
  sizes: [
    { label: 'Width', value: 36 },
    { label: 'Depth', value: 36 },
    { label: 'Pan', value: STD.showerPan, note: 'thick' },
    { label: 'Curb', value: STD.curbDeep, note: `deep, ${formatInches(STD.curbHigh)} tall` },
  ],
  sample: () => newPlanItem('shower', '', 'new'),
  top(it) {
    // The pan with its drain, the curb along the open side.
    const x0 = it.position;
    const w = it.width;
    const d = it.depth;
    const p = d - STD.curbDeep;
    return tbox(x0, 0, w, d) + path(`M${x0} ${p}H${x0 + w}`, 'lb') + path(`M${x0} 0L${x0 + w} ${p}M${x0 + w} 0L${x0} ${p}`) + `<circle class="lb2" cx="${r2(x0 + w / 2)}" cy="${r2(p / 2)}" r="1.6"/>`;
  },
  front(it) {
    // From the room: the curb across the opening.
    return box(it.position, it.width, 0, STD.curbHigh);
  },
  side(it) {
    // The pan from the wall to the curb, the curb at the front.
    const d = it.depth;
    return box(0, d - STD.curbDeep, 0, STD.showerPan) + box(d - STD.curbDeep, STD.curbDeep, 0, STD.curbHigh);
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
  return 6;
}

export const LIBRARY: LibEntry[] = [toilet, vanity, tub, shower, mirror, medicine, door, windowE];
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
  const hung = it.type === 'mirror' || it.type === 'medicine-cabinet';
  const tall = it.type === 'door' ? (it.height ?? EXISTING.doorHead) + 8 : it.type === 'window' ? EXISTING.windowHead + 8 : hung ? (it.elevation ?? 40) + (it.height ?? 30) + 4 : (it.height ?? EXISTING.toiletTank) + 6;
  const top = Math.max(tall, it.type === 'toilet' ? EXISTING.toiletTank + 3 : it.type === 'vanity' ? EXISTING.vanityTop + 8 : 20);
  if (view === 'top') {
    x0 = it.position - (it.type === 'door' || it.type === 'window' ? 14 : 3);
    x1 = it.position + it.width + (it.type === 'door' || it.type === 'window' ? 14 : 3);
    y0 = -STD.wall - 1;
    y1 = Math.max(it.depth, it.type === 'door' ? it.width : 2) + 3;
    if (it.type !== 'door' && it.type !== 'window') ref = `<rect class="lb-wall" x="${r2(x0)}" y="${r2(-STD.wall)}" width="${r2(x1 - x0)}" height="${STD.wall}"/>`;
  } else if (view === 'front') {
    x0 = it.position - 4;
    x1 = it.position + it.width + 4;
    y0 = -top;
    y1 = 1;
    ref = `<path class="lb-floor" d="M${r2(x0)} 0H${r2(x1)}"/>`;
  } else {
    x0 = -STD.wall - 2;
    x1 = Math.max(it.depth + (it.type === 'vanity' ? 2 : 0), 8) + 4;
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
