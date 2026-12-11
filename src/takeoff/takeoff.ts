/**
 * The job's takeoff (Milestone 7a): board, drywall and waterproofing from the
 * floor plan, with prices. Rules from the owner, Nov 29, 2026 (docs/takeoffs.md):
 * water-resistant board around the tub or shower, drywall everywhere else,
 * Kerdi pan, curb and seam banding, Ardex 8+9 two coats up a set height.
 * Framing is left off on purpose.
 */
import type { Item, JobDoc, Wall } from '../data/model';
import { formatInches } from '../lib/inches';
import { geometry, roomWalls } from '../plan/room';
import { wallTitle } from '../plan/wallNames';
import { DEF as TILE_DEF } from '../tile/settings';
import { compute, type SheetLayout } from './sheets';
import { tileTakeoff } from './tile';

/* ---------- products and settings ---------- */

/** sheet → sheets, box → boxes. */
export const unitPlural = (u: string) => (/(x|s|ch|sh)$/.test(u) ? u + 'es' : u + 's');

export type ProductKey = 'durock' | 'denshield' | 'wetOther' | 'drywall8' | 'drywall12' | 'kerdiTray' | 'kerdiCurb' | 'kerdiBand' | 'ardex' | 'thinset' | 'grout';

export interface Product {
  name: string;
  /** How it's bought: sheet, each, roll, kit. */
  unit: string;
  /** Sample price to start; the owner sets real prices on the Takeoffs screen. */
  price: number;
  /** Sheet size, inches: long side, short side. */
  sheet?: [number, number];
}

export const PRODUCTS: Record<ProductKey, Product> = {
  durock: { name: 'Durock 36″ × 60″', unit: 'sheet', price: 16, sheet: [60, 36] },
  denshield: { name: 'DensShield 32″ × 60″', unit: 'sheet', price: 24, sheet: [60, 32] },
  wetOther: { name: 'Water-resistant board 48″ × 96″', unit: 'sheet', price: 30, sheet: [96, 48] },
  drywall8: { name: 'Drywall 1/2″ 48″ × 96″', unit: 'sheet', price: 15, sheet: [96, 48] },
  drywall12: { name: 'Drywall 1/2″ 48″ × 144″', unit: 'sheet', price: 22, sheet: [144, 48] },
  kerdiTray: { name: 'Kerdi shower pan', unit: 'each', price: 300 },
  kerdiCurb: { name: 'Kerdi shower curb', unit: 'each', price: 90 },
  kerdiBand: { name: 'Kerdi-Band seam banding', unit: 'roll', price: 45 },
  ardex: { name: 'Ardex 8+9 sealing system', unit: 'kit', price: 100 },
  thinset: { name: 'Thinset mortar, 50 lb', unit: 'bag', price: 28 },
  grout: { name: 'Grout, 25 lb', unit: 'bag', price: 30 },
};

export type WetBoard = 'durock' | 'denshield' | 'wetOther';
export type Drywall = 'drywall8' | 'drywall12';

export interface TakeoffSettings {
  /** Water-resistant board on the walls around the tub or shower. */
  wetBoard: WetBoard;
  drywall: Drywall;
  /** Drywall the ceiling too (off: kept in most small-bath remodels). */
  ceiling: boolean;
  /**
   * Ardex 8+9 on the wet walls up to this height above the floor (AFF). 72″ to
   * start: IRC R702.4 (2024) wants shower walls waterproofed and finished to
   * at least 72″ above the drain (owner's code text, Nov 29, 2026).
   * Replaces the first build's ardexHeight (measured from the tub or pan).
   */
  ardexTo: number;
  ardexCoats: number;
  /** Square feet one Ardex 8+9 kit covers, one coat. Assumed until set from the product sheet. */
  ardexCoverage: number;
  /** Kerdi-Band roll length, feet (10 m roll = 32.8′). */
  bandRoll: number;
  /** Framing on center, for where sheet joints land. */
  spacing: number;
  /** Extra tile for breakage and spares, percent, on top of the count from the layout. */
  tileExtra: number;
}

