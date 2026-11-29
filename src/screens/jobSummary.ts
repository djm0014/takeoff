/**
 * The job page's summary: the room at a glance and the open checks from every
 * screen (survey flags, floor plan checks, each vanity wall's checks, each tile
 * wall's slivers and small cuts), each linked to where it's fixed.
 */
import type { JobDoc } from '../data/model';
import { formatInches } from '../lib/inches';
import { runChecks } from '../plan/checks';
import { planChanges } from '../plan/changes';
import { itemName } from '../plan/items';
import { geometry, roomWalls } from '../plan/room';
import { href, type Route } from '../router';
import { STEPS as TILE_STEPS } from '../tile/fields';
import { readTile } from '../tile/bind';
import { lookName } from '../tile/looks';
import { layout } from '../tile/solve';
import { readVanity, vanityItemOf } from '../vanity/bind';
import { checks as vanityChecks, solve as vanitySolve } from '../vanity/solve';
import { surveySummary } from './surveyScreen';

export type OpenLevel = 'bad' | 'warn';

export interface CheckGroup {
  title: string;
  link: string;
  /** Problems to fix, worst first. */
  items: [OpenLevel, string][];
  /** A line about the screen itself (not started, setup not finished, all clear). */
  note?: string;
}

const worstFirst = (a: [OpenLevel, string], b: [OpenLevel, string]) => (a[0] === b[0] ? 0 : a[0] === 'bad' ? -1 : 1);
const open = <T extends string>(xs: [T, string][]) => xs.filter((x): x is [T & OpenLevel, string] => x[0] === 'bad' || x[0] === 'warn').sort(worstFirst);

export function openChecks(doc: JobDoc): CheckGroup[] {
  const jobId = doc.job.id;
  const out: CheckGroup[] = [];
  const to = (r: Route) => href(r);

  // Survey
  if (doc.survey) {
    const s = surveySummary(doc);
    out.push({ title: 'Site survey', link: to({ name: 'survey', jobId }), items: open(s.flags), note: s.flags.length ? undefined : 'No flags' });
  } else out.push({ title: 'Site survey', link: to({ name: 'survey', jobId }), items: [], note: 'Not started' });

  // Floor plan
  const room = doc.rooms[0];
  const walls = room ? roomWalls(doc, room.id) : [];
  if (!room || !walls.length) {
    out.push({ title: 'Floor plan', link: to({ name: 'plan', jobId }), items: [], note: 'Not started' });
    return out;
  }
  const g = geometry(doc, room.id);
  const plan = runChecks({ room: g, walls, items: doc.items }).checks;
  const planItems = open(plan.map((c) => [c.level, c.text] as [string, string]));
  out.push({
    title: 'Floor plan',
    link: to({ name: 'plan', jobId }),
    items: planItems,
    note: !g.closed ? "The room isn't closed yet" : planItems.length ? undefined : 'All checks pass',
  });

  // Plumbing and electrical changes the design makes (moves aren't problems; a rough-in that doesn't match is).
  const ch = planChanges(doc);
  if (ch.list.length) {
    const c = ch.counts;
    out.push({
      title: 'Plumbing and electrical changes',
      link: to({ name: 'plan', jobId }),
      items: ch.list.filter((x) => x.action === 'check').map((x) => ['bad', x.text] as [OpenLevel, string]),
      note: [c.move ? `${c.move} to move` : '', c.new ? `${c.new} new` : '', c.cap + c.unused ? `${c.cap + c.unused} to cap` : '', c.reuse ? `${c.reuse} no change` : ''].filter(Boolean).join(' · '),
    });
  }

  // Vanity walls
  walls.forEach((w, i) => {
    const vi = vanityItemOf(doc, w.id);
    if (!vi || vi.status === 'remove') return;
    const link = to({ name: 'wall', jobId, wallId: w.id, tab: 'vanity' });
    const title = `Vanity · wall ${i + 1}`;
    try {
      const D = readVanity(doc, w.id);
      if (D.qdone !== '1') {
        out.push({ title, link, items: [], note: 'Setup not finished' });
        return;
      }
      const items = open(vanityChecks(D, vanitySolve(D)).map((c) => [c[0], c[1]] as [string, string]));
      out.push({ title, link, items, note: items.length ? undefined : 'All checks pass' });
    } catch {
      out.push({ title, link, items: [['warn', `Couldn't check this wall (${itemName(vi)}): open it to see.`]] });
    }
  });

  // Tile walls
  walls.forEach((w, i) => {
    if (!w.tileLayout) return;
    const link = to({ name: 'wall', jobId, wallId: w.id, tab: 'tile' });
    let title = `Tile · wall ${i + 1}`;
    try {
      const { S, ui } = readTile(doc, w.id);
      if (S.style) title += ` · ${lookName(S.style)}`;
      if (ui.cur < TILE_STEPS.length - 1) {
        out.push({ title, link, items: [], note: 'Setup not finished' });
        return;
      }
      const L = layout(S, ui.optIdx, ui);
      if (!L) {
        out.push({ title, link, items: [['bad', 'No layout fits this wall with these answers.']] });
        return;
      }
      const items = open(L.items.map((c) => [c[2], `${c[0]}${c[1] ? ': ' + c[1] : ''}${c[2] === 'bad' ? ' (sliver)' : ' (small cut)'}`] as [string, string]));
      out.push({ title, link, items, note: items.length ? undefined : 'No slivers anywhere' });
    } catch {
      out.push({ title, link, items: [['warn', "Couldn't check this wall: open it to see."]] });
    }
  });
  return out;
}

/** The room in one line: size, area, ceiling, what's in it. */
export function roomLine(doc: JobDoc): string {
  const room = doc.rooms[0];
  if (!room) return '';
  const walls = roomWalls(doc, room.id);
  if (!walls.length) return `Ceiling ${formatInches(room.ceilingHeight)}`;
  const g = geometry(doc, room.id);
  const parts: string[] = [];
  if (g.closed && g.area > 0) {
    const xs = g.inner.map((p) => p.x);
    const ys = g.inner.map((p) => p.y);
    const dx = Math.max(...xs) - Math.min(...xs);
    const dy = Math.max(...ys) - Math.min(...ys);
    parts.push(`${formatInches(Math.max(dx, dy))} × ${formatInches(Math.min(dx, dy))}`, `${(g.area / 144).toFixed(1)} sq ft`);
  }
  parts.push(`ceiling ${formatInches(room.ceilingHeight)}`);
  const ids = new Set(walls.map((w) => w.id));
  const fx = doc.items.filter((it) => ids.has(it.wallId) && it.status !== 'remove' && ['tub', 'shower', 'toilet', 'vanity'].includes(it.type));
  if (fx.length) parts.push(fx.map((it) => itemName(it).toLowerCase()).join(', '));
  return parts.join(' · ');
}
