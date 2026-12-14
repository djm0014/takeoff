/**
 * Things added to a wall on the elevation (owner, Dec 1, 2026): outlets and
 * switches (the floor plan's points) and accessories (towel bar, towel ring,
 * TP holder, robe hook, grab bar). They live on the job record like every
 * other item, so an outlet added here is the floor plan's outlet too.
 * Accessories don't draw on the floor plan (it would be cluttered; owner:
 * "the vanity light, mirror and vanity will all be on top of each other").
 *
 * An accessory keeps its left edge in `position`, its length in `width`, and
 * its center height AFF in `elevation`; `props.kind` says what it is.
 * A point keeps its center in `position` and its height in `elevation`.
 */
import { startOf } from '../settings/myNumbers';
import { newId, type Id, type Item, type ItemStatus, type JobDoc } from '../data/model';
import { formatInches } from '../lib/inches';
import { isPoint, kindOf, newPoint, pointInfo, POINTS } from '../plan/points';
import type { ElevMep, ElevOpts } from './draw';
import type { VanityD } from './settings';
import { vOf, type VanityResult } from './solve';

export type AccessoryKind = 'towelBar' | 'towelRing' | 'tpHolder' | 'robeHook' | 'grabBar';

export interface AccessoryInfo {
  name: string;
  /** Length along the wall. */
  width: number;
  /** Height drawn on the elevation. */
  height: number;
  /** Typical center height AFF, where a new one starts. */
  aff: number;
  /** Needs blocking behind it (owner: blocking for the others is on the backlog). */
  blocking?: boolean;
}

export const ACCESSORIES: Record<AccessoryKind, AccessoryInfo> = {
  towelBar: { name: 'Towel bar', width: 24, height: 3, aff: 48 },
  towelRing: { name: 'Towel ring', width: 7, height: 8, aff: 50 },
  tpHolder: { name: 'TP holder', width: 7, height: 5, aff: 26 },
  robeHook: { name: 'Robe hook', width: 2, height: 4, aff: 68 },
  grabBar: { name: 'Grab bar', width: 36, height: 3, aff: 34, blocking: true },
};
export const ACCESSORY_KINDS = Object.keys(ACCESSORIES) as AccessoryKind[];

export const isAccessory = (it: Item): boolean => it.type === 'accessory';
export const accessoryKind = (it: Item): AccessoryKind => (typeof it.props.kind === 'string' && it.props.kind in ACCESSORIES ? (it.props.kind as AccessoryKind) : 'towelBar');

/** The kinds of point the elevation adds. */
export const WALL_POINTS = ['outlet', 'switch'] as const;
export type WallPointKind = (typeof WALL_POINTS)[number];
/** Where a new outlet or switch starts: My numbers (Dec 13). */
export const POINT_AFF: Record<WallPointKind, number> = {
  get outlet() { return startOf('outlet'); },
  get switch() { return startOf('switch'); },
};

/** The items drawn on a wall's elevation: its outlets and switches, and its accessories. Capped points are left off. */
export function wallItemsOn(doc: JobDoc, wallId: Id): Item[] {
  return doc.items.filter(
    (i) => i.wallId === wallId && i.status !== 'remove' && ((isPoint(i) && (kindOf(i) === 'outlet' || kindOf(i) === 'switch')) || isAccessory(i)),
  );
}

export function newAccessory(kind: AccessoryKind, wallId: Id, wallLength: number, status: ItemStatus = 'new'): Item {
  const a = ACCESSORIES[kind];
  return {
    id: newId(),
    wallId,
    type: 'accessory',
    status,
    position: Math.max(0, Math.round(((wallLength - a.width) / 2) * 16) / 16),
    width: a.width,
    depth: 0,
    height: null,
    elevation: a.aff,
    label: '',
    props: { kind },
  };
}

export function newWallPoint(kind: WallPointKind, wallId: Id, wallLength: number, status: ItemStatus = 'new'): Item {
  return newPoint(kind, wallId, status, wallLength / 2, POINT_AFF[kind]);
}

