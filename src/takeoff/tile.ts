/**
 * Tile and setting materials for the takeoff (Milestone 7b), from each wall's
 * tile layout: tile counted piece by piece (src/tile/count.ts) and rounded up
 * to boxes, thinset by trowel size, grout by joint volume, niche parts.
 * Coverage numbers are starting points, shown in each line's math.
 */
import type { JobDoc } from '../data/model';
import { formatInches } from '../lib/inches';
import { roomWalls } from '../plan/room';
import { wallTitle } from '../plan/wallNames';
import { readTile } from '../tile/bind';
import { countTiles, tilesNeeded } from '../tile/count';
import { STEPS } from '../tile/fields';
import { lookName } from '../tile/looks';
import { layout } from '../tile/solve';
import { PRODUCTS, unitPlural, type Line, type TakeoffSettings } from './takeoff';

/** Square feet a box covers, until set for the tile on the Takeoff screen. Assumed. */
export const BOX_SF = 10;
/** Sample prices for this job's own materials, until set. */
export const SAMPLE = { tileBox: 50, sill: 40, shelf: 30, prefab: 120 };

/**
 * Thinset coverage, square feet per 50 lb bag, by the trowel the tile takes
 * (largest side): typical numbers printed on modified thinset bags.
 */
export function trowel(longSide: number): { name: string; sf: number } {
  if (longSide <= 8) return { name: '1/4″ × 1/4″ square notch', sf: 95 };
  if (longSide <= 16) return { name: '1/4″ × 3/8″ square notch', sf: 60 };
  return { name: '1/2″ × 1/2″ square notch', sf: 40 };
}

/** Grout powder, pounds per cubic inch of joint (cured sanded grout is about 0.065 lb/in³). */
export const GROUT_LB_IN3 = 0.065;
export const GROUT_BAG = 25;
/** Extra grout for mixing and cleanup. */
export const GROUT_EXTRA = 0.15;

/** Grout for a tiled area: joint length per tile module × joint width × tile thickness. */
export function groutLbs(areaIn2: number, tw: number, th: number, joint: number, thick: number): number {
  const perModule = (tw + th) * joint * thick;
  const module = (tw + joint) * (th + joint);
  return (areaIn2 / module) * perModule * GROUT_LB_IN3;
}

export const sizeKey = (a: number, b: number) => `${Math.min(a, b)}x${Math.max(a, b)}`;
const sizeName = (a: number, b: number) => `${formatInches(Math.min(a, b))} × ${formatInches(Math.max(a, b))}`;
const plural = (n: number, w: string) => `${n} ${n === 1 ? w : unitPlural(w)}`;

export interface TileTakeoff {
  /** Walls whose tile is counted (they get water-resistant board where tiled), with where the tile stops on an end wall (null: the whole wall). */
  walls: { id: string; span: [number, number] | null }[];
  lines: Line[];
  missing: string[];
  notes: string[];
}