/** IRC 2024 R702.4 (owner's code text): shower walls waterproofed and finished to at least 72″ above the drain. */
export const CODE_WET_HEIGHT = 72;

export const SETTINGS0: TakeoffSettings = { wetBoard: 'durock', drywall: 'drywall8', ceiling: false, ardexTo: 72, ardexCoats: 2, ardexCoverage: 100, bandRoll: 32.8, spacing: 16, tileExtra: 5 };

export function readSettings(doc: JobDoc): TakeoffSettings {
  const saved = (doc.takeoff?.settings ?? {}) as Partial<TakeoffSettings>;
  const S: TakeoffSettings = { ...SETTINGS0 };
  for (const k of Object.keys(SETTINGS0) as (keyof TakeoffSettings)[]) {
    if (typeof saved[k] === typeof SETTINGS0[k]) (S as unknown as Record<string, unknown>)[k] = saved[k];
  }
  if (!(S.wetBoard in PRODUCTS)) S.wetBoard = SETTINGS0.wetBoard;
  if (!(S.drywall in PRODUCTS)) S.drywall = SETTINGS0.drywall;
  return S;
}

export function writeSettings(doc: JobDoc, S: TakeoffSettings): void {
  doc.takeoff = { ...(doc.takeoff ?? {}), settings: { ...S } };
}

/* ---------- surfaces ---------- */

export interface Surface {
  /** "Wall 1, above the tub" */
  label: string;
  wallId: string | null;
  /** wet: around the tub or shower; tiled: the rest of a tiled wall (board, no waterproofing). */
  kind: 'wet' | 'tiled' | 'dry' | 'ceiling';
  product: ProductKey;
  /** Across the framing, and up the wall (or the room's short side for a ceiling). */
  x: number;
  y: number;
  layout: SheetLayout;
  /** Wet walls: what it sits on, and how high it starts. */
  base?: 'tub' | 'shower';
  bottom: number;
}

interface Span {
  a: number;
  b: number;
  bottom: number;
  base: 'tub' | 'shower';
  /** Which side of this wall the tub or shower is on: its own wall, or the end of one on the next wall. */
  on: 'this' | 'left' | 'right';
}

const wetItems = (doc: JobDoc, w: Wall) => doc.items.filter((i) => i.wallId === w.id && (i.type === 'tub' || i.type === 'shower') && i.status !== 'remove');
const bottomOf = (i: Item) => (i.type === 'tub' ? (typeof i.height === 'number' ? i.height : TILE_DEF.tubH) : 0);
const baseOf = (i: Item): 'tub' | 'shower' => (i.type === 'tub' ? 'tub' : 'shower');
const r16 = (v: number) => Math.round(v * 16) / 16;

export interface Takeoff {
  /** Why there's nothing (yet) to take off, if so. */
  missing: string[];
  /** Assumptions and things to know, in plain words. */
  notes: string[];
  surfaces: Surface[];
  lines: Line[];
  total: number;
}

export type Group = 'Board' | 'Waterproofing' | 'Tile' | 'Setting materials';
export const GROUPS: Group[] = ['Board', 'Waterproofing', 'Tile', 'Setting materials'];

export interface Line {
  /** A product key, or `tile:3x12` / `part:…` for this job's own materials. */
  key: string;
  group: Group;
  name: string;
  qty: number;
  unit: string;
  price: number;
  /** The price is the app's sample, not one you set. */
  sample: boolean;
  samplePrice: number;
  /** Where its price is kept: the phone, for every job (board, Ardex…), or this job (its tile). */
  scope: 'app' | 'job';
  /** Tile lines: the size key, to set square feet per box. */
  box?: { key: string; sf: number; assumed: boolean };
  cost: number;
  /** How the quantity was figured, one step per line. */
  how: string[];
}

