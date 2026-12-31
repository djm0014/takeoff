/**
 * The existing elevation of a wall (existing → demo → design, step 4): the wall
 * as found, facing it from inside the room. Fixtures, mirror or medicine
 * cabinet, door and window on the wall, and every plumbing and electrical point
 * at its height, with the centerlines that decide what moves: sink drain,
 * mirror, light box. Items coming out are dashed.
 */
import type { Item, JobDoc, Wall } from '../data/model';
import { formatInches } from '../lib/inches';
import { defaultBadge, devicePlate, drawWallItems, extent, isAccessory, isDevice } from '../vanity/wallItems';
import { casingShown, doorSize, roughIn, toiletCenter } from './items';
import { POINTS, defaultPoints, endWall, isPoint, kindOf, pointInfo, pointsOf, mepHas, mepTrades, type MepOn } from './points';
import { mepDims, type MepDims as MepDimsT } from './mepDims';
import { WET_TILE_GRID, tileJoints, tileLook, wetTileOn } from './wetTile';
import { bulkheadsOn, drawBulkheads } from './bulkheads';
import { floatBottom, libraryOf, restyle, trimItem } from './library';
import { syncVanityLooks, vanityExtras } from '../vanity/extras';
import { readVanity, vanityItemOf, vanityOutletPoints } from '../vanity/bind';

/** Default heights for things measured only along the wall so far. */
export { EXISTING } from './standards';
import { EXISTING } from './standards';
import { ponyOf, ponyTipEnds } from './room';
import { PONY_GLASS, ponyTopOf, type PonyTop } from './ponyCap';

const r2 = (v: number) => Math.round(v * 100) / 100;
const ACCESSORY_LABEL = (it: Item): string => {
  const k = typeof it.props.kind === 'string' ? it.props.kind : '';
  return ({ towelBar: 'Towel bar', towelRing: 'Towel ring', tpHolder: 'TP holder', robeHook: 'Robe hook', grabBar: 'Grab bar' } as Record<string, string>)[k] ?? 'Accessory';
};
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

/** A door's head height AFF (Dec 5: set on the elevation; 80″ until it is). */
export const doorHead = (it: Item): number => it.height ?? EXISTING.doorHead;
/** A window's sill and head AFF. */
export const windowSill = (it: Item): number => it.elevation ?? EXISTING.windowSill;
export const windowHead = (it: Item): number => (it.height ? windowSill(it) + it.height : EXISTING.windowHead);

/**
 * The one frame every on-screen wall view uses (design rule 1, Dec 5): the wall lands in the same spot at the same
 * size in Existing, Demo, Framing and Design. The scale comes from the wall alone, and the room for the heights
 * column (left), centerline labels (top) and the floor dimension strings (bottom) is always set aside, Dims on or off.
 */
export function elevFrame(W: number, H: number): { fs: number; vb: string } {
  const fs = Math.max(W, H) / 26;
  // Tight to what's drawn (owner, Dec 23, from the vanity zone: "proceed with 1 and 2. it works so far"): two rows of
  // centerline labels above, the heights column at the left, the two strings right under the floor. The same for
  // every view of a wall, so the wall doesn't move between them (design rule 1).
  const left = fs * 3.6;
  const right = fs * 1.2;
  const top = fs * 2.4;
  const bottom = fs * 3.3;
  return { fs, vb: `${r2(-left)} ${r2(-top)} ${r2(W + left + right)} ${r2(H + top + bottom)}` };
}

/** The wall face and the side walls' ends, drawn the same in every on-screen view (design rule 5, as Design). */
export function wallFace(W: number, H: number, fs: number): string {
  // The wall's ends as single lines, like the floor and ceiling (owner, Dec 11: "only show a single line as the end
  // of the wall"). `fs` stays in the call for the views that pass it.
  void fs;
  return `<rect class="face" x="0" y="0" width="${r2(W)}" height="${r2(H)}"/><path class="edge" d="M0 0V${r2(H)}H${r2(W)}V0Z"/>`;
}

export interface Elevation {
  vb: string;
  svg: string;
}

/** Items on the wall as found: everything but what's new in the design. */
export function existingOn(doc: JobDoc, wall: Wall): Item[] {
  return doc.items.filter((i) => i.wallId === wall.id && i.status !== 'new');
}

/** Where an item sits on the elevation, for a tap: [left, right, bottom, top] in inches. */
export function existingBox(it: Item, fs = 3): [number, number, number, number] {
  const x0 = it.position;
  const w = it.width;
  if (isPoint(it)) {
    const y = pointInfo(it).place === 'floor' ? 0 : (it.elevation ?? 0);
    const half = kindOf(it) === 'light' ? Math.max(fs, 12) : fs; // the light fixture is drawn 24″ wide
    return [x0 - half, x0 + half, y - fs, y + fs];
  }
  if (isAccessory(it)) {
    const [a, b, lo, hi] = extent(it);
    return [a - 1, b + 1, lo - 1, hi + 1];
  }
  switch (it.type as string) {
    case 'vanity':
      return [x0, x0 + w, 0, (it.height ?? EXISTING.vanityTop) + 6];
    case 'toilet': {
      const c = toiletCenter(it);
      return [c - 10, c + 10, 0, EXISTING.toiletTank];
    }
    case 'tub':
      return [x0, x0 + w, 0, it.height ?? EXISTING.tubRim];
    case 'shower':
      return [x0, x0 + w, 0, 8];
    case 'door':
      return [x0, x0 + w, 0, doorHead(it)];
    case 'window':
      return [x0, x0 + w, windowSill(it), windowHead(it)];
    case 'vanity-light':
    case 'sconce':
    case 'storage-cabinet': {
      const b = it.elevation ?? 0;
      return [x0, x0 + w, b, b + (it.height ?? 6)];
    }
    case 'mirror':
    case 'medicine-cabinet': {
      const b = it.elevation ?? 40;
      return [x0, x0 + w, b, b + (it.height ?? 30)];
    }
    default:
      return [x0, x0 + w, 0, 6];
  }
}