export const wallItemName = (it: Item): string => (isAccessory(it) ? ACCESSORIES[accessoryKind(it)].name : pointInfo(it).name);

/** Its center along the wall and its height, the same way for both kinds. */
export const centerX = (it: Item): number => (isAccessory(it) ? it.position + it.width / 2 : it.position);
export const setCenterX = (it: Item, x: number): void => {
  const v = Math.round(x * 16) / 16;
  it.position = isAccessory(it) ? Math.round((v - it.width / 2) * 16) / 16 : v;
};
export const aff = (it: Item): number => it.elevation ?? 0;

/** Box on the elevation: [x0, x1, bottom, top]. */
export function extent(it: Item): [number, number, number, number] {
  if (isAccessory(it)) {
    const h = ACCESSORIES[accessoryKind(it)].height;
    return [it.position, it.position + it.width, aff(it) - h / 2, aff(it) + h / 2];
  }
  return [it.position - 1.5, it.position + 1.5, aff(it) - 2.25, aff(it) + 2.25];
}

const r2 = (v: number) => Math.round(v * 1000) / 1000;

/** The open orange ✓ on a thing whose numbers are still defaults (owner, Dec 5), at its top right; x, y in SVG units. */
export function defaultBadge(x: number, y: number, r: number): string {
  return `<g class="def-badge"><circle cx="${r2(x)}" cy="${r2(y)}" r="${r2(r)}"/><path d="M${r2(x - r * 0.45)} ${r2(y + r * 0.05)}l${r2(r * 0.3)} ${r2(r * 0.32)}l${r2(r * 0.55)} ${r2(-r * 0.62)}"/></g>`;
}

/** Badges for the wall items that still have defaults, in the elevation's coordinates. */
export function defaultBadges(items: Item[], H: number, fs: number): string {
  return items
    .filter((it) => it.defaults?.length)
    .map((it) => {
      const [, x1, , t] = extent(it);
      return defaultBadge(x1, H - t, fs * 0.42);
    })
    .join('');
}

/** Outlets, switches and light boxes: drawn as the device when MEP is off (owner, Dec 5). */
export const isDevice = (it: Item): boolean => isPoint(it) && (kindOf(it) === 'outlet' || kindOf(it) === 'switch' || kindOf(it) === 'light');

/** The device itself on the elevation: a cover plate with its outlet faces or toggle; a light box as a round canopy. */
export function devicePlate(it: Item, H: number, cls: string): string {
  const Y = (a: number) => r2(H - a);
  const c = centerX(it);
  const y = aff(it);
  const k = kindOf(it);
  if (k === 'light') return `<circle class="${cls}" cx="${r2(c)}" cy="${Y(y)}" r="2.75"/><circle class="${cls}" cx="${r2(c)}" cy="${Y(y)}" r="1.5"/>`;
  const [x0, x1, b, t] = extent(it);
  let s = `<rect class="${cls}" x="${r2(x0)}" y="${Y(t)}" width="${r2(x1 - x0)}" height="${r2(t - b)}" rx="0.4"/>`;
  s += k === 'switch'
    ? `<path class="${cls}" d="M${r2(c)} ${Y(y - 0.9)}V${Y(y + 0.9)}"/>`
    : `<path class="${cls}" d="M${r2(c - 0.5)} ${Y(y + 1.3)}v0.9M${r2(c + 0.5)} ${Y(y + 1.3)}v0.9M${r2(c - 0.5)} ${Y(y - 0.4)}v0.9M${r2(c + 0.5)} ${Y(y - 0.4)}v0.9"/>`;
  return s;
}

