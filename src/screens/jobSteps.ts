/**
 * Job Planning Progress (UI pass, Nov 30, 2026): the job's steps in the order
 * a job happens, each with whether it's done and one line of where it stands.
 * Names are the owner's: Existing Conditions, Tile Layout and Planning, Vanity
 * Wall Layout, Drawings.
 */
import type { JobDoc } from '../data/model';
import { planChanges } from '../plan/changes';
import { demoList } from '../plan/demo';
import { isFixture } from '../plan/items';
import { isPoint, pointsOf } from '../plan/points';
import { geometry, roomWalls } from '../plan/room';
import { href } from '../router';
import { readTile } from '../tile/bind';
import { STEPS as TILE_STEPS } from '../tile/fields';
import { wallGroups } from '../tile/group';
import { loadPrices } from '../takeoff/prices';
import { readSettings, takeoff } from '../takeoff/takeoff';
import { surveySummary } from './surveyScreen';
import { money } from './takeoffScreen';

export interface Step {
  key: string;
  title: string;
  /** Icon name (src/plan/icons.ts). */
  icon: string;
  done: boolean;
  /** Not built yet: shown, but not a step to continue to. */
  soon?: boolean;
  status: string;
  link: string | null;
  /** A step made of parts (owner, Dec 3): Floor plan (Existing Conditions, Demo, Design) and Elevations (Vanity Wall, Tile). */
  parts?: Step[];
}

/**
 * One step from its parts (owner, Dec 3: "how relevant is the 'existing, demo
 * and design' sections ... set up an 'Elevations' section"). Done when every
 * part that applies is done; it opens the first part not done. A part with no
 * link (no vanity, no tub or shower) doesn't apply and isn't counted.
 */
function group(key: string, title: string, icon: string, parts: Step[], none: string): Step {
  const live = parts.filter((p) => p.link);
  const done = live.filter((p) => p.done).length;
  const first = live.find((p) => !p.done) ?? live[0];
  return {
    key,
    title,
    icon,
    done: live.length > 0 && done === live.length,
    status: live.length ? `${done} of ${live.length} part${live.length === 1 ? '' : 's'} done` : none,
    link: first?.link ?? null,
    parts,
  };
}

const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;