export interface ExistingOpts {
  /** The wall screen's Demo view (Dec 5): what comes out is hatched, and a gutted or removed wall is hatched over its face. */
  demo?: boolean;
  /** Each thing a tap target (`data-id`): Demo, and the Existing view (Dec 5, built like Design). */
  tap?: boolean;
  /** The one picked: outlined. */
  /** What's picked: outlined. Several ids for a thing drawn in parts (the sconce pair). */
  active?: string | string[] | null;
  /** Points shown: all (sheets, Demo), none (MEP off), or the trades switched on (the MEP button). */
  mep?: MepOn;
  /** Heights up the left and the string along the floor (Dims, off to start). */
  dims?: boolean;
  /** Outlets, switches and light boxes drawn as the devices (MEP off does this too; Demo always). */
  plates?: boolean;
  /** An open orange ✓ on things with numbers still at their defaults (owner, Dec 5; screen only). */
  defaults?: boolean;
  /** Design on a plain wall (owner, Dec 7): what stays from Existing and what's new; what comes out is gone. */
  design?: boolean;
  /** Design: the tile run on a wall tiled part way, [from, to] along it (a tap target, `data-tile`). */
  tile?: [number, number] | null;
  /** The label size, for a drawing zoomed to part of the wall (the vanity zone detail, Dec 22). */
  fs?: number;
  /** Dims: the dashed line from each height over to its thing (on to start; owner, Dec 22: "project the dashed line
   * to the level"). */
  lines?: boolean;
  /** With Dims: dashed lines up the wall from the floor string's marks (owner, Dec 24: "vertical lines for the
   * dimension string so one can pinpoint where something is"). */
  plumbLines?: boolean;
  /** Dims over part of the wall (the vanity zone, Dec 22): the heights up its left, the string along its floor, its
   * own heights and stops added, the second string through `cls` (the sinks' centerlines). */
  /** A pony wall's back wall: draw the pony and the rest of the wall beside it (on to start; sections draw their own). */
  ponyBeside?: boolean;
  /** Only what's on the wall, no wall face (the rest of a pony wall's back wall, drawn beside this one). */
  noFace?: boolean;
  /** MEP dimensions with a trade on (Dec 24); a detail's sheet keeps its own full set. Default on. */
  mepDims?: boolean;
  /** MEP on with Dims: each thing's name beside it (the MEP button's Tags, owner Dec 30). */
  mepTags?: boolean;
  zone?: { from: number; to: number; heights?: { at: number; x: number; label: string }[]; stops?: number[]; cls?: number[] };
}

/** On the wall in the design: what stays, and what's new. */
export function designOn(doc: JobDoc, wall: Wall): Item[] {
  return doc.items.filter((i) => i.wallId === wall.id && i.status !== 'remove');
}