/** SVG for the wall items, in the elevation's coordinates (inches; y down from the ceiling at H). */
export function drawWallItems(items: Item[], H: number, fs: number, activeId?: string | null, mep: ElevMep = 'all'): string {
  const Y = (a: number) => r2(H - a);
  let s = '';
  for (const it of items) {
    // MEP off (owner, Dec 5): outlets and switches drawn as the things themselves, "important to see at a glance".
    // A trade on: its points, for measuring. Other rough-in stays hidden until its trade is on.
    if (isPoint(it) && (mep === 'none' ? !isDevice(it) : mep !== 'all' && mep !== pointInfo(it).trade)) continue;
    const plain = isPoint(it) && mep === 'none';
    const cls = `wi${isPoint(it) && !plain ? ' mp' : ''}${it.status === 'existing' ? ' wi-ex' : ''}${it.id === activeId ? ' wi-on' : ''}`;
    const [x0, x1, b, t] = extent(it);
    const c = centerX(it);
    const y = aff(it);
    if (isPoint(it)) {
      s += devicePlate(it, H, cls);
      if (!plain) s += `<text class="dl wi-t" font-size="${r2(fs * 0.5)}" text-anchor="middle" x="${r2(c)}" y="${r2(Y(t) - fs * 0.25)}">${POINTS[kindOf(it)].tag}${it.status === 'existing' ? ' ex.' : ''}</text>`;
      continue;
    }
    switch (accessoryKind(it)) {
      case 'towelBar':
      case 'grabBar': {
        const r = accessoryKind(it) === 'grabBar' ? 1.5 : 1;
        s += `<rect class="${cls}" x="${r2(x0 + r)}" y="${Y(y + 0.6)}" width="${r2(Math.max(0, x1 - x0 - 2 * r))}" height="1.2" rx="0.6"/>`;
        s += `<circle class="${cls}" cx="${r2(x0 + r)}" cy="${Y(y)}" r="${r}"/><circle class="${cls}" cx="${r2(x1 - r)}" cy="${Y(y)}" r="${r}"/>`;
        break;
      }
      case 'towelRing':
        s += `<rect class="${cls}" x="${r2(c - 1.5)}" y="${Y(t)}" width="3" height="1.5" rx="0.5"/><circle class="${cls}" cx="${r2(c)}" cy="${Y(t - 1.5 - (it.width / 2 - 0.5))}" r="${r2(it.width / 2 - 0.5)}"/>`;
        break;
      case 'tpHolder':
        s += `<rect class="${cls}" x="${r2(x0)}" y="${Y(t)}" width="${r2(x1 - x0)}" height="1.5" rx="0.5"/><circle class="${cls}" cx="${r2(c)}" cy="${Y(t - 3.5)}" r="2"/>`;
        break;
      case 'robeHook':
        s += `<rect class="${cls}" x="${r2(x0)}" y="${Y(t)}" width="${r2(x1 - x0)}" height="1.6" rx="0.5"/><path class="${cls}" d="M${r2(c)} ${Y(t - 1.6)}V${Y(b + 0.8)}a0.8 0.8 0 0 0 1.4 0"/>`;
        break;
    }
  }
  return s;
}

/** The wall's points for the elevation's dimensions: name, center, AFF, trade. */
export function wallPts(items: Item[]): NonNullable<ElevOpts['pts']> {
  return items.filter(isPoint).map((it) => ({ label: pointInfo(it).name + (it.status === 'existing' ? ' (ex.)' : ''), x: centerX(it), aff: aff(it), trade: pointInfo(it).trade }));
}

/* ---------- center between two things (owner, Dec 1: "the mirror could be centered between light and vanity") ---------- */

export interface Ref {
  key: string;
  label: string;
  at: number;
}

/**
 * The lines on a vanity wall something can be centered between: heights for
 * up and down, and lines along the wall for side to side. The item being
 * moved is left out (`except`).
 */