/** Each wall's wet spans (around the tub or shower) and dry spans (the rest). */
function wallSpans(doc: JobDoc, tiled: Map<string, [number, number] | null>): { wall: Wall; number: number; height: number; wet: Span[]; dry: [number, number][]; tiled: [number, number][]; leftCornerWet: boolean; leftNeighbor: number }[] {
  const room = doc.rooms[0]!;
  const walls = roomWalls(doc, room.id);
  const g = geometry(doc, room.id);
  const H = room.ceilingHeight;
  const out = walls.map((wall, k) => {
    const wg = g.walls[k];
    const len = wall.length;
    const wet: Span[] = [];
    for (const it of wetItems(doc, wall)) wet.push({ a: it.position, b: it.position + it.width, bottom: bottomOf(it), base: baseOf(it), on: 'this' });
    if (wg?.leftCorner === 'inside') {
      const lw = walls[wg.leftNeighbor];
      if (lw) for (const it of wetItems(doc, lw)) if (it.position + it.width >= lw.length - 1) wet.push({ a: 0, b: it.depth, bottom: bottomOf(it), base: baseOf(it), on: 'left' });
    }
    if (wg?.rightCorner === 'inside') {
      const rw = walls[wg.rightNeighbor];
      if (rw) for (const it of wetItems(doc, rw)) if (it.position <= 1) wet.push({ a: len - it.depth, b: len, bottom: bottomOf(it), base: baseOf(it), on: 'right' });
    }
    // Clip to the wall and merge overlaps.
    const spans = wet
      .map((s) => ({ ...s, a: Math.max(0, s.a), b: Math.min(len, s.b) }))
      .filter((s) => s.b - s.a >= 1)
      .sort((p, q) => p.a - q.a);
    const merged: Span[] = [];
    for (const s of spans) {
      const last = merged[merged.length - 1];
      if (last && s.a <= last.b + 0.5) {
        last.b = Math.max(last.b, s.b);
        last.bottom = Math.min(last.bottom, s.bottom);
      } else merged.push({ ...s });
    }
    const dry: [number, number][] = [];
    let x = 0;
    for (const s of merged) {
      if (s.a - x >= 1) dry.push([x, s.a]);
      x = Math.max(x, s.b);
    }
    if (len - x >= 1) dry.push([x, len]);
    // A tiled wall gets board wherever it's tiled (owner: "a water resistant board material on tiled walls").
    // An end wall's tile may stop part way: board to there, drywall past it.
    const tSpan = tiled.has(wall.id) ? (tiled.get(wall.id) ?? [0, len]) : null;
    const tiledParts: [number, number][] = [];
    const dryParts: [number, number][] = [];
    for (const [a, b] of dry) {
      if (!tSpan) {
        dryParts.push([a, b]);
        continue;
      }
      const ta = Math.max(a, tSpan[0]);
      const tb = Math.min(b, tSpan[1]);
      if (tb - ta >= 1) tiledParts.push([ta, tb]);
      if (ta - a >= 1) dryParts.push([a, Math.min(b, ta)]);
      if (b - tb >= 1) dryParts.push([Math.max(a, tb), b]);
    }
    return { wall, number: k + 1, height: H, wet: merged, dry: dryParts.sort((p, q) => p[0] - q[0]), tiled: tiledParts, leftCornerWet: false, wg, leftNeighbor: wg?.leftNeighbor ?? -1 };
  });
  // Inside corners with wet board on both sides (a Kerdi-Band corner).
  for (const w of out) {
    if (w.wg?.leftCorner !== 'inside') continue;
    const n = out[w.wg.leftNeighbor];
    const mine = w.wet.some((s) => s.a <= 0.5);
    const theirs = n?.wet.some((s) => s.b >= n.wall.length - 0.5);
    w.leftCornerWet = !!(mine && theirs);
  }
  return out;
}

