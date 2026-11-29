/**
 * Tile counted from a wall's layout, for the takeoff (Milestone 7b). Walks the
 * same pieces the tile drawing draws (drawTile in draw.ts): the field courses,
 * the bullnose edge, the niche's picture frame, its inside courses and its
 * returns. New code, not from the old tool (it didn't count tile).
 */
import { formatInches } from '../lib/inches';
import { PREFABS, isPrefab, type TileS } from './settings';
import {
  EPS,
  ceilAt,
  edgeParts,
  ext,
  marble,
  rowPieces,
  rowShift,
  shiftIn,
  sillGap,
  splitLen,
  tubX,
  type Opt,
} from './solve';

export interface Cut {
  w: number;
  h: number;
}
/** A strip `d` wide and `len` long (niche frame, bullnose edge, niche returns), cut from tile. */
export interface Strip {
  d: number;
  len: number;
  what: string;
}

export interface TileCount {
  /** Whole tiles on the face of the wall and inside the niche. */
  full: number;
  /** Pieces cut from a tile (field ends, ceiling course, around the tub, inside the niche). */
  cuts: Cut[];
  strips: Strip[];
  /** Tiled area, square inches. */
  area: number;
  /** Field pieces drawn, before taking out the ones behind the niche (to check against the drawing). */
  drawn: number;
  /** Things that aren't tile: marble sill, shelves, a prefab niche. */
  parts: { name: string; qty: number }[];
}

/** Count the tile for a wall laid out with option r (the layout the tile tab shows). */
export function countTiles(S: TileS, r: Opt): TileCount {
  const out: TileCount = { full: 0, cuts: [], strips: [], area: 0, drawn: 0, parts: [] };
  const t = S.tileH;
  const tw = S.tileW;
  const G = r.G;
  const h = r.h;
  const H = Math.max(S.ceilL, ceilAt(S, S.wallW));
  const tb = tubX(S);
  const add = (w: number, hh: number) => {
    if (w <= 0.05 || hh <= 0.05) return;
    out.area += w * hh;
    if (w >= tw - EPS && hh >= t - EPS) out.full++;
    else out.cuts.push({ w: Math.min(w, tw), h: Math.min(hh, t) });
  };
  // The niche opening, with its frame: field tile there is cut away.
  const hole =
    r.plain || !h
      ? null
      : { x1: h.L - ext(S), x2: h.L + h.w + ext(S), y1: r.sF - sillGap(S), y2: r.sF + r.hF + ext(S) };

  const iLo = Math.floor((S.gap - G.T0) / G.m) + 1;
  const iHi = Math.ceil((H + t - G.T0) / G.m);
  for (let i = iLo; i <= iHi; i++) {
    const Ti = G.T0 + i * G.m;
    for (const pc of rowPieces(S, h.x0, rowShift(S, i))) {
      const ov = !!tb && pc.x < tb.b - 0.05 && pc.x + pc.w > tb.a + 0.05;
      const inside = ov && pc.x >= tb!.a - 0.01 && pc.x + pc.w <= tb!.b + 0.01;
      if (inside && Ti <= G.b + 0.05) continue;
      const cMax = Math.max(ceilAt(S, pc.x), ceilAt(S, pc.x + pc.w));
      if (Ti - t >= cMax - S.gap) continue;
      out.drawn++;
      const vb = Math.max(Ti - t, ov && Ti > G.b + 0.05 ? G.b : S.gap);
      const top = Math.min(Ti, cMax - S.gap);
      // Behind the niche: gone. Pieces that only overlap it are cut, counted whole.
      if (hole && pc.x >= hole.x1 - 0.01 && pc.x + pc.w <= hole.x2 + 0.01 && vb >= hole.y1 - 0.01 && top <= hole.y2 + 0.01) continue;
      // A piece running past the tub's end, below the rim, is notched: count the tile it comes from.
      add(pc.w, top - vb);
    }
  }

  const ep = edgeParts(S);
  if (ep) for (const q of ep.ps) out.strips.push({ d: ep.bw, len: q.h, what: 'edge border' }), (out.area += ep.bw * q.h);

  if (!r.plain && h) {
    const x1 = h.L;
    const x2 = h.L + h.w;
    const y1 = r.sF;
    const y2 = r.sF + r.hF;
    const e = ext(S);
    if (e) {
      const fw = S.frameW;
      for (const s of splitLen(x1 - fw, x2 + fw, tw, S.grout)) {
        if (!marble(S)) out.strips.push({ d: fw, len: s.l, what: 'niche frame' });
        out.strips.push({ d: fw, len: s.l, what: 'niche frame' });
      }
      if (r.hF > 2 * S.grout + 0.1)
        for (const s of splitLen(y1 + S.grout, y2 - S.grout, tw, S.grout)) {
          out.strips.push({ d: fw, len: s.l, what: 'niche frame' }, { d: fw, len: s.l, what: 'niche frame' });
        }
      for (const s of out.strips.filter((x) => x.what === 'niche frame')) out.area += s.d * s.len;
    }
    if (isPrefab(S)) {
      out.parts.push({ name: PREFABS.find((p) => p.key === S.pfModel)?.name ?? `Prefab niche ${fmtIn(S.pfW)} × ${fmtIn(S.pfH)}`, qty: 1 });
    } else {
      // Inside the niche: its courses on the back, and returns on the sides and head.
      for (const b of r.int.bays) {
        b.rows.forEach((rh, k) => {
          for (const pc of rowPieces(S, h.ix, shiftIn(S, k), x1, x2)) add(pc.w, rh);
        });
      }
      const d = S.studD;
      const ret = (len: number) => {
        for (const s of splitLen(0, len, tw, S.grout)) out.strips.push({ d, len: s.l, what: 'niche returns' }), (out.area += d * s.l);
      };
      ret(r.hF);
      ret(r.hF);
      ret(h.w);
      if (marble(S)) out.parts.push({ name: `Niche sill, ${fmtIn(h.w)} × ${fmtIn(d)}`, qty: 1 });
      else ret(h.w);
      if (r.int.shelves.length) out.parts.push({ name: `Niche shelf, ${fmtIn(h.w)} × ${fmtIn(d)}`, qty: r.int.shelves.length });
    }
  }
  return out;
}
const fmtIn = (v: number) => formatInches(v);