export function refsFor(D: VanityD, R: VanityResult, items: Item[], except?: string): { up: Ref[]; side: Ref[] } {
  const f = (v: number) => formatInches(Math.round(v * 16) / 16);
  const up: Ref[] = [{ key: 'floor', label: 'Floor', at: 0 }];
  up.push({ key: 'counter', label: `${R.ped ? 'Sink rim' : 'Counter'} (${f(R.counter)})`, at: R.counter });
  if (R.bs > 0) up.push({ key: 'splash', label: `Backsplash top (${f(R.bsTop)})`, at: R.bsTop });
  up.push({ key: 'faucet', label: `Faucet top (${f(R.fTop)})`, at: R.fTop });
  if (except !== 'mirror' && R.mirs[0]) up.push({ key: 'mirB', label: `Mirror bottom (${f(R.mirs[0].b)})`, at: R.mirs[0].b }, { key: 'mirT', label: `Mirror top (${f(R.mirs[0].t)})`, at: R.mirs[0].t });
  if (except !== 'light' && R.lights[0]) up.push({ key: 'light', label: `Light box (${f(R.lights[0].box)})`, at: R.lights[0].box });
  if (except !== 'light' && R.sconces[0]) up.push({ key: 'sconce', label: `Sconce box (${f(R.sconces[0].box)})`, at: R.sconces[0].box });
  if (R.wc) up.push({ key: 'tank', label: `Tank top (${f(vOf(D, 'wct'))})`, at: vOf(D, 'wct') });
  const side: Ref[] = [{ key: 'left', label: 'Left corner', at: 0 }];
  side.push({ key: 'vL', label: `${R.ped ? 'Sink' : 'Vanity'} left edge (${f(R.x0)})`, at: R.x0 }, { key: 'vR', label: `${R.ped ? 'Sink' : 'Vanity'} right edge (${f(R.x1)})`, at: R.x1 });
  R.cls.forEach((c, i) => side.push({ key: `cl${i}`, label: `Sink centerline${R.cls.length > 1 ? ` ${i + 1}` : ''} (${f(c)})`, at: c }));
  if (R.tc !== null) side.push({ key: 'tc', label: `Toilet centerline (${f(R.tc)})`, at: R.tc });
  if (R.mirs[0]) side.push({ key: 'mL', label: `Mirror left edge (${f(R.mirs[0].x)})`, at: R.mirs[0].x }, { key: 'mR', label: `Mirror right edge (${f(R.mirs[0].x + R.mirs[0].w)})`, at: R.mirs[0].x + R.mirs[0].w });
  for (const it of items) {
    if (it.id === except) continue;
    up.push({ key: `i:${it.id}`, label: `${wallItemName(it)} (${f(aff(it))})`, at: aff(it) });
    side.push({ key: `i:${it.id}`, label: `${wallItemName(it)} (${f(centerX(it))})`, at: centerX(it) });
  }
  up.push({ key: 'ceil', label: `Ceiling (${f(R.H)})`, at: R.H });
  side.push({ key: 'right', label: `Right corner (${f(R.Wd)})`, at: R.Wd });
  up.sort((a, b) => a.at - b.at);
  side.sort((a, b) => a.at - b.at);
  return { up, side };
}

/** Halfway between two lines, to the 1/16″. */
export const midway = (a: number, b: number): number => Math.round(((a + b) / 2) * 16) / 16;

/** Rough-in schedule rows for the wall items: [item, from left, AFF]. Grab bars get blocking. */
export function wallItemRows(items: Item[]): [string, string, string][] {
  const f = (v: number) => formatInches(Math.round(v * 16) / 16);
  const rows: [string, string, string][] = [];
  for (const it of items) {
    if (it.status === 'existing') continue;
    rows.push([wallItemName(it) + (isAccessory(it) ? `, ${f(it.width)}` : ''), f(centerX(it)), f(aff(it))]);
    if (isAccessory(it) && ACCESSORIES[accessoryKind(it)].blocking) rows.push([`Blocking for ${wallItemName(it).toLowerCase()}`, `${f(it.position)} to ${f(it.position + it.width)}`, f(aff(it))]);
  }
  return rows;
}
