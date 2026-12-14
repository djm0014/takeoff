/**
 * The demolition plan (existing → demo → design, step 2): what comes out,
 * from the marks made in the floor plan's Demo view. Fixtures, mirrors, doors
 * and windows marked Remove come out; plumbing and electrical points stay
 * unless capped; walls are gutted to the studs or come out, or only where tile comes out; the floor comes up
 * and the ceiling comes down when marked.
 */
import type { Item, JobDoc } from '../data/model';
import { formatInches } from '../lib/inches';
import { isPlanItem, itemName } from './items';
import { isPoint, pointName } from './points';
import { roomWalls } from './room';
import { wallTitle } from './wallNames';
import { tileDemoLines } from './wetTile';

export interface DemoList {
  /** Fixtures and other items coming out. */
  items: string[];
  /** Plumbing and electrical points to cap. */
  caps: string[];
  /** Walls gutted to the studs, and walls coming out. */
  walls: string[];
  room: string[];
  /** Points left in place for the new work to tie into. */
  stays: string[];
  empty: boolean;
}

export function demoList(doc: JobDoc): DemoList {
  const room = doc.rooms[0];
  const out: DemoList = { items: [], caps: [], walls: [], room: [], stays: [], empty: true };
  if (!room) return out;
  const walls = roomWalls(doc, room.id);
  const num = new Map(walls.map((w, i) => [w.id, i + 1]));
  const byId = new Map(walls.map((w) => [w.id, w]));
  // Wall names too (owner, Dec 9): "Wall 3 · Toilet wall".
  const where = (it: Item) => { const w = byId.get(it.wallId); return w ? wallTitle(doc, w) : 'wall ?'; };
  for (const it of doc.items) {
    if (!num.has(it.wallId)) continue;
    if (isPoint(it)) {
      const at = `${where(it)}, ${formatInches(it.position)} from the left corner`;
      if (it.status === 'remove') out.caps.push(`Cap the ${pointName(it).toLowerCase()} (${at})`);
      else if (it.status === 'existing') out.stays.push(`${pointName(it)} stays (${at})`);
    } else if (isPlanItem(it) && it.status === 'remove') {
      out.items.push(`${itemName(it)} (${where(it)})`);
    }
  }
  walls.forEach((w) => {
    if (w.demo === 'gut') out.walls.push(`${wallTitle(doc, w)}: gut to the studs (${formatInches(w.length)})`);
    if (w.demo === 'remove') out.walls.push(`${wallTitle(doc, w)}: the wall comes out (${formatInches(w.length)})`);
    for (const t of tileDemoLines(doc, w, room.ceilingHeight)) out.walls.push(`${wallTitle(doc, w)}: ${t[0]!.toLowerCase()}${t.slice(1)}`);
  });
  if (room.demoFloor) out.room.push('Floor comes up to the subfloor');
  if (room.demoCeiling) out.room.push('Ceiling comes down');
  out.empty = !out.items.length && !out.caps.length && !out.walls.length && !out.room.length;
  return out;
}

/** The demolition list as text, to copy into a message. */
export function demoText(doc: JobDoc): string {
  const d = demoList(doc);
  const L = [`DEMOLITION · ${doc.job.name}`];
  const sec = (t: string, xs: string[]) => {
    if (!xs.length) return;
    L.push('', t);
    for (const x of xs) L.push('- ' + x);
  };
  sec('COMES OUT', d.items);
  sec('WALLS', d.walls);
  sec('FLOOR AND CEILING', d.room);
  sec('CAP', d.caps);
  sec('STAYS (the new work ties in here)', d.stays);
  if (d.empty) L.push('', 'Nothing marked yet.');
  return L.join('\n');
}