/**
 * Sheets for a set of surfaces of one product. A section no longer than a
 * sheet takes one piece per course, corner to corner with no joint, and those
 * pieces share sheets across walls (a 60″ sheet gives two 30″ tub-end pieces).
 * Longer sections use the old calculator's layout, joints on studs.
 * Deliberate change from the old tool, which kept offcuts only when they
 * spanned two stud bays (Nov 29, 2026).
 */
export function sheetCount(sheet: [number, number], list: Surface[]): { sheets: number; how: string[] } {
  const [L, W] = sheet;
  const how: string[] = [];
  const pieces: number[] = [];
  let sheets = 0;
  for (const s of list) {
    const size = `${formatInches(s.x)} × ${formatInches(s.y)}`;
    if (s.x <= L + 0.01) {
      const n = s.layout.rows.length;
      for (let i = 0; i < n; i++) pieces.push(s.x);
      how.push(`${s.label}: ${size}, ${n} piece${n === 1 ? '' : 's'} ${formatInches(s.x)} long`);
    } else {
      sheets += s.layout.sheets;
      how.push(`${s.label}: ${size}, ${s.layout.sheets} sheet${s.layout.sheets === 1 ? '' : 's'}${s.layout.reused ? ` (${s.layout.reused} offcut${s.layout.reused === 1 ? '' : 's'} reused)` : ''}, joints on studs`);
    }
  }
  if (pieces.length) {
    // First fit, longest first.
    const left: number[] = [];
    for (const p of pieces.sort((a, b) => b - a)) {
      const i = left.findIndex((r) => r >= p - 0.01);
      if (i >= 0) left[i]! -= p;
      else left.push(L - p);
    }
    sheets += left.length;
    if (list.some((s) => s.x > L + 0.01) || pieces.length > 1) how.push(`${pieces.length} piece${pieces.length === 1 ? '' : 's'} under ${formatInches(L)} cut from ${left.length} sheet${left.length === 1 ? '' : 's'}`);
  }
  void W;
  return { sheets, how };
}

const where = (s: Span): string => (s.on === 'this' ? (s.base === 'tub' ? 'above the tub' : 'at the shower') : s.base === 'tub' ? 'tub end' : 'shower end');

/** Seams in a sheet layout, inches: between courses and at the end joints. */
function seams(L: SheetLayout, x: number): number {
  let n = 0;
  L.rows.forEach((r, i) => {
    if (i > 0) n += x;
    n += r.joints.length * r.h;
  });
  return n;
}

