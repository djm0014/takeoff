/**
 * Connects the vanity wall's settings to the shared job record, so a
 * measurement lives in one place:
 *
 * - wall width and ceiling come from the floor plan (read only here)
 * - studs, finish, open or finished, first stud: the wall record (shared with framing)
 * - "who is this bathroom for": the job's preset
 * - the toilet: the floor plan's toilet on this wall (heights kept on it)
 * - the vanity's width, depth and place: the floor plan's vanity item
 *
 * Moving the vanity in the floor plan makes the vanity screen use that spot
 * ("Set from left"); centering it on the vanity screen moves it in the plan.
 */
import { myStarts } from '../settings/myNumbers';
import type { Id, Item, JobDoc, Preset, StudSize, Wall } from '../data/model';
import { formatInches, parseInches } from '../lib/inches';
import { TOILET_REACH, newPlanItem, topOverhang } from '../plan/items';
import { lastMode } from '../plan/pointDetail';
import { STUD_DEPTH } from '../plan/room';
import { sinkSides } from '../plan/sideStops';
import { DEF, PRESETS, PRESET_KEYS, type VanityD } from './settings';
import { solve } from './solve';
import { vanityProps } from './draw';

const fmtN = (v: number) => formatInches(v, { mark: false });
const num = (s: string | undefined): number | null => parseInches(String(s ?? ''));

/** Keys whose values come from elsewhere on the record and aren't stored with the settings. */
const DERIVED = ['wall', 'ceil', 'studd', 'wfin', 'wallc', 'stud', 'wc', 'wcx', 'wcri', 'wcmove', 'wcseat', 'wct', 'wch', 'wcs', 'qtoilet', '_plan', 'sidel', 'sidelw', 'sider', 'siderw'];

/** Toilet heights kept on the toilet item, by setting key. */
const TOILET_PROPS: Record<string, string> = { wcseat: 'seat', wct: 'tankTop', wch: 'supplyHeight', wcs: 'supplyOffset' };

const pick = (items: Item[]) => items.find((i) => i.status === 'new') ?? items[0] ?? null;
export const vanityItemOf = (doc: JobDoc, wallId: Id): Item | null =>
  pick(doc.items.filter((i) => i.wallId === wallId && i.type === 'vanity' && i.status !== 'remove'));
export const toiletItemOf = (doc: JobDoc, wallId: Id): Item | null =>
  pick(doc.items.filter((i) => i.wallId === wallId && i.type === 'toilet' && i.status !== 'remove'));

function wallAndRoom(doc: JobDoc, wallId: Id) {
  const wall = doc.walls.find((w) => w.id === wallId);
  if (!wall) throw new Error('Wall not found.');
  const room = doc.rooms.find((r) => r.id === wall.roomId);
  return { wall, ceiling: room?.ceilingHeight ?? 96 };
}

/** The vanity settings for a wall, with everything shared filled in from the record. */
/** Starting answers for a wall's first vanity, where they differ from the old tool's. */
export const FIRST_TIME: VanityD = { rec: 'none' };

