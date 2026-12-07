/**
 * Dragging things on a wall elevation in Build (owner, Dec 6): "all wall mounted objects should have the same drag
 * to move like in the floor plan." Things hung on the wall (outlets, switches, light boxes, plumbing points on the
 * wall, mirrors, cabinets, accessories) start unlocked and drag up, down and sideways. Things the floor plan owns
 * (vanity, toilet, tub, shower, doors, windows) drag side to side only, once unlocked ("dragging side to side is
 * allowed after acknowledgment of unlocking from the floor plan"). It's the same item as the floor plan's, so it
 * moves there too.
 *
 * Inches along the wall from its left corner (as faced from inside) and AFF. Snaps to 1/2″, and to the middle of
 * the wall within 1″.
 *
 * One direction per drag (owner, Dec 6: "if I can't keep my finger straight up and down when adjusting the vertical
 * position the object may drift on the x-axis"): the first move picks up-and-down or side-to-side (`lockAxis`), and
 * the rest of that drag ignores the other. Lift and drag again to move the other way.
 */
import type { Item } from '../data/model';
import { accept } from '../data/defaults';
import { formatInches } from '../lib/inches';
import { accessoryKind, ACCESSORIES, aff, centerX, isAccessory, setCenterX } from '../vanity/wallItems';
import { itemName, toiletCenter } from './items';
import { isPoint, pointInfo } from './points';

/** How it drags: both ways (until the first move picks one), side to side only, up and down only, or not at all. */
export type DragWay = 'xy' | 'x' | 'y' | null;

/**
 * The first move of a drag picks its one direction: whichever way the finger went more (screen pixels). A thing that
 * only goes one way, dragged mostly the other way, doesn't move at all (null), rather than creep by the finger's wobble.
 */
export function lockAxis(way: DragWay, dx: number, dy: number): DragWay {
  if (!way) return null;
  const picked = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
  return way === 'xy' || way === picked ? picked : null;
}

const WALL_HUNG = ['mirror', 'medicine-cabinet'];
const STEP = 0.5;
const snap = (v: number) => Math.round(v / STEP) * STEP;

/** How this item drags on the elevation. Things the floor plan owns need unlocking first. */
export function dragWay(it: Item, unlocked: boolean): DragWay {
  if (isPoint(it)) {
    const place = pointInfo(it).place;
    return place === 'wall' ? 'xy' : place === 'floor' ? 'x' : null;
  }
  if (isAccessory(it) || WALL_HUNG.includes(it.type)) return 'xy';
  return unlocked ? 'x' : null;
}

/** Where it is now, as dragged: x along the wall (its center, or the left end of a fixture), y AFF. */
export interface Grip {
  x: number;
  y: number;
}
export function grip(it: Item): Grip {
  if (isPoint(it)) return { x: it.position, y: it.elevation ?? 0 };
  if (isAccessory(it)) return { x: centerX(it), y: aff(it) };
  if (WALL_HUNG.includes(it.type)) return { x: it.position + it.width / 2, y: it.elevation ?? 40 };
  return { x: it.position, y: 0 };
}

/**
 * Move it by (dx along the wall, dy up) from where the drag started, on a wall L long and H high. Returns true when
 * something changed. A drag places it by eye on purpose: its place (and height) defaults count as accepted.
 */
export function dragTo(it: Item, from: Grip, dx: number, dy: number, L: number, H: number, way: DragWay): boolean {
  if (!way) return false;
  const before = `${it.position}|${it.elevation}`;
  if (way === 'x' && !isPoint(it)) {
    // A fixture: its left end, kept on the wall.
    let x = snap(from.x + dx);
    const mid = L / 2 - it.width / 2;
    if (Math.abs(x - mid) <= 1) x = Math.round(mid * 16) / 16;
    it.position = Math.min(Math.max(x, 0), Math.max(0, L - it.width));
  } else {
    if (way !== 'y') {
      let x = snap(from.x + dx);
      if (Math.abs(x - L / 2) <= 1) x = Math.round((L / 2) * 16) / 16;
      x = Math.min(Math.max(x, 0), L);
      if (isPoint(it)) it.position = x;
      else if (isAccessory(it)) setCenterX(it, x);
      else it.position = x - it.width / 2;
    }
    if (way !== 'x') {
      const top = isPoint(it) ? H : H - (WALL_HUNG.includes(it.type) ? (it.height ?? 30) : 0);
      it.elevation = Math.min(Math.max(snap(from.y + dy), 0), Math.max(0, top));
    }
  }
  if (`${it.position}|${it.elevation}` === before) return false;
  if (way !== 'y') accept(it, 'place');
  if (way !== 'x') accept(it, isPoint(it) || isAccessory(it) ? 'height' : 'bottom');
  return true;
}

const f = (v: number) => formatInches(Math.round(v * 16) / 16);

/** The numbers shown while dragging: with a direction picked, just the one that's changing. */
export function dragReadout(it: Item, way: DragWay = 'xy'): string {
  if ((way === 'x' || way === 'y') && (isPoint(it) || isAccessory(it) || WALL_HUNG.includes(it.type))) {
    const g = grip(it);
    const name = isPoint(it) ? pointInfo(it).name : isAccessory(it) ? ACCESSORIES[accessoryKind(it)].name : itemName(it);
    if (way === 'x') return `${name}: ℄ ${f(g.x)} from the left corner`;
    return `${name}: ${WALL_HUNG.includes(it.type) ? 'bottom ' : ''}${f(g.y)} AFF`;
  }
  if (isPoint(it)) {
    const info = pointInfo(it);
    return info.place === 'wall' ? `${info.name}: ℄ ${f(it.position)} · ${f(it.elevation ?? 0)} AFF` : `${info.name}: ℄ ${f(it.position)}`;
  }
  if (isAccessory(it)) return `${ACCESSORIES[accessoryKind(it)].name}: ℄ ${f(centerX(it))} · ${f(aff(it))} AFF`;
  if (WALL_HUNG.includes(it.type)) return `${itemName(it)}: ℄ ${f(it.position + it.width / 2)} · bottom ${f(it.elevation ?? 40)} AFF`;
  if (it.type === 'toilet') return `Toilet: ℄ ${f(toiletCenter(it))} from the left corner`;
  return `${itemName(it)}: ${f(it.position)} from the left corner`;
}

/** A dashed guide through it along the direction it's moving (SVG, wall H high; y = H − AFF). */
export function dragGuide(it: Item, way: DragWay, L: number, H: number): string {
  if (way !== 'x' && way !== 'y') return '';
  const g = grip(it);
  if (way === 'y') return `<line class="drag-guide" x1="${g.x}" y1="0" x2="${g.x}" y2="${H}"/>`;
  const y = H - g.y;
  return `<line class="drag-guide" x1="0" y1="${y}" x2="${L}" y2="${y}"/>`;
}