export function tileTakeoff(doc: JobDoc, S: TakeoffSettings): TileTakeoff {
  const out: TileTakeoff = { walls: [], lines: [], missing: [], notes: [] };
  const room = doc.rooms[0];
  if (!room) return out;
  const boxes = doc.takeoff?.boxes ?? {};
  const bySize = new Map<string, { tw: number; th: number; tiles: number; how: string[] }>();
  const parts = new Map<string, { qty: number; how: string[]; sample: number }>();
  let thinsetBags = 0;
  const thinsetHow: string[] = [];
  let grout = 0;
  const groutHow: string[] = [];

  roomWalls(doc, room.id).forEach((w) => {
    if (!w.tileLayout) return;
    let read;
    try {
      read = readTile(doc, w.id);
    } catch {
      out.missing.push(`${wallTitle(doc, w)}: couldn't read its tile layout; open it to check.`);
      return;
    }
    const { S: T, ui, src } = read;
    if (ui.cur < STEPS.length - 1) {
      out.missing.push(`${wallTitle(doc, w)}: finish the tile setup to count its tile.`);
      return;
    }
    const L = layout(T, ui.optIdx, ui);
    if (!L) {
      out.missing.push(`${wallTitle(doc, w)}: no tile layout fits; open the Tile tab.`);
      return;
    }
    out.walls.push({ id: w.id, span: src.group?.stop ?? null });
    const c = countTiles(L.S, L.r);
    const need = tilesNeeded(c, L.S.tileW, L.S.tileH);
    const key = sizeKey(L.S.tileW, L.S.tileH);
    const sf = c.area / 144;
    const style = T.style ? ` (${lookName(T.style)})` : '';
    const e = bySize.get(key) ?? { tw: L.S.tileW, th: L.S.tileH, tiles: 0, how: [] };
    e.tiles += need.tiles;
    e.how.push(
      `${wallTitle(doc, w)}${style}: ${plural(c.full, 'full tile')}, ${plural(c.cuts.length, 'cut piece')} from ${need.fromCuts} tiles` +
        (c.strips.length ? `, ${plural(c.strips.length, 'strip')} (frame, edge, niche returns) from ${need.fromStrips}` : '') +
        ` = ${need.tiles} tiles, ${sf.toFixed(1)} sq ft`,
    );
    bySize.set(key, e);

    const tr = trowel(Math.max(L.S.tileW, L.S.tileH));
    thinsetBags += sf / tr.sf;
    thinsetHow.push(`${wallTitle(doc, w)}: ${sf.toFixed(1)} sq ft, ${tr.name} trowel, about ${tr.sf} sq ft a bag`);
    const lbs = groutLbs(c.area, L.S.tileW, L.S.tileH, L.S.grout, L.S.tileT);
    grout += lbs;
    groutHow.push(`${wallTitle(doc, w)}: ${formatInches(L.S.grout)} joints, ${formatInches(L.S.tileT)} tile, ${sf.toFixed(1)} sq ft = ${lbs.toFixed(1)} lb`);

    for (const p of c.parts) {
      const q = parts.get(p.name) ?? { qty: 0, how: [], sample: /Prefab|KERDI/i.test(p.name) ? SAMPLE.prefab : /shelf/i.test(p.name) ? SAMPLE.shelf : SAMPLE.sill };
      q.qty += p.qty;
      q.how.push(`${wallTitle(doc, w)} niche: ${p.qty}`);
      parts.set(p.name, q);
    }
  });

  for (const [key, e] of bySize) {
    const set = typeof boxes[key] === 'number' && boxes[key]! > 0;
    const sfBox = set ? boxes[key]! : BOX_SF;
    const withExtra = Math.ceil(e.tiles * (1 + S.tileExtra / 100) - 1e-9);
    const tileSf = (e.tw * e.th) / 144;
    const qty = Math.ceil((withExtra * tileSf) / sfBox - 1e-9);
    out.lines.push({
      key: 'tile:' + key,
      group: 'Tile',
      name: `Tile ${sizeName(e.tw, e.th)}`,
      qty,
      unit: 'box',
      price: SAMPLE.tileBox,
      sample: true,
      samplePrice: SAMPLE.tileBox,
      scope: 'job',
      cost: 0,
      box: { key, sf: sfBox, assumed: !set },
      how: [
        ...e.how,
        `${e.tiles} tiles + ${S.tileExtra}% for breakage = ${withExtra} tiles`,
        `${withExtra} × ${tileSf.toFixed(3)} sq ft = ${(withExtra * tileSf).toFixed(1)} sq ft ÷ ${sfBox} sq ft a box${set ? '' : ' (assumed: set it from the box)'} = ${plural(qty, 'box')}`,
      ],
    });
  }
  for (const [name, q] of parts) {
    out.lines.push({ key: 'part:' + name, group: 'Tile', name, qty: q.qty, unit: 'each', price: q.sample, sample: true, samplePrice: q.sample, scope: 'job', cost: 0, how: q.how });
  }
  if (thinsetBags > 0) {
    const bags = Math.ceil(thinsetBags - 1e-9);
    out.lines.push(appLine('thinset', bags, [...thinsetHow, `${thinsetBags.toFixed(2)} bags, rounded up = ${bags}`]));
  }
  if (grout > 0) {
    const lbs = grout * (1 + GROUT_EXTRA);
    const bags = Math.ceil(lbs / GROUT_BAG - 1e-9);
    out.lines.push(
      appLine('grout', bags, [...groutHow, `${grout.toFixed(1)} lb + ${GROUT_EXTRA * 100}% for mixing and cleanup = ${lbs.toFixed(1)} lb ÷ ${GROUT_BAG} lb bags = ${bags}`]),
    );
  }
  if (bySize.size) out.notes.push('Tile is counted from each wall\'s layout: full tiles, cut pieces (two to a tile where they fit), and strips, plus the breakage you set. Thinset and grout coverage are typical numbers: check your products.');
  return out;
}

function appLine(key: 'thinset' | 'grout', qty: number, how: string[]): Line {
  const p = PRODUCTS[key];
  return { key, group: 'Setting materials', name: p.name, qty, unit: p.unit, price: p.price, sample: true, samplePrice: p.price, scope: 'app', cost: 0, how };
}
