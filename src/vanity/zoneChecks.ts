/**
 * The checks the vanity zone shows (owner, Dec 22, docs/details-plan.md step 3b): the vanity builder's checks with
 * their quick fixes, a mirror or light running into a bulkhead, and the floor plan's checks on the vanity and toilet
 * on this wall, so sliding the vanity in the zone doesn't break a clearance without knowing.
 */
import type { JobDoc, Wall } from '../data/model';
import { bulkheadsOn, vanityBulkheadChecks } from '../plan/bulkheads';
import { runChecks } from '../plan/checks';
import { geometry, roomWalls } from '../plan/room';
import { toiletItemOf, vanityItemOf } from './bind';
import type { VanityD } from './settings';
import { checks, type VanityCheck, type VanityResult } from './solve';

/** The vanity's checks, and a mirror, light bar or sconce running into a bulkhead (owner, Dec 17). */
export function vanityChecks(doc: JobDoc, wall: Wall, D: VanityD, R: VanityResult): VanityCheck[] {
  const meet = bulkheadsOn(doc, wall, true);
  if (!meet.length) return checks(D, R);
  const things: [string, number, number, number][] = [
    ...R.mirs.map((m) => ['Mirror', m.x, m.x + m.w, m.t] as [string, number, number, number]),
    ...R.lights.map((l) => ['Light bar', l.x, l.x + l.w, l.b + l.h] as [string, number, number, number]),
    ...R.sconces.map((l) => ['Sconce', l.x, l.x + l.w, l.b + l.h] as [string, number, number, number]),
  ];
  return [...vanityBulkheadChecks(meet, things).map((t) => ['bad', t] as VanityCheck), ...checks(D, R)];
}

/** The floor plan's open checks that touch this wall's vanity or toilet. */
export function planChecksHere(doc: JobDoc, wall: Wall): VanityCheck[] {
  const room = doc.rooms.find((r) => r.id === wall.roomId) ?? doc.rooms[0];
  if (!room) return [];
  const ids = new Set([vanityItemOf(doc, wall.id)?.id, toiletItemOf(doc, wall.id)?.id].filter((x): x is string => !!x));
  if (!ids.size) return [];
  try {
    const g = geometry(doc, room.id);
    if (!g.closed) return [];
    return runChecks({ room: g, walls: roomWalls(doc, room.id), items: doc.items })
      .checks.filter((c) => c.level !== 'ok' && c.itemIds.some((i) => ids.has(i)))
      .map((c) => [c.level === 'bad' ? 'bad' : 'warn', c.text] as VanityCheck);
  } catch {
    return [];
  }
}

/** Everything the zone checks: the floor plan's first (clearances), then the vanity's. */
export function zoneChecks(doc: JobDoc, wall: Wall, D: VanityD, R: VanityResult): VanityCheck[] {
  return [...planChecksHere(doc, wall), ...vanityChecks(doc, wall, D, R)];
}