export function drawExisting(doc: JobDoc, wall: Wall, ceiling: number, opts: ExistingOpts = {}): Elevation {
  const W = Math.max(wall.length, 12);
  const H = Math.max(ceiling, 60);
  // On screen (tap): the shared frame's scale and look (design rules 1 and 5); the sheets keep the old drawing.
  const screen = !!opts.tap || !!opts.demo;
  // A pony wall (owner, Dec 24: "a partition should show its width and height in the elevation of a full wall"): a
  // back wall shows the whole wall corner to corner, the rest of it beside this one; the pony's sides only as tall.
  const pony = opts.zone || opts.noFace ? null : ponyOf(doc, wall, H);
  const offL = pony && !pony.side ? pony.offL : 0;
  const extR = pony && !pony.side ? pony.extR : 0;
  const frame0 = screen && !opts.zone ? elevFrame(W + offL + extR, H) : null;
  const frame = frame0 && offL ? { fs: frame0.fs, vb: frame0.vb.replace(/^(-?[\d.]+)/, (m) => String(r2(Number(m) - offL))) } : frame0;
  const fs = opts.fs ?? (frame ? frame.fs : Math.max(W, H) * 0.03);
  const Y = (y: number) => H - y;
  // One drawing for every wall (owner, Dec 22, docs/details-plan.md step 1): in the design a vanity wall draws here
  // too, with the vanity builder's mirror or cabinet, light, sconces and built-in cabinet from the object library.
  if (opts.design) syncVanityLooks(doc);
  // The vanity's outlets (vanity, bidet, wall) drawn on the wall too, now the old vanity builder is gone (Dec 22).
  const items = opts.design ? [...designOn(doc, wall), ...vanityExtras(doc, wall), ...vanityOutletsOn(doc, wall)] : existingOn(doc, wall);
  let s = frame || (screen && opts.zone) ? wallFace(W, H, fs) : `<rect class="ex-wall" x="0" y="0" width="${r2(W)}" height="${r2(H)}"/>`;
  const R = (x: number, y: number, w: number, h: number, cls: string) =>
    `<rect class="${cls}" x="${r2(x)}" y="${r2(Y(y + h))}" width="${r2(Math.max(0, w))}" height="${r2(Math.max(0, h))}"/>`;
  const T = (x: number, y: number, t: string, cls = 'ex-lbl', anchor = 'middle', size = fs * 0.75) =>
    `<text class="${cls}" x="${r2(x)}" y="${r2(Y(y))}" font-size="${r2(size)}" text-anchor="${anchor}">${esc(t)}</text>`;
  // A path in wall coordinates (y up from the floor), flipped onto the drawing.
  const P = (d: string, cls: string) => `<path class="${cls}" transform="matrix(1 0 0 -1 0 ${r2(H)})" d="${d}"/>`;
  // Red dashed for what comes out only in Demo (owner, Dec 12): Existing shows the room as it is, like the floor plan.
  const out = (it: Item) => (opts.demo && it.status === 'remove' ? ' ex-out' : '');
  const cls: { x: number; label: string }[] = [];
  // A thing's front from the object library (owner, Dec 18), set on this wall's floor.
  const front = (it: Item, o: string, main = 'ex-fx') => {
    const e = libraryOf(it.type);
    return e ? `<g transform="translate(0 ${r2(H)})">${restyle(e.front(it, wall.length), { lb: main + o, lb2: 'ex-ln' + o })}</g>` : '';
  };

  const demo = !!opts.demo;
  const tap = demo || !!opts.tap;
  const mep = opts.mep ?? 'all';
  const dims = !!opts.dims;
  // A trade switched on with Dims (owner, Dec 24, docs/mep-dimensions.md): only that trade's dimensions, from the
  // tape points a person would use. The sheets ('all') and MEP off keep the wall's own dimensions.
  const mepMode = dims && mep !== 'all' && mep !== 'none' && opts.mepDims !== false;
  /** What Dims writes up the left: a height and what it's the height of. */
  const heights: { at: number; x: number; label: string }[] = [];
  if (opts.noFace) s = '';
  if (pony) {
    const h = pony.h;
    const face = frame || (screen && opts.zone) ? 'face' : 'ex-wall';
    if (pony.side) {
      // The pony's side or end: the wall only as tall as it is, the ceiling a light line above.
      s = `<rect class="${face}" x="0" y="${r2(Y(h))}" width="${r2(W)}" height="${r2(h)}"/><path class="edge" d="M0 ${r2(Y(0))}V${r2(Y(h))}H${r2(W)}V${r2(Y(0))}"/><path class="ex-lead ex-ceil" d="M0 0H${r2(W)}"/>`;
      heights.push({ at: h, x: 0, label: 'Pony wall' });
      const pt = ponyTopOf(doc, pony.p);
      if (pt?.glassTop) heights.push({ at: pt.glassTop, x: 0, label: 'Glass' });
    } else {
      // The whole back wall, corner to corner.
      const x0 = -offL;
      const x1 = W + extR;
      s = `<rect class="${face}" x="${r2(x0)}" y="0" width="${r2(x1 - x0)}" height="${r2(H)}"/><path class="edge" d="M${r2(x0)} 0V${r2(H)}H${r2(x1)}V0Z"/>`;
      heights.push({ at: h, x: wall.id === pony.p.leftBack.id ? W : 0, label: 'Pony wall' });
      const pt = ponyTopOf(doc, pony.p);
      if (pt?.glassTop) heights.push({ at: pt.glassTop, x: wall.id === pony.p.leftBack.id ? W : 0, label: 'Glass' });
    }
  }
  /** Wrap what was just drawn for one item in its tap target (hatched in Demo if it comes out, outlined if picked). */
  const wrap = (it: Item, at: number) => {
    const [a, b, lo, hi] = existingBox(it, fs * 0.9);
    // A thing the zone's break line cuts through goes without its name (owner, Dec 22: "the objects that the cutoff
    // line goes through still show"): only the part inside the zone shows, unlabeled.
    const zc = opts.zone;
    if (zc && (a < zc.from - 0.5 || b > zc.to + 0.5)) s = s.slice(0, at) + s.slice(at).replace(/<text\b[^>]*>[\s\S]*?<\/text>/g, '');
    const on = (Array.isArray(opts.active) ? opts.active.includes(it.id) : opts.active === it.id) ? R(a, lo, b - a, hi - lo, 'ex-sel') : '';
    if (!tap) {
      s += on;
      return;
    }
    const body = s.slice(at);
    const gone = demo && it.status === 'remove';
    s =
      s.slice(0, at) +
      `<g class="ex-item${gone ? ' gone' : ''}" data-id="${it.id}">${gone ? R(a, lo, b - a, hi - lo, 'ex-hatch') : ''}${body}${on}${opts.defaults && it.defaults?.length ? defaultBadge(b, Y(hi), fs * 0.42) : ''}${R(a, lo, b - a, hi - lo, 'ex-hit')}</g>`;
  };
  if (demo) s += `<defs><pattern id="exHatch" width="${r2(fs * 0.7)}" height="${r2(fs * 0.7)}" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path class="ex-hatchln" d="M0 0V${r2(fs * 0.7)}"/></pattern></defs>`;
  if (demo && wall.demo) {
    s += R(0, 0, W, H, 'ex-hatch ex-gut');
    s += T(W / 2, H - fs * 2.2, wall.demo === 'gut' ? 'Gut to the studs' : 'Wall comes out', 'ex-gutl', 'middle', fs * 0.9);
  }

  // Bulkheads where they meet this wall (owner, Dec 17): the ceiling steps down over each.
  const bks = bulkheadsOn(doc, wall, !!opts.design);
  for (const bk of bks) heights.push({ at: bk.bottom, x: bk.a, label: 'Bulkhead' });

  // The tile run's tint, unless the design's tile is drawn there itself (Dec 18).
  if (opts.tile && !(opts.design && wetTileOn(doc, wall, H, true).length)) {
    const [t0, t1] = opts.tile;
    s += `<g class="ex-tilezone" data-tile="1">${R(t0, 0, t1 - t0, H, 'ex-tilez')}${T((t0 + t1) / 2, H - fs * 1.6, 'Tile', 'ex-tilel', 'middle', fs * 0.85)}${T((t0 + t1) / 2, H - fs * 2.6, 'tap for the layout', 'ex-tilel', 'middle', fs * 0.55)}</g>`;
  }

  // Tile around a tub or shower as found (owner, Dec 11): a 4″ grid, under the fixtures and points. Tap it in Demo
  // (Build) to mark it coming out; in Existing it opens the fixture. In the design, the new tile (Dec 18).
  {
    const wt = wetTileSvg(doc, wall, H, fs, !!opts.design, demo);
    if (pony?.side) {
      // On a pony wall's side the tile stops at its top (Dec 25).
      const id = `pony${wall.id.replace(/\W/g, '')}`;
      s += `<clipPath id="${id}"><rect x="-1" y="${r2(Y(pony.h))}" width="${r2(W + 2)}" height="${r2(pony.h)}"/></clipPath><g clip-path="url(#${id})">${wt.svg}</g>`;
      heights.push(...wt.heights.filter((x) => x.at <= pony.h + 0.05));
    } else {
      s += wt.svg;
      heights.push(...wt.heights);
    }
  }

  for (const it of items) {
    const x0 = it.position;
    const w = it.width;
    const at = s.length;
    switch (it.type as string) {
      case 'vanity': {
        // Cabinet in elevation (owner's reference, no bowl), from the object library (Dec 18).
        const top = it.height ?? EXISTING.vanityTop;
        const o = out(it);
        // A floating vanity off the floor (owner, Dec 30): its bottom dimensioned too.
        const fb = floatBottom(it);
        const leg = fb ?? 4;
        const c = x0 + w / 2;
        s += front(it, o);
        s += T(c, leg + (top - leg) * 0.42, it.props.mount === 'wall' ? 'Sink' : 'Vanity');
        heights.push({ at: top, x: x0, label: it.props.mount === 'wall' || it.props.sink === 'ped' ? 'Sink rim' : 'Vanity top' });
        if (fb !== null && fb > 0) heights.push({ at: fb, x: x0, label: 'Vanity bottom' });
        break;
      }
      case 'toilet': {
        // From the front (owner's reference): tank with its handle, seat, bowl, base.
        const c = toiletCenter(it);
        const o = out(it);
        s += front(it, o);
        s += T(c, EXISTING.toiletTank + fs * 0.5, `Toilet ${formatInches(roughIn(it))}`);
        cls.push({ x: c, label: '℄ toilet' });
        break;
      }
      case 'tub': {
        const rim = it.height ?? EXISTING.tubRim;
        s += front(it, out(it)) + T(x0 + w / 2, rim / 2, 'Tub');
        heights.push({ at: rim, x: x0, label: 'Tub rim' });
        break;
      }
      case 'shower':
        s += front(it, out(it)) + T(x0 + w / 2, 5, 'Shower');
        break;
      case 'door': {
        const head = doorHead(it);
        // Casing (owner, Dec 15): legs each side and the head across, outside the opening.
        const c = casingShown(it);
        if (c > 0) s += P(`M${r2(x0 - c)} 0V${r2(head + c)}H${r2(x0 + w + c)}V0`, 'ex-casing' + out(it));
        s += R(x0, 0, w, head, 'ex-open' + out(it)) + T(x0 + w / 2, head / 2, `Door ${formatInches(doorSize(it))}`);
        heights.push({ at: head, x: x0, label: 'Door head' });
        break;
      }
      case 'window': {
        const sill = windowSill(it);
        const head = windowHead(it);
        s += R(x0, sill, w, head - sill, 'ex-open' + out(it)) + T(x0 + w / 2, (sill + head) / 2, 'Window');
        heights.push({ at: head, x: x0, label: 'Window head' }, { at: sill, x: x0, label: 'Sill' });
        break;
      }
      case 'vanity-light':
      case 'sconce':
      case 'storage-cabinet': {
        // The vanity builder's own things (Dec 22), from the object library.
        const t = it.type as string;
        s += front(it, out(it), t === 'storage-cabinet' ? 'ex-fx' : 'ex-dev');
        if (t !== 'storage-cabinet') heights.push({ at: it.elevation ?? 0, x: x0, label: t === 'sconce' ? 'Sconce' : 'Light' });
        break;
      }
      case 'accessory':
        s += drawWallItems([it], H, fs, null, 'all').replace(/wi-ex/g, '');
        heights.push({ at: it.elevation ?? 0, x: it.position, label: ACCESSORY_LABEL(it) });
        break;
      case 'mirror':
      case 'medicine-cabinet': {
        const b = it.elevation ?? 40;
        const h = it.height ?? 30;
        // A frame, then the glass (owner's reference), from the object library.
        s += front(it, out(it), 'ex-mir');
        s += T(x0 + w / 2, b + h / 2, it.type === 'mirror' ? 'Mirror' : 'Med. cab.');
        heights.push({ at: b + h, x: x0, label: it.type === 'mirror' ? 'Mirror top' : 'Cabinet top' }, { at: b, x: x0, label: it.type === 'mirror' ? 'Mirror' : 'Cabinet' });
        cls.push({ x: x0 + w / 2, label: it.type === 'mirror' ? '℄ mirror' : '℄ cabinet' });
        break;
      }
    }
    if (!isPoint(it)) wrap(it, at);
  }

  // Points: wall points at their height, floor points (flange, drains) on the floor line.
  for (const p of items.filter(isPoint)) {
    const info = pointInfo(p);
    // A ceiling point (exhaust fan) isn't on the wall's face. MEP (Dec 5, as Design): off shows none, a trade shows its own.
    if (info.place === 'ceiling') continue;
    const k = kindOf(p);
    const at = s.length;
    // Shower and tub trim (owner, Dec 21: "they should be visible in both plumbing MEP and with MEP off"): the valve's
    // trim, the head, the handheld and the spout drawn as the things themselves with MEP off, under their points with
    // Plumbing (or All) on.
    const trim = trimItem(p);
    const trimShown = mep === 'none' || mepHas(mep, 'plumbing');
    if (trim && trimShown) {
      if (mep === 'none') {
        s += front(trim, out(p), 'ex-dev');
        heights.push({ at: p.elevation ?? 0, x: p.position, label: info.name });
        wrap(p, at);
        continue;
      }
      s += front(trim, out(p), 'ex-fx');
    }
    // Owner, Dec 5: "by default the elevation ... should show outlets and switches in their rendered form ... it is
    // important to see at a glance where existing outlets and switches are." MEP on electrical shows them as points.
    if ((mep === 'none' || opts.plates) && !(mep !== 'all' && mepHas(mep, 'electrical')) && isDevice(p)) {
      if (k === 'light' && !demo) {
        // Existing draws the light fixture itself, as Design does; Demo and Framing just the box (owner, Dec 5).
        const y0 = p.elevation ?? 0;
        s += `<rect class="ex-dev${out(p)}" x="${r2(p.position - 12)}" y="${r2(Y(y0 + 2.5))}" width="24" height="5" rx="1"/>`;
        for (const dx of [-8, 0, 8]) s += `<circle class="ex-ln${out(p)}" cx="${r2(p.position + dx)}" cy="${r2(Y(y0))}" r="1.6"/>`;
      } else s += devicePlate(p, H, `ex-dev${out(p)}`);
      heights.push({ at: p.elevation ?? 0, x: p.position, label: info.name });
      wrap(p, at);
      continue;
    }
    if (!mepHas(mep, info.trade)) continue;
    const y = info.place === 'floor' ? 0 : (p.elevation ?? 0);
    const r = fs * 0.5;
    const color = info.trade === 'electrical' ? 'ex-pe' : info.trade === 'mechanical' ? 'ex-pm' : 'ex-pp';
    s += `<circle class="ex-pt ${color}${out(p)}" cx="${r2(p.position)}" cy="${r2(Y(y))}" r="${r2(r)}"/>`;
    s += T(p.position, y - r * 0.35, info.tag, 'ex-tag', 'middle', fs * 0.55);
    if (info.place === 'wall' && (dims || !tap) && !mepMode) s += T(p.position + r * 1.4, y + r * 0.1, formatInches(y), 'ex-h', 'start', fs * 0.55);
    // The drain's centerline stops at the drain: the mirror and lights work off the sink centerline, not the drain
    // (owner, Nov 29). Its distance is written under the floor line.
    if (k === 'sinkDrain') {
      s += `<line class="ex-cl" x1="${r2(p.position)}" y1="${r2(Y(0))}" x2="${r2(p.position)}" y2="${r2(Y(y))}"/>`;
      if (!mepMode) s += T(p.position, -fs * 0.95, `℄ drain ${formatInches(p.position)}`, 'ex-cll', 'middle', fs * 0.55);
    }
    wrap(p, at);
    if (k === 'light') cls.push({ x: p.position, label: '℄ light' });
    if (k === 'valve') cls.push({ x: p.position, label: '℄ valve' });
  }

  // A tub or shower whose points aren't placed yet, and one on a side wall running into this one (Dec 21).
  s += wetFixturesSvg(doc, wall, H, !!opts.design, { mep, demo });

  // Bulkheads in front of everything on the wall (owner, Dec 18: "you shouldn't be able to see through the bulkhead"):
  // the tile stops at their bottom.
  s += bulkheadLayer(doc, wall, H, fs, !!opts.design, demo);

  // Centerlines, labeled above the wall, with their distance from the left corner.
  const zone = opts.zone;
  const R0 = zone ? zone.from : 0;
  const R1 = zone ? zone.to : W;
  const md = mepMode ? mepDims(doc, wall, items, mepTrades(mep) ?? [], R0, R1) : null;
  // MEP on: only the master centerlines, each saying where it's measured from when that's off the drawing.
  if (md) cls.splice(0, cls.length, ...md.cls);
  const seen: number[] = [];
  let rows = 0;
  for (const c of cls.sort((a, b) => a.x - b.x)) {
    s += `<line class="ex-cl" x1="${r2(c.x)}" y1="${r2(Y(0))}" x2="${r2(c.x)}" y2="${r2(Y(H))}"/>`;
    // A zone labels only the centerlines inside it (a thing cut off at its edge goes without).
    if (zone && (c.x < R0 + 0.5 || c.x > R1 - 0.5)) continue;
    if (opts.noFace) continue;
    // Two rows at most on screen, alternating, inside the frame's room above the wall.
    const near = seen.filter((x) => Math.abs(x - c.x) < fs * 4).length;
    const row = frame ? near % 2 : near;
    seen.push(c.x);
    rows = Math.max(rows, row + 1);
    s += T(c.x, H + fs * (0.6 + row * (frame || zone ? 0.9 : 1.6)), md ? c.label : `${c.label} ${formatInches(c.x)}`, 'ex-cll', 'middle', fs * 0.6);
  }
  // A zone's frame fits what's drawn (owner, Dec 22: "the default size isn't maxed out"): no room kept for labels
  // that aren't there.
  let left = zone ? fs * 0.6 : fs * 1.2;
  let below = zone ? fs * 0.8 : fs * 2.4;
  if (md) {
    // MEP on (owner, Dec 30: "make their locations the focus"): each point dimensioned where it is, its spot off its
    // centerline at its own height and its height up from the floor beside it; nothing up the left or under the floor.
    s += mepAtThing(md, R0, R1, W, H, fs, Y, T, !!opts.mepTags);
    left = fs * 0.8;
    below = fs * 0.9;
  } else if (dims) {
    // Heights up the left (Dec 5, as Design's Dims): a tick, the number, a dashed line over to the thing.
    const col = R0 - offL - fs * 1.2;
    // In a zone the heights column stands outside the zone's stretch of wall: kept in its own group, so the zone can
    // clip the wall to its stretch and still show the column (`drawVanityZone`).
    if (zone) s += '<g class="dz-col">';
    s += `<line class="ex-dim" x1="${r2(col)}" y1="${r2(Y(0))}" x2="${r2(col)}" y2="${r2(Y(H))}"/>`;
    let last = -Infinity;
    const all = ([...heights, ...(zone?.heights ?? []), { at: H, x: R0, label: 'Ceiling' }])
      .filter((x) => !zone || (x.x >= R0 - 1 && x.x <= R1 + 1))
      .sort((a, b) => a.at - b.at)
      // Two things at one height share its line, both named (Dec 24: the outlet and the faucet top, both 42″).
      .reduce<{ at: number; x: number; label: string }[]>((acc, x) => {
        const last = acc[acc.length - 1];
        if (last && Math.abs(x.at - last.at) <= 0.05) {
          if (!last.label.split(' · ').includes(x.label)) last.label += ` · ${x.label}`;
          last.x = Math.max(last.x, x.x);
        } else acc.push({ ...x });
        return acc;
      }, []);
    for (const hgt of all) {
      const ty = Math.max(hgt.at, last + fs * 0.75);
      last = ty;
      s += `<line class="ex-dim" x1="${r2(col - fs * 0.25)}" y1="${r2(Y(hgt.at))}" x2="${r2(col + fs * 0.25)}" y2="${r2(Y(hgt.at))}"/>`;
      if (opts.lines !== false && hgt.x > R0) s += `<line class="ex-lead" x1="${r2(col)}" y1="${r2(Y(hgt.at))}" x2="${r2(hgt.x)}" y2="${r2(Y(hgt.at))}"/>`;
      s += T(col - fs * 0.45, ty - fs * 0.2, formatInches(hgt.at, { mark: false }), 'ex-dimt', 'end', fs * 0.6);
      s += T(R0 + fs * 0.3, hgt.at + fs * 0.2, hgt.label, 'ex-h', 'start', fs * 0.45);
    }
    if (zone) s += '</g>';
    left = fs * 4.2;
    // Along the floor: each thing's edges and centerlines, then the whole wall (or, in a zone, its sinks' centerlines).
    const xs = new Set<number>([R0, R1, ...(zone?.stops ?? [])].map((x) => Math.round(x * 16) / 16));
    for (const it of items) {
      if (isPoint(it)) {
        if (pointInfo(it).place !== 'ceiling' && mepHas(mep, pointInfo(it).trade)) xs.add(Math.round(it.position * 16) / 16);
        continue;
      }
      if (it.type === 'toilet') xs.add(toiletCenter(it));
      else {
        xs.add(Math.round(it.position * 16) / 16);
        xs.add(Math.round((it.position + it.width) * 16) / 16);
      }
    }
    const stops = [...xs].filter((x) => x >= R0 - 0.01 && x <= R1 + 0.01).sort((a, b) => a - b);
    // A zone's strings sit tight under the floor (owner, Dec 22: "maybe it moves directly under the floor").
    const y1 = zone || frame ? -fs * 1.3 : -fs * 2.2;
    const y2 = zone || frame ? -fs * 2.6 : -fs * 3.8;
    const tick = (x: number, y: number) => `<line class="ex-dim" x1="${r2(x - fs * 0.25)}" y1="${r2(Y(y) + fs * 0.25)}" x2="${r2(x + fs * 0.25)}" y2="${r2(Y(y) - fs * 0.25)}"/>`;
    const string = (xs2: number[], y: number, size: number) => {
      s += `<line class="ex-dim" x1="${r2(xs2[0]!)}" y1="${r2(Y(y))}" x2="${r2(xs2[xs2.length - 1]!)}" y2="${r2(Y(y))}"/>`;
      xs2.forEach((x, i) => {
        s += tick(x, y);
        const nx = xs2[i + 1];
        if (nx !== undefined && nx - x >= fs * 1.4) s += T((x + nx) / 2, y + fs * 0.3, formatInches(nx - x, { mark: false }), 'ex-dimt', 'middle', size);
      });
    };
    {
      if (opts.plumbLines) for (const x of stops) if (x > 0.05 && x < W - 0.05) s += `<line class="ex-lead ex-plumb" x1="${r2(x)}" y1="${r2(Y(y1))}" x2="${r2(x)}" y2="${r2(Y(H))}"/>`;
      if (zone) s += '<g class="dz-col">';
      string(stops, y1, fs * 0.55);
      // A pony wall's back wall: the whole wall, the pony's width in it (Dec 25).
      const ponyRun = pony && !pony.side ? (offL ? [-offL, -pony.p.thickness, 0, W] : [0, W, W + pony.p.thickness, W + extR]) : [0, W];
      string(zone ? [R0, ...(zone.cls ?? []), R1] : ponyRun, y2, fs * 0.6);
      if (zone) s += '</g>';
      below = zone ? fs * 3 : fs * 4.6;
    }
  }
  // The end words go on screen ("the text 'corner' ... go away"); with Dims off, the wall's length under its right end.
  if (!zone && !frame && !opts.noFace) s += T(0, -fs * 1.4, 'Left corner', 'ex-h', 'start', fs * 0.6);
  if (!zone && !dims && !opts.noFace) s += T(W, -fs * (frame ? 1.1 : 1.4), `${formatInches(wall.length)}`, 'ex-h', 'end', fs * 0.6);
  // Its cap and the glass on top (Dec 27): the side seen flat, the glass across it; the end seen end on.
  if (pony?.side) {
    const pt = ponyTopOf(doc, pony.p);
    if (pt) {
      const tip = ponyTipEnds(doc, pony.p, wall);
      const endOn = wall.id === pony.p.end.id;
      s += ponyTopSvg(pt, 0, W, tip, endOn, H, fs);
    }
  }
  if (pony && !pony.side && opts.ponyBeside !== false) s += ponyBeside(doc, wall, H, fs, pony, !!opts.design, opts.mep ?? 'all');
  const pad = fs * 1.2;
  const top = zone ? fs * (0.9 + rows * 0.9) : fs * (0.6 + 3 * 1.6) + pad;
  if (frame) return { vb: frame.vb, svg: s };
  return { vb: `${r2(R0 - offL - left)} ${r2(-top)} ${r2(R1 - R0 + offL + extR + left + pad)} ${r2(H + top + below)}`, svg: s };
}