/** The quick steps; `slow` fills in tile and takeoff (they lay out every tile wall). */
export function jobSteps(doc: JobDoc, slow = true): Step[] {
  const jobId = doc.job.id;
  const room = doc.rooms[0];
  const walls = room ? roomWalls(doc, room.id) : [];
  const ids = new Set(walls.map((w) => w.id));
  const steps: Step[] = [];

  // Survey
  const sv = surveySummary(doc);
  steps.push({
    key: 'survey',
    title: 'Survey',
    icon: 'survey',
    done: !!doc.survey && sv.answered >= sv.total / 2,
    status: doc.survey ? `${sv.answered} of ${sv.total} answered · ${plural(sv.flags.length, 'flag')}` : 'Not started',
    link: href({ name: 'survey', jobId }),
  });

  // Existing Conditions: the room drawn and closed, existing fixtures with their plumbing points.
  let closed = false;
  try {
    closed = !!room && walls.length >= 3 && geometry(doc, room.id).closed;
  } catch {
    closed = false;
  }
  const existing = doc.items.filter((i) => ids.has(i.wallId) && i.status !== 'new' && isFixture(i));
  const points = doc.items.filter((i) => ids.has(i.wallId) && isPoint(i) && i.status !== 'new').length;
  steps.push({
    key: 'existing',
    title: 'Existing Conditions',
    icon: 'existing',
    done: closed && existing.length > 0 && existing.every((f) => pointsOf(doc, f).length > 0),
    status: !walls.length ? 'Draw the room' : !closed ? `${plural(walls.length, 'wall')} · room not closed yet` : `${plural(walls.length, 'wall')} · ${plural(existing.length, 'fixture')} · ${plural(points, 'plumbing point')}`,
    link: href({ name: 'plan', jobId, view: 'existing' }),
  });

  // Demo
  const d = demoList(doc);
  const out = d.items.length;
  const gutted = walls.filter((w) => w.demo === 'gut').length;
  steps.push({
    key: 'demo',
    title: 'Demo',
    icon: 'demo',
    done: !d.empty,
    status: d.empty ? 'Mark what comes out' : [out ? `${out} out` : '', gutted ? `${plural(gutted, 'wall')} gutted` : '', d.caps.length ? `${d.caps.length} to cap` : ''].filter(Boolean).join(' · '),
    link: href({ name: 'plan', jobId, view: 'demo' }),
  });

  // Design
  const added = doc.items.filter((i) => ids.has(i.wallId) && i.status === 'new' && !isPoint(i)).length;
  const ch = planChanges(doc).counts;
  steps.push({
    key: 'design',
    title: 'Design',
    icon: 'design',
    done: added > 0,
    status: added ? `${plural(added, 'new item')} · ${ch.move} to move · ${ch.new} new rough-in${ch.new === 1 ? '' : 's'}` : 'Place the new fixtures',
    link: href({ name: 'plan', jobId, view: 'design' }),
  });

  // Tile Layout and Planning: every tub or shower wall's tile set up.
  const tileWalls = [...new Set([...wallGroups(doc).flatMap((g) => [g.back.id, ...g.ends.map((e) => e.wall.id)]), ...walls.filter((w) => w.tileLayout).map((w) => w.id)])];
  let tileDone = 0;
  if (slow)
    for (const id of tileWalls) {
      try {
        if (doc.walls.find((w) => w.id === id)?.tileLayout && readTile(doc, id).ui.cur >= TILE_STEPS.length - 1) tileDone++;
      } catch {
        /* counted as not done */
      }
    }
  steps.push({
    key: 'tile',
    title: 'Tile Layout and Planning',
    icon: 'tile',
    done: tileWalls.length > 0 && tileDone === tileWalls.length,
    status: !tileWalls.length ? 'No tub or shower yet' : `${tileDone} of ${plural(tileWalls.length, 'wall')} laid out`,
    link: tileWalls.length ? href({ name: 'wall', jobId, wallId: tileWalls[0]!, tab: 'tile' }) : null,
  });

  // Vanity Wall Layout
  const vanityWalls = walls.filter((w) => doc.items.some((i) => i.wallId === w.id && i.type === 'vanity' && i.status !== 'remove'));
  const laidOut = vanityWalls.filter((w) => w.vanity?.qdone === '1').length;
  steps.push({
    key: 'vanity',
    title: 'Vanity Wall Layout',
    icon: 'vanity',
    done: vanityWalls.length > 0 && laidOut === vanityWalls.length,
    status: !vanityWalls.length ? 'No vanity in the design yet' : `${laidOut} of ${plural(vanityWalls.length, 'wall')} laid out`,
    link: vanityWalls.length ? href({ name: 'wall', jobId, wallId: vanityWalls[0]!.id, tab: 'vanity' }) : null,
  });

  // Takeoff
  let takeoffStatus = 'Figuring…';
  let takeoffDone = false;
  if (slow) {
    try {
      const t = takeoff(doc, readSettings(doc), loadPrices());
      const sample = t.lines.filter((l) => l.sample).length;
      takeoffDone = t.lines.length > 0 && sample === 0;
      takeoffStatus = t.lines.length ? `${plural(t.lines.length, 'item')} · ${money(t.total)}${sample ? ` · ${sample} sample price${sample === 1 ? '' : 's'}` : ''}` : 'Draw the room first';
    } catch {
      takeoffStatus = 'Open to see';
    }
  }
  // Floor plan and Elevations: one step each, with their parts inside.
  const take = (k: string) => steps.splice(steps.findIndex((x) => x.key === k), 1)[0]!;
  const vanity = take('vanity');
  const tile = take('tile');
  const plan = [take('existing'), take('demo'), take('design')];
  steps.push(group('plan', 'Floor plan', 'existing', plan, 'Draw the room'));
  steps.push(group('elevations', 'Elevations', 'vanity', [vanity, tile], 'Add a vanity, tub or shower in Design'));

  steps.push({ key: 'takeoff', title: 'Takeoff', icon: 'takeoff', done: takeoffDone, status: takeoffStatus, link: href({ name: 'takeoff', jobId }) });

  // Drawings (Dec 2): the sheets, made from the job as it stands. Not a step to finish, so it never counts as done.
  steps.push({ key: 'drawings', title: 'Drawings', icon: 'drawings', done: false, soon: true, status: closed ? 'Plan and elevations · view or print on 8½×11' : 'Draw the room first', link: href({ name: 'drawings', jobId }) });
  return steps;
}

/** The step to continue to: the first one not done. */
export const nextStep = (steps: Step[]): Step | undefined => steps.find((s) => !s.done && !s.soon && s.link);

/** A step or part found by key, parts included. */
export const findStep = (steps: Step[], key: string): Step | undefined => steps.flatMap((s) => [s, ...(s.parts ?? [])]).find((s) => s.key === key);

/** What Continue opens: the step, or its first part not done. */
export const nextPart = (step: Step | undefined): Step | undefined => step?.parts?.find((p) => p.link && !p.done) ?? step;