export function readVanity(doc: JobDoc, wallId: Id): VanityD {
  const { wall, ceiling } = wallAndRoom(doc, wallId);
  const stored = wall.vanity ?? null;
  // A wall set up for the first time starts with the mirror and lights only (owner, Dec 13:
  // "it should just be mirror and lights"); the old tool's DEF also had the vanity outlet.
  const D: VanityD = { ...DEF, ...(stored ? {} : FIRST_TIME), ...(stored ?? {}) };
  const jobKey = PRESET_KEYS[doc.job.preset] ?? 'std';

  D.wall = fmtN(wall.length);
  D.ceil = fmtN(ceiling);
  D.studd = String(STUD_DEPTH[wall.studSize]);
  D.wfin = fmtN(wall.finishThickness);
  D.wallc = wall.open ? 'open' : 'closed';
  D.stud = wall.firstStud === null ? '' : fmtN(wall.firstStud);

  const t = toiletItemOf(doc, wallId);
  if (t) {
    const ri = typeof t.props.roughIn === 'number' ? t.props.roughIn : 12;
    D.wc = 'left';
    D.wcx = fmtN(t.position + t.width / 2);
    D.wcri = fmtN(ri);
    D.wcmove = t.props.flange === 'move' || t.props.flange === 'keep' ? t.props.flange : t.status === 'new' ? 'move' : 'keep';
    for (const [k, prop] of Object.entries(TOILET_PROPS)) {
      const v = t.props[prop];
      if (typeof v === 'number') D[k] = fmtN(v);
    }
  } else D.wc = 'none';

  // Existing plumbing and electrical measured on the floor plan (step 4): the drain and light box that
  // stay come from their points, read-only here, so they're measured once.
  const fromPlan: string[] = [];
  const pt = (kind: string) => doc.items.find((i) => i.type === 'point' && i.wallId === wallId && i.props.kind === kind && i.status === 'existing') ?? null;
  const drain = pt('sinkDrain');
  if (drain) {
    D.exdx = fmtN(drain.position);
    fromPlan.push('exdx');
  }
  const light = pt('light');
  if (light) {
    D.lbx = fmtN(light.position);
    D.lbh = fmtN(light.elevation ?? 0);
    fromPlan.push('lbx', 'lbh');
  }
  D._plan = fromPlan.join(',');

  // A preset picked on the job (or never applied here) sets its starting heights, like picking it in the old tool.
  if (!stored || stored.preset !== jobKey) {
    Object.assign(D, PRESETS[jobKey]);
    D.preset = jobKey;
  }
  // A new vanity wall starts at your heights (Bath settings → My numbers, Dec 13); a wall already
  // laid out keeps its own.
  if (!stored) {
    const my = myStarts();
    const set = (k: string, v: number | undefined) => v !== undefined && (D[k] = fmtN(v));
    set('rech', my.outlet);
    set('woh', my.lowOutlet);
    set('bidh', my.bidet);
    set('drain', my.sinkDrain);
    set('sup', my.sinkSupply);
    set('ctr', my.counter);
  }

  const v = vanityItemOf(doc, wallId);
  if (v) {
    // Its top (the counter, or a sink's rim), once the vanity layout has set it.
    if (typeof v.height === 'number' && v.height > 0) D[D.sink === 'ped' ? 'prim' : 'ctr'] = fmtN(v.height);
    if (D.sink === 'ped') {
      D.pw = fmtN(v.width);
      D.pd = fmtN(v.depth);
    } else {
      D.vw = fmtN(v.width);
      D.vd = fmtN(v.depth);
      const o = topOverhang(v);
      D.ohs = fmtN(o.side);
      D.ohf = fmtN(o.front);
    }
    // What the sink's 15″ is measured to each side (step 4, Dec 24): the corner, or a tub, shower or another
    // vanity nearer, read fresh each time.
    const sides = sinkSides(doc, wall, v.id, v.position, v.position + v.width);
    D.sidel = fmtN(sides.left.at);
    D.sidelw = sides.left.what;
    D.sider = fmtN(sides.right.at);
    D.siderw = sides.right.what;
    // Moved in the floor plan since: use that spot.
    const R = solve(D);
    if (Math.abs(R.x0 - v.position) > 1 / 32) {
      D.vpos = 'left';
      D.voff = fmtN(v.position);
    }
  }
  return D;
}

/** Save vanity settings, writing shared values back where they live. */
export function writeVanity(doc: JobDoc, wallId: Id, D: VanityD): void {
  const { wall } = wallAndRoom(doc, wallId);
  const keep: VanityD = {};
  for (const [k, val] of Object.entries(D)) if (!DERIVED.includes(k)) keep[k] = val;
  wall.vanity = keep;

  const studd = num(D.studd);
  const size = (Object.keys(STUD_DEPTH) as StudSize[]).find((s) => studd !== null && Math.abs(STUD_DEPTH[s] - studd) < 0.01);
  if (size) wall.studSize = size;
  const fin = num(D.wfin);
  if (fin !== null && fin >= 0) wall.finishThickness = fin;
  wall.open = D.wallc !== 'closed';
  wall.firstStud = num(D.stud);

  const preset = (Object.keys(PRESET_KEYS) as Preset[]).find((p) => PRESET_KEYS[p] === D.preset);
  if (preset) doc.job.preset = preset;

  const t = toiletItemOf(doc, wallId);
  if (t) {
    const c = num(D.wcx);
    if (c !== null) t.position = c - t.width / 2;
    const ri = num(D.wcri);
    if (ri !== null && ri > 0) {
      t.props.roughIn = ri;
      t.depth = ri + TOILET_REACH;
    }
    if (D.wcmove === 'move' || D.wcmove === 'keep') t.props.flange = D.wcmove;
    for (const [k, prop] of Object.entries(TOILET_PROPS)) {
      const v = num(D[k]);
      if (v !== null) t.props[prop] = v;
    }
  }

  // Existing drain and light box unlocked and changed on the vanity wall: the floor plan's points move too.
  const plan = (D._plan ?? '').split(',');
  const pt = (kind: string) => doc.items.find((i) => i.type === 'point' && i.wallId === wallId && i.props.kind === kind && i.status === 'existing') ?? null;
  const drain = pt('sinkDrain');
  const dx = num(D.exdx);
  if (drain && plan.includes('exdx') && dx !== null) drain.position = dx;
  const light = pt('light');
  const lx = num(D.lbx);
  const lh = num(D.lbh);
  if (light && plan.includes('lbx') && lx !== null) light.position = lx;
  if (light && plan.includes('lbh') && lh !== null) light.elevation = lh;

  const v = vanityItemOf(doc, wallId);
  if (v) {
    const R = solve(D);
    v.position = R.x0;
    v.width = R.vw;
    const dep = num(D.sink === 'ped' ? D.pd : D.vd);
    if (dep !== null && dep > 0) v.depth = dep;
    // Its look from the vanity builder (sink type, sinks, faucets), for elevations and sections (owner, Dec 19).
    Object.assign(v.props, vanityProps(D, R));
    for (const k of ['mount', 'boxHigh', 'blockLo', 'blockHi']) if (v.props[k] === undefined) delete v.props[k];
    // The top's height lives on the plan's vanity, so every drawing draws it there (owner, Dec 30: a floating vanity
    // is "set by the top height"): the counter, or a sink's rim.
    if (Number.isFinite(R.counter) && R.counter > 0) v.height = R.counter;
    if (D.sink !== 'ped') {
      const os = num(D.ohs);
      const of = num(D.ohf);
      if (os !== null && os >= 0) v.props.topSide = os;
      if (of !== null && of >= 0) v.props.topFront = of;
    }
  }
}