/**
 * Beside a pony wall's back wall: the pony seen end on, at its width and height, and the rest of the back wall past
 * it with what's on it, light (it's the other wall's to edit). Dec 25.
 */
function ponyBeside(doc: JobDoc, wall: Wall, H: number, fs: number, pony: NonNullable<ReturnType<typeof ponyOf>>, design: boolean, mep: MepOn): string {
  const { p, h } = pony;
  const left = wall.id === p.leftBack.id;
  const px = left ? wall.length : -p.thickness;
  const other = left ? p.rightBack : p.leftBack;
  const dx = left ? wall.length + p.thickness : -(p.fromLeft + p.thickness);
  const r = (x: number, y: number, w: number, hh: number, cls: string) => `<rect class="${cls}" x="${r2(x)}" y="${r2(H - y - hh)}" width="${r2(w)}" height="${r2(hh)}"/>`;
  const rest = drawExisting(doc, other, H, { design, plates: true, mep: mep === 'all' ? 'none' : mep, fs, noFace: true }).svg;
  let s = `<g class="ex-ctx" transform="translate(${r2(dx)} 0)">${rest}</g>`;
  s += `<g class="ex-pony" data-pony="1">${r(px, 0, p.thickness, h, 'ex-ponyf')}`;
  const pt = ponyTopOf(doc, p);
  if (pt) s += ponyTopSvg(pt, px, px + p.thickness, { left: true, right: true }, true, H, fs);
  const over = pt?.glassTop ?? pt?.capTop ?? h;
  s += `<text class="ex-h" x="${r2(px + p.thickness / 2)}" y="${r2(H - over - fs * 0.35)}" font-size="${r2(fs * 0.5)}" text-anchor="middle">Pony ${esc(formatInches(p.thickness))} × ${esc(formatInches(h))}</text></g>`;
  return s;
}