/** Kerf and a little slop between two pieces cut from one tile. */
export const KERF = 1 / 8;

/**
 * Tiles to buy for a count, before breakage: whole tiles, then cut pieces two
 * to a tile where they fit (the left and right ends of a course usually do),
 * then strips cut lengthwise from tile.
 */
export function tilesNeeded(c: TileCount, tw: number, t: number): { tiles: number; fromCuts: number; fromStrips: number } {
  // Cut pieces: pack along the tile's length when the piece is full height,
  // along its height when it's full length; pieces cut both ways pack by length.
  const byW: number[] = [];
  const byH: number[] = [];
  for (const p of c.cuts) {
    if (p.h >= t - EPS) byW.push(p.w);
    else if (p.w >= tw - EPS) byH.push(p.h);
    else byW.push(p.w);
  }
  const pack = (xs: number[], cap: number) => {
    const left: number[] = [];
    for (const x of xs.sort((a, b) => b - a)) {
      const i = left.findIndex((r) => r >= x + KERF - 1e-6);
      if (i >= 0) left[i]! -= x + KERF;
      else left.push(cap - x);
    }
    return left.length;
  };
  const fromCuts = pack(byW, tw) + pack(byH, t);
  // Strips: as many as fit across the tile's height, each the tile's length.
  let fromStrips = 0;
  const groups = new Map<number, number[]>();
  for (const s of c.strips) groups.set(s.d, [...(groups.get(s.d) ?? []), s.len]);
  for (const [d, lens] of groups) {
    if (d <= t + 1e-6) {
      // Lengthwise: as many strips as fit across the tile's height, each up to the tile's length.
      const across = Math.max(1, Math.floor((t + KERF) / (d + KERF)));
      const lengths = lens.flatMap((l) => {
        const n = Math.ceil(l / tw - 1e-9);
        return Array.from({ length: n }, (_, i) => (i < n - 1 ? tw : l - (n - 1) * tw));
      });
      fromStrips += Math.ceil(pack(lengths, tw) / across);
    } else {
      // Wider than the tile is tall: cut across the tile, pieces d wide and the tile's height long.
      const perTile = Math.max(1, Math.floor((tw + KERF) / (d + KERF)));
      const pieces = lens.reduce((n, l) => n + Math.ceil(l / t - 1e-9), 0);
      fromStrips += Math.ceil(pieces / perTile);
    }
  }
  return { tiles: c.full + fromCuts + fromStrips, fromCuts, fromStrips };
}