export function takeoff(doc: JobDoc, S: TakeoffSettings, prices: Partial<Record<string, number>> = {}): Takeoff {
  const missing: string[] = [];
  const notes: string[] = [];
  const room = doc.rooms[0];
  const walls = room ? roomWalls(doc, room.id) : [];
  if (!room || walls.length < 3 || walls.some((w) => w.length <= 0)) {
    missing.push('Draw the room in the floor plan first: the takeoff reads its walls and ceiling height.');
    return { missing, notes, surfaces: [], lines: [], total: 0 };
  }
  const g = geometry(doc, room.id);
  if (!g.closed) missing.push("The floor plan's room isn't closed yet; walls are figured as drawn.");
  const tile = tileTakeoff(doc, S);
  missing.push(...tile.missing);
  const spans = wallSpans(doc, new Map(tile.walls.map((w) => [w.id, w.span])));
  const surfaces: Surface[] = [];
  const wet = PRODUCTS[S.wetBoard];
  const dry = PRODUCTS[S.drywall];
  let bandIn = 0;
  const bandHow: string[] = [];
  let ardexSf = 0;
  const ardexHow: string[] = [];

  // Demo marks: once any wall is marked, only the walls gutted to the studs get new board or drywall.
  const marked = walls.some((w) => w.demo);
  if (marked) notes.push('Board and drywall only on the walls marked "gut to studs" in Demo.');
  for (const w of spans) {
    if (marked && w.wall.demo !== 'gut') continue;
    for (const s of w.wet) {
      const x = r16(s.b - s.a);
      const y = r16(w.height - s.bottom);
      if (y <= 0) continue;
      const layout = compute(x, y, S.spacing, wet.sheet![0], wet.sheet![1]);
      surfaces.push({ label: `${wallTitle(doc, w.wall)}, ${where(s)}`, wallId: w.wall.id, kind: 'wet', product: S.wetBoard, x, y, layout, base: s.base, bottom: s.bottom });
      const sm = seams(layout, x);
      bandIn += sm + x;
      bandHow.push(`${wallTitle(doc, w.wall)}, ${where(s)}: ${formatInches(sm)} of board seams, ${formatInches(x)} where the ${s.base === 'tub' ? 'tub' : 'pan'} meets the wall`);
      const ah = Math.max(0, Math.min(S.ardexTo, w.height) - s.bottom);
      ardexSf += (x * ah) / 144;
      ardexHow.push(`${wallTitle(doc, w.wall)}, ${where(s)}: ${formatInches(x)} × ${formatInches(ah)} = ${((x * ah) / 144).toFixed(1)} sq ft`);
    }
    if (w.leftCornerWet) {
      const h = w.height - Math.max(...w.wet.filter((s) => s.a <= 0.5).map((s) => s.bottom));
      bandIn += h;
      bandHow.push(`Inside corner, walls ${spans[w.leftNeighbor]?.number} and ${w.number}: ${formatInches(h)}`);
    }
    for (const [a, b] of w.tiled) {
      const x = r16(b - a);
      const y = w.height;
      const next = w.wet.find((s) => Math.abs(s.a - b) < 0.6 || Math.abs(s.b - a) < 0.6);
      const part = next ? `, tile past the ${next.base === 'tub' ? 'tub' : 'pan'}` : w.tiled.length === 1 && !w.wet.length ? ', tiled' : a <= 0.5 ? ', left part, tiled' : b >= w.wall.length - 0.5 ? ', right part, tiled' : ', middle part, tiled';
      surfaces.push({ label: `${wallTitle(doc, w.wall)}${part}`, wallId: w.wall.id, kind: 'tiled', product: S.wetBoard, x, y, layout: compute(x, y, S.spacing, wet.sheet![0], wet.sheet![1]), bottom: 0 });
    }
    for (const [a, b] of w.dry) {
      const x = r16(b - a);
      const y = w.height;
      const layout = compute(x, y, S.spacing, dry.sheet![0], dry.sheet![1]);
      const part = w.dry.length === 1 && !w.wet.length ? '' : a <= 0.5 ? ', left part' : b >= w.wall.length - 0.5 ? ', right part' : ', middle part';
      surfaces.push({ label: `${wallTitle(doc, w.wall)}${part}`, wallId: w.wall.id, kind: 'dry', product: S.drywall, x, y, layout, bottom: 0 });
    }
  }
  if ((S.ceiling || room.demoCeiling) && g.closed && g.area > 0) {
    const xs = g.inner.map((p) => p.x);
    const ys = g.inner.map((p) => p.y);
    const dx = Math.max(...xs) - Math.min(...xs);
    const dy = Math.max(...ys) - Math.min(...ys);
    const x = r16(Math.max(dx, dy));
    const y = r16(Math.min(dx, dy));
    surfaces.push({ label: 'Ceiling', wallId: null, kind: 'ceiling', product: S.drywall, x, y, layout: compute(x, y, S.spacing, dry.sheet![0], dry.sheet![1]), bottom: 0 });
    if (Math.abs(dx * dy - g.area) > 1) notes.push("The ceiling is figured over the room's overall size (it isn't a plain rectangle).");
  }

  const lines: Line[] = [];
  const add = (key: ProductKey, group: Group, qty: number, how: string[], name = PRODUCTS[key].name) => {
    if (qty <= 0) return;
    const set = typeof prices[key] === 'number';
    const p = set ? prices[key]! : PRODUCTS[key].price;
    lines.push({ key, group, name, qty, unit: PRODUCTS[key].unit, price: p, sample: !set, samplePrice: PRODUCTS[key].price, scope: 'app', cost: Math.round(qty * p * 100) / 100, how });
  };
  const sheetLine = (key: ProductKey, list: Surface[]) => {
    const n = sheetCount(PRODUCTS[key].sheet!, list);
    add(key, 'Board', n.sheets, n.how);
  };
  const wetS = surfaces.filter((s) => s.kind === 'wet');
  if (!wetS.length) notes.push('No tub or shower in the floor plan, so no wet walls: every wall is drywall.');
  sheetLine(S.wetBoard, surfaces.filter((s) => s.kind === 'wet' || s.kind === 'tiled'));
  sheetLine(S.drywall, surfaces.filter((s) => s.kind === 'dry' || s.kind === 'ceiling'));

  // Kerdi pan and curb: one each per shower.
  for (const w of walls) {
    for (const it of wetItems(doc, w).filter((i) => i.type === 'shower')) {
      add('kerdiTray', 'Waterproofing', 1, [`Shower on wall ${w.number}: ${formatInches(it.width)} × ${formatInches(it.depth)}`], `${PRODUCTS.kerdiTray.name}, ${formatInches(it.width)} × ${formatInches(it.depth)}`);
      add('kerdiCurb', 'Waterproofing', 1, [`For a ${formatInches(it.width)} opening (wall ${w.number} shower)`], `${PRODUCTS.kerdiCurb.name}, ${formatInches(it.width)}`);
    }
  }
  if (bandIn > 0) {
    const ft = bandIn / 12;
    const rolls = Math.ceil(ft / S.bandRoll - 1e-9);
    add('kerdiBand', 'Waterproofing', rolls, [...bandHow, `Total ${ft.toFixed(1)} ft ÷ ${S.bandRoll} ft rolls = ${rolls}`]);
  }
  if (ardexSf > 0) {
    const kits = Math.ceil((ardexSf * S.ardexCoats) / S.ardexCoverage - 1e-9);
    add('ardex', 'Waterproofing', kits, [
      `From the ${spans.some((w) => w.wet.some((x) => x.base === 'tub')) ? 'tub rim or pan' : 'pan'} up to ${formatInches(S.ardexTo)} AFF, ${S.ardexCoats} coats`,
      ...ardexHow,
      `${ardexSf.toFixed(1)} sq ft × ${S.ardexCoats} coats ÷ ${S.ardexCoverage} sq ft a kit = ${kits}`,
    ]);
  }
  // Tile and setting materials (7b).
  const jobPrices = doc.takeoff?.prices ?? {};
  for (const l of tile.lines) {
    if (l.scope === 'job' && typeof jobPrices[l.key] === 'number') {
      l.price = jobPrices[l.key]!;
      l.sample = false;
    }
    if (l.scope === 'app' && typeof prices[l.key] === 'number') {
      l.price = prices[l.key]!;
      l.sample = false;
    }
    l.cost = Math.round(l.qty * l.price * 100) / 100;
    lines.push(l);
  }
  notes.push(...tile.notes);
  notes.push('A wall section no longer than a sheet gets one piece per course, corner to corner, and short pieces share sheets between walls.');
  notes.push('Longer sections: long edge across the studs, joints on studs at ' + S.spacing + '″ on center, staggered a bay (the old sheet goods calculator).');
  notes.push("Doors and windows aren't deducted: their offcuts go to headers and returns.");
  if (wetS.length && S.ardexTo < CODE_WET_HEIGHT)
    notes.unshift(`Ardex is set to ${formatInches(S.ardexTo)} AFF, under the ${CODE_WET_HEIGHT}″ the code asks for on shower walls (IRC R702.4, 72″ above the drain). Check with your building department.`);
  notes.push('Framing is left off for now (figured on site).');
  const total = Math.round(lines.reduce((t, l) => t + l.cost, 0) * 100) / 100;
  return { missing, notes, surfaces, lines, total };
}