/**
 * A pony wall's cap and glass in elevation (owner, Dec 27), over the wall from x0 to x1: the cap a band on top, past
 * the tip end(s) by its overhang; the glass standing on it, across the side seen flat, or ⅜″ wide on its center end
 * on. Named small on the glass.
 */
export function ponyTopSvg(pt: PonyTop, x0: number, x1: number, tip: { left: boolean; right: boolean }, endOn: boolean, H: number, fs: number): string {
  const Y = (y: number) => H - y;
  let s = '';
  if (pt.cap) {
    const a = x0 - (tip.left ? pt.cap.over : 0);
    const b = x1 + (tip.right ? pt.cap.over : 0);
    s += `<rect class="ex-cap" x="${r2(a)}" y="${r2(Y(pt.capTop))}" width="${r2(b - a)}" height="${r2(pt.cap.thick)}"/>`;
  }
  if (pt.glassTop) {
    const m = (x0 + x1) / 2;
    const [a, b] = endOn ? [m - PONY_GLASS / 2, m + PONY_GLASS / 2] : [x0, x1];
    s += `<rect class="ex-pglass" x="${r2(a)}" y="${r2(Y(pt.glassTop))}" width="${r2(b - a)}" height="${r2(pt.glassTop - pt.capTop)}"/>`;
    if (!endOn && b - a > fs * 3) s += `<text class="ex-h" x="${r2(m)}" y="${r2(Y((pt.capTop + pt.glassTop) / 2))}" font-size="${r2(fs * 0.5)}" text-anchor="middle">Fixed glass</text>`;
  }
  if (pt.cap && !endOn && x1 - x0 > fs * 3) s += `<text class="ex-h" x="${r2((x0 + x1) / 2)}" y="${r2(Y(pt.capTop) - fs * 0.25)}" font-size="${r2(fs * 0.45)}" text-anchor="middle">${esc(pt.cap.name)} cap</text>`;
  return s;
}