/** Put a new vanity on a wall, centered, and start its settings. */
/**
 * A vanity just placed on a wall that has no other vanity kept: the layout starts over, setup questions and all
 * (owner, Dec 13: a wall set up before "doesn't show" the vanity setup). Old answers stayed with the wall.
 */
export function freshVanityWall(doc: JobDoc, wall: Wall, placed: Item): void {
  const other = doc.items.some((i) => i.wallId === wall.id && i.type === 'vanity' && i.id !== placed.id && i.status !== 'remove');
  if (!other) wall.vanity = null;
}

export function addVanity(doc: JobDoc, wall: Wall): Item {
  wall.vanity = doc.items.some((i) => i.wallId === wall.id && i.type === 'vanity' && i.status !== 'remove') ? wall.vanity : null;
  const D = readVanity(doc, wall.id);
  const it = newPlanItem('vanity', wall.id, 'new');
  it.width = num(D.vw) ?? 36;
  it.depth = num(D.vd) ?? 21;
  it.position = Math.max(0, Math.round(((wall.length - it.width) / 2) * 16) / 16);
  doc.items.push(it);
  writeVanity(doc, wall.id, { ...readVanity(doc, wall.id), vpos: 'center' });
  return it;
}

/**
 * The outlets the vanity tab places: the vanity outlet (`rec`), the bidet outlet (`bid`) and the wall outlet (`wo`).
 * Owner, Dec 11: "there is no need to distinguish them from other outlets. those names just act as a way finder. they
 * will be whatever type of outlet is chosen. we can still have them link so default heights and such can be
 * assigned. but they are just outlets." So each is a plain outlet point; `at` only says where to find it.
 */
export type VanityOutletKey = 'rec' | 'bid' | 'wo';
const OUTLET_AT: Record<VanityOutletKey, string> = { rec: 'by the vanity', bid: 'by the toilet (bidet)', wo: '' };

/** An outlet's Simple / Detailed choices, kept with the vanity settings (`recp`, `bidp`, `wop`). */
export function vanityOutletProps(D: VanityD, key: VanityOutletKey = 'rec'): Record<string, unknown> {
  try {
    const p = JSON.parse(D[`${key}p`] || '{}') as Record<string, unknown>;
    return p && typeof p === 'object' ? p : {};
  } catch {
    return {};
  }
}

/** The vanity tab's outlets as outlet points. Not stored on the record: places from the vanity's solve. */
export function vanityOutletPoints(D: VanityD, wallId: Id): Item[] {
  const R = solve(D);
  const spots: [VanityOutletKey, { x: number; aff: number } | null][] = [
    ['rec', D.rec !== 'none' ? (R.rec ?? null) : null],
    ['bid', R.outs.find((o) => o.key === 'bid') ?? null],
    ['wo', R.outs.find((o) => o.key === 'wo') ?? null],
  ];
  return spots.flatMap(([key, at]) => {
    if (!at) return [];
    // Never set yet: starts the way the last new point was set, like any outlet.
    const own = D[`${key}p`] === undefined && lastMode('new') ? { detailed: true } : vanityOutletProps(D, key);
    const pt: Item = {
      id: key === 'rec' ? `vanity-outlet:${wallId}` : `vanity-outlet:${wallId}:${key}`,
      wallId,
      type: 'point',
      status: 'new',
      position: at.x,
      width: 0,
      depth: 0,
      height: null,
      elevation: at.aff,
      label: '',
      props: { ...own, kind: 'outlet', ...(OUTLET_AT[key] ? { at: OUTLET_AT[key] } : {}) },
    };
    return [pt];
  });
}

/** One of them (the vanity outlet unless named), or null when it's off. */
export function vanityOutletPoint(D: VanityD, wallId: Id, key: VanityOutletKey = 'rec'): Item | null {
  const suffix = key === 'rec' ? '' : `:${key}`;
  return vanityOutletPoints(D, wallId).find((p) => p.id === `vanity-outlet:${wallId}${suffix}`) ?? null;
}

/** Keep an outlet point's choices with the vanity settings. */
export function keepVanityOutlet(D: VanityD, pt: Item, key: VanityOutletKey = 'rec'): void {
  const { detailed, detail } = pt.props;
  D[`${key}p`] = JSON.stringify({ ...(detailed ? { detailed } : {}), ...(detail && Object.keys(detail as object).length ? { detail } : {}) });
}