/** The measurements on the wall as found, as text rows: name, along the wall, height. */
export function existingRows(doc: JobDoc, wall: Wall): [string, string, string][] {
  const rows: [string, string, string][] = [];
  for (const it of existingOn(doc, wall)) {
    if (isPoint(it)) {
      const info = POINTS[kindOf(it)];
      rows.push([info.name + (it.status === 'remove' ? ' (cap)' : ''), formatInches(it.position), info.place !== 'wall' ? `${formatInches(it.depth)} out${info.place === 'ceiling' ? ' (ceiling)' : ''}` : `${formatInches(it.elevation ?? 0)} AFF`]);
    }
  }
  return rows.sort((a, b) => parseFloat(a[1]) - parseFloat(b[1]));
}

/**
 * The tile around a tub or shower on a wall, in elevation inches (y down from the ceiling at 0, the floor at H): as
 * found (a 4″ grid; in Demo, hatched when it comes out), or in the design (owner, Dec 18): new tile in its look
 * (subway to start) to the height set in its sheet, or the old tile staying. A design run is a tap target
 * (`data-tile`, `data-fixture`). Shared by the wall views and the vanity builder's drawing.
 */
/**
 * The tub and shower on a wall beyond its own items (owner, Dec 21: "in elevation the shower wall with the shower head
 * and valve and glass panel and curb + pan do not show up. in section, they all show up"):
 * - a tub or shower on a side wall that runs into this wall, drawn from the side (its pan, curb and glass; a tub's end);
 * - the trim (valve, head, handheld, spout) where a tub's or shower's points would start when none are placed yet;
 * - with `placed`, the trim at the points that are placed (for drawings other than `drawExisting`, which draws those
 *   itself as tap targets: the vanity builder, the job home's walls, the sheets).
 * In wall inches, y down from the ceiling at H. MEP off draws the trim as the things; Plumbing or All, light.
 */
export function wetFixturesSvg(doc: JobDoc, wall: Wall, H: number, design: boolean, o: { mep?: MepOn; demo?: boolean; placed?: boolean; fs?: number } = {}): string {
  const mep = o.mep ?? 'none';
  const trimShown = mep === 'none' || mepHas(mep, 'plumbing');
  const main = mep === 'none' ? 'ex-dev' : 'ex-fx';
  const gone = (it: Item) => (o.demo && it.status === 'remove' ? ' ex-out' : '');
  const at = (svg: string, x: number, flip: boolean) => `<g transform="matrix(${flip ? -1 : 1} 0 0 1 ${r2(x)} ${r2(H)})">${svg}</g>`;
  const draw = (it: Item, cls: string) => {
    const e = libraryOf(it.type);
    return e ? at(restyle(e.front(it), { lb: cls + gone(it), lb2: 'ex-ln' + gone(it) }), 0, false) : '';
  };
  let s = '';
  const shows = (it: Item) => (design ? it.status !== 'remove' : it.status !== 'new');
  for (const fx of doc.items) {
    if ((fx.type !== 'tub' && fx.type !== 'shower') || !shows(fx)) continue;
    // From the side: its left end meets this wall with its back wall at this wall's right corner, its right end the other way.
    if (fx.wallId !== wall.id) {
      const e = libraryOf(fx.type);
      for (const side of ['left', 'right'] as const) {
        const end = endWall(doc, fx, side);
        if (!e || !end || end.wallId !== wall.id) continue;
        s += at(restyle(e.side(fx), { lb: 'ex-fx' + gone(fx), lb2: 'ex-ln' + gone(fx) }), side === 'left' ? wall.length : 0, side === 'left');
      }
    }
    if (!trimShown || pointsOf(doc, fx).length) continue;
    for (const p of defaultPoints(doc, fx, fx.status)) {
      const t = p.wallId === wall.id ? trimItem(p) : null;
      // Tappable: the wall screen opens the valve wall detail from it (Dec 24).
      if (t) s += `<g class="ex-valve" data-valve="${fx.id}">${draw(t, main)}</g>`;
    }
  }
  if (o.placed && trimShown) {
    const fs = o.fs ?? Math.max(wall.length, H) / 26;
    for (const p of (design ? designOn(doc, wall) : existingOn(doc, wall)).filter(isPoint)) {
      const t = trimItem(p);
      if (!t) continue;
      s += draw(t, main);
      // Plumbing on (owner, Dec 21: "looks like the points need to be marked"): the point over its trim, as the wall
      // screen's views mark it.
      if (mep === 'none') continue;
      const y = p.elevation ?? 0;
      const r = fs * 0.5;
      s += `<circle class="ex-pt ex-pp" cx="${r2(p.position)}" cy="${r2(H - y)}" r="${r2(r)}"/>`;
      s += `<text class="ex-tag" x="${r2(p.position)}" y="${r2(H - (y - r * 0.35))}" font-size="${r2(fs * 0.55)}" text-anchor="middle">${esc(POINTS[kindOf(p)].tag)}</text>`;
    }
  }
  return s;
}

export function wetTileSvg(doc: JobDoc, wall: Wall, H: number, fs: number, design: boolean, demo = false): { svg: string; heights: { at: number; x: number; label: string }[] } {
  const Y = (y: number) => H - y;
  const R = (x: number, y: number, w: number, h: number, cls: string) =>
    `<rect class="${cls}" x="${r2(x)}" y="${r2(Y(y + h))}" width="${r2(Math.max(0, w))}" height="${r2(Math.max(0, h))}"/>`;
  const T = (x: number, y: number, t: string, size: number) =>
    `<text class="ex-tilel" x="${r2(x)}" y="${r2(Y(y))}" font-size="${r2(size)}" text-anchor="middle">${esc(t)}</text>`;
  const P = (d: string) => `<path class="ex-wetg" transform="matrix(1 0 0 -1 0 ${r2(H)})" d="${d}"/>`;
  let s = '';
  const heights: { at: number; x: number; label: string }[] = [];
  for (const t of wetTileOn(doc, wall, H, design)) {
    const g = WET_TILE_GRID;
    const d = t.fresh ? tileJoints(tileLook(t.fixture), t.a, t.b, t.lo, t.hi) : tileJoints({ w: g, h: g, bond: false }, t.a, t.b, t.lo, t.hi);
    if (design) {
      s += `<g class="ex-wet ex-newtile" data-tile="1" data-fixture="${esc(t.fixture.id)}">${R(t.a, t.lo, t.b - t.a, t.hi - t.lo, 'ex-wetz')}${P(d)}${T((t.a + t.b) / 2, t.hi - fs * 1.1, t.fresh ? 'New tile' : 'Tile stays', fs * 0.6)}</g>`;
      heights.push({ at: t.hi, x: t.a, label: 'Tile top' });
      continue;
    }
    const gone = demo && t.out;
    s += `<g class="ex-wet" data-wet="${esc(t.fixture.id)}">${R(t.a, t.lo, t.b - t.a, t.hi - t.lo, 'ex-wetz')}${P(d)}${gone ? R(t.a, t.lo, t.b - t.a, t.hi - t.lo, 'ex-hatch') : ''}${T((t.a + t.b) / 2, t.hi - fs * 1.1, gone ? 'Tile out, gut to studs' : 'Tile', fs * 0.6)}</g>`;
    heights.push({ at: t.hi, x: t.a, label: 'Tile top' });
  }
  return { svg: s, heights };
}

/**
 * The bulkheads on a wall's elevation, solid, in front of what's behind them (owner, Dec 18: "the tile runs up to the
 * bottom of the bulkhead and physically cannot go higher because of the bulkhead. further to the right, it can
 * continue"): the tile stops at a bulkhead's bottom, and runs to its own top past it. Shared by the wall views and the
 * vanity builder's drawing (drawn last there too).
 */
export function bulkheadLayer(doc: JobDoc, wall: Wall, H: number, fs: number, design: boolean, demo = false): string {
  // The centerlines are drawn after it, so they stay in sight over a bulkhead (owner, Dec 19: "the centerline should
  // always be visible").
  return drawBulkheads(bulkheadsOn(doc, wall, design), H, fs, demo);
}

/** The vanity's outlets on a vanity wall, as points (the vanity builder sets them; nothing on a wall without one). */
function vanityOutletsOn(doc: JobDoc, wall: Wall): Item[] {
  if (!vanityItemOf(doc, wall.id)) return [];
  try {
    return vanityOutletPoints(readVanity(doc, wall.id), wall.id);
  } catch {
    return [];
  }
}

/**
 * B from the owner's pick (Dec 30): the MEP dimensions at the things. Each run at its height, a little above it (the
 * points' spots off their centerline, a centerline's tape run above its things); heights AFF up from the floor
 * beside each point, things on one line stacked on one run with each height written; tags (the things' names) when
 * switched on.
 */
function mepAtThing(md: MepDimsT, R0: number, R1: number, W: number, H: number, fs: number, Y: (a: number) => number, T: (x: number, y: number, t: string, cls?: string, anchor?: string, size?: number) => string, tags: boolean): string {
  let s = '';
  const q = (x: number) => Math.round(x * 16) / 16;
  const tick = (x: number, y: number) => `<line class="ex-dim" x1="${r2(x - fs * 0.22)}" y1="${r2(y + fs * 0.22)}" x2="${r2(x + fs * 0.22)}" y2="${r2(y - fs * 0.22)}"/>`;
  const up = fs * 0.75;
  for (const c of md.chains) {
    const xs = [...new Set(c.xs.filter((x) => x >= R0 - 0.01 && x <= R1 + 0.01).map(q))].sort((a, b) => a - b);
    if (xs.length < 2) continue;
    const y = Y(c.at + up);
    s += `<line class="ex-dim ex-mepd" x1="${r2(xs[0]!)}" y1="${r2(y)}" x2="${r2(xs[xs.length - 1]!)}" y2="${r2(y)}"/>`;
    xs.forEach((x, i) => {
      s += tick(x, y);
      const nx = xs[i + 1];
      if (nx !== undefined) s += T((x + nx) / 2, c.at + up + fs * 0.25, formatInches(nx - x, { mark: false }), 'ex-dimt', 'middle', nx - x >= fs * 1.4 ? fs * 0.55 : fs * 0.42);
    });
  }
  // Heights: one per height for things side by side (a pair of supplies), on the right one; things on one line share
  // a run up from the floor.
  const hs = md.heights.filter((h) => h.x >= R0 - 0.5 && h.x <= R1 + 0.5).sort((a, b) => b.x - a.x);
  const kept: typeof hs = [];
  for (const h of hs) if (!kept.some((k) => Math.abs(k.at - h.at) < 1 / 16 && Math.abs(k.x - h.x) <= 12)) kept.push(h);
  const stacks: { x: number; ats: number[] }[] = [];
  for (const h of kept) {
    const st = stacks.find((x) => Math.abs(x.x - h.x) <= fs * 0.6);
    if (st) st.ats.push(h.at);
    else stacks.push({ x: h.x, ats: [h.at] });
  }
  for (const st of stacks) {
    const x = Math.min(W, st.x + fs * 0.9);
    const ats = [...new Set(st.ats.map(q))].sort((a, b) => a - b);
    s += `<line class="ex-dim ex-mepd" x1="${r2(x)}" y1="${r2(Y(0))}" x2="${r2(x)}" y2="${r2(Y(ats[ats.length - 1]!))}"/>` + tick(x, Y(0));
    let last = -Infinity;
    for (const a of ats) {
      s += tick(x, Y(a));
      const ty = Math.max(a - fs * 0.2, last + fs * 0.6);
      last = ty;
      s += T(x + fs * 0.3, ty, formatInches(a, { mark: false }), 'ex-dimt', 'start', fs * 0.55);
    }
  }
  // Tags: what each thing is, beside it (owner: "the tags can be turned on and off if someone wants to read about
  // what it is").
  // Tags (owner, Dec 31: "a complete statement about what is being dimensioned ... something a foreman or lead would
  // say if asked 'where is the drain going to be?'"): a box beside each thing, what and how high, then where along
  // the wall. It may cover the drawing ("some people may only be viewing this on a phone").
  if (tags) s += tagBoxes(md.says, R0, R1, H, fs, Y);
  return s;
}

/**
 * The tags' boxes: beside each thing, toward the middle of what's shown, a line to it; moved up past one already
 * placed. First line bold (what and how high), the second where along the wall.
 */
function tagBoxes(says: MepDimsT['says'], R0: number, R1: number, H: number, fs: number, Y: (a: number) => number): string {
  const esc = (t: string) => t.replace(/\u00a0/g, ' ').replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const s1 = fs * 0.72;
  const s2 = fs * 0.62;
  const c1 = s1 * 0.58; // a letter's width, about
  const c2 = s2 * 0.56;
  const pad = fs * 0.35;
  const lead = 1.25; // line spacing
  // A box may run a little past what's shown (a detail's cutoff), to the drawing's edge; past that its words wrap
  // (owner, Dec 31: "they should extend if possible. if not, they should wrap").
  const lo = R0 - fs * 0.6;
  const hi = R1 + fs * 0.5;
  const maxW = hi - lo;
  const wrap = (t: string, cw: number): string[] => {
    const room = Math.max(8, Math.floor((maxW - pad * 2) / cw));
    const out: string[] = [];
    let line = '';
    // "℄" and "AFF" stay with the word before them.
    for (const word of t.replace(/ (℄|AFF)/g, '\u00a0$1').split(' ')) {
      if (line && (line + ' ' + word).length > room) {
        out.push(line);
        line = word;
      } else line = line ? `${line} ${word}` : word;
    }
    if (line) out.push(line);
    return out;
  };
  const placed: { x: number; y: number; w: number; hh: number }[] = [];
  // The points themselves stay clear.
  const dots = says.filter((t) => t.at < H).map((t) => ({ x: t.x, y: Y(t.at) }));
  let out = '';
  // A centerline's own tag (at: Infinity) hangs just under the top, a line up to the ℄.
  for (const t0 of [...says].sort((a, b) => a.at - b.at || a.x - b.x)) {
    const t = { ...t0, at: Math.min(t0.at, H) };
    const l1 = wrap(t.lines[0], c1);
    const l2 = wrap(t.lines[1], c2);
    const w = Math.min(maxW, Math.max(...l1.map((l) => l.length * c1), ...l2.map((l) => l.length * c2)) + pad * 2);
    const hh = pad * 2.4 + l1.length * s1 * lead + l2.length * s2 * lead - (s1 + s2) * (lead - 1);
    const px = t.x;
    const py = Y(t.at);
    const fit = (x0: number, y0: number) => ({
      x: Math.max(lo, Math.min(hi - w, x0)),
      y: Math.max(Y(H) + fs * 0.2, Math.min(Y(0) - hh - fs * 0.2, y0)),
    });
    const gap = fs * 0.25;
    const clash = (c: { x: number; y: number }) =>
      placed.some((o) => c.x < o.x + o.w + gap && c.x + w > o.x - gap && c.y < o.y + o.hh + gap && c.y + hh > o.y - gap) ||
      dots.some((d) => d.x > c.x - fs * 0.5 && d.x < c.x + w + fs * 0.5 && d.y > c.y - fs * 0.5 && d.y < c.y + hh + fs * 0.5);
    // Spots around the thing, nearest first; then further out each way.
    const d = fs * 1.2;
    const tries: { x: number; y: number }[] = [];
    for (let k = 0; k < 8; k++) {
      const off = k * (hh + gap);
      tries.push(
        fit(px + d, py - hh - d * 0.4 - off), fit(px - d - w, py - hh - d * 0.4 - off),
        fit(px + d, py + d * 0.4 + off), fit(px - d - w, py + d * 0.4 + off),
      );
    }
    const { x, y } = tries.find((c) => !clash(c)) ?? tries[0]!;
    placed.push({ x, y, w, hh });
    const lx = x + w / 2 < px ? x + w : x;
    out += `<line class="ex-tagline" x1="${r2(t.x)}" y1="${r2(Y(t.at))}" x2="${r2(lx)}" y2="${r2(y + hh / 2)}"/>`;
    out += `<rect class="ex-tagbox" x="${r2(x)}" y="${r2(y)}" width="${r2(w)}" height="${r2(hh)}" rx="${r2(fs * 0.25)}"/>`;
    let ty = y + pad + s1 * 0.85;
    for (const l of l1) {
      out += `<text class="ex-tagt1" x="${r2(x + pad)}" y="${r2(ty)}" font-size="${r2(s1)}">${esc(l)}</text>`;
      ty += s1 * lead;
    }
    ty += pad * 0.4 + s1 * 0.15 + s2 * 0.85 - s1 * lead; // from the last bold line's foot to the second part
    for (const l of l2) {
      out += `<text class="ex-tagt2" x="${r2(x + pad)}" y="${r2(ty)}" font-size="${r2(s2)}">${esc(l)}</text>`;
      ty += s2 * lead;
    }
  }
  return `<g class="ex-tags">${out}</g>`;
}
