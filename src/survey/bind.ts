/**
 * Connects the site survey to the shared job record, so a measurement lives in
 * one place:
 *
 * - contractor, homeowner, address: the job's own details (the job page)
 * - year built: survey.yearBuilt
 * - ceiling height: the room (shared with the floor plan, vanity and tile)
 * - room length, width and floor area: the floor plan, once the room is drawn
 *   and closed (read-only here); until then the survey keeps them
 * - toilet rough-in, tub or shower length, drain side, vanity width: the floor
 *   plan's EXISTING fixtures when it has them (a survey records what's there
 *   now; read-only here); otherwise the survey keeps them
 *
 * Everything else is kept in survey.answers; the survey's typed fields
 * (moisture, hazards, photos, plumbing, electrical, access) are filled from the
 * answers on every save, for takeoffs and reports later.
 */
import { newId, type Item, type JobDoc, type Survey } from '../data/model';
import { formatInches, parseInches } from '../lib/inches';
import { ensureRoom, geometry, makeRectangle, roomWalls } from '../plan/room';
import { FIELDS, type SurveyD } from './survey';

/** Where the shared answers came from, for the screen to show. */
export interface SurveySource {
  /** The floor plan's room is drawn and closed: length, width and area come from it. */
  plan: boolean;
  /** The drawn room isn't a plain rectangle: the area is its real floor area, not length × width. */
  shaped: boolean;
  /** Floor area from the plan, square feet. */
  area?: number;
  /** Answers taken from the floor plan's existing fixtures. */
  fromPlan: Set<string>;
}

const fmtN = (v: number) => formatInches(v, { mark: false });
const live = (i: Item) => i.status === 'existing';
/** Survey answers kept elsewhere on the record, so not in survey.answers. */
const SHARED = ['contractor', 'homeowner', 'address', 'date', 'year', 'ceil', 'len', 'wid', 'toilet', 'tubLen', 'drain', 'vanity'];

function existing(doc: JobDoc, type: Item['type'] | Item['type'][]): Item | null {
  const room = doc.rooms[0];
  if (!room) return null;
  const ids = new Set(roomWalls(doc, room.id).map((w) => w.id));
  const types = Array.isArray(type) ? type : [type];
  return doc.items.find((i) => ids.has(i.wallId) && types.includes(i.type) && live(i)) ?? null;
}

export function readSurvey(doc: JobDoc): { D: SurveyD; src: SurveySource } {
  const sv = doc.survey;
  const D: SurveyD = { ...((sv?.answers ?? {}) as SurveyD) };
  const src: SurveySource = { plan: false, shaped: false, fromPlan: new Set() };

  D.contractor = doc.job.contractor || '';
  D.homeowner = doc.job.client || '';
  D.address = doc.job.address || '';
  D.date = doc.job.date || '';
  D.year = sv?.yearBuilt ? String(sv.yearBuilt) : ((sv?.answers?.year as string) ?? '');

  const room = doc.rooms[0];
  if (room) D.ceil = fmtN(room.ceilingHeight);

  if (room && roomWalls(doc, room.id).length >= 3) {
    try {
      const g = geometry(doc, room.id);
      if (g.closed && g.area > 0) {
        const xs = g.inner.map((p) => p.x);
        const ys = g.inner.map((p) => p.y);
        const dx = Math.max(...xs) - Math.min(...xs);
        const dy = Math.max(...ys) - Math.min(...ys);
        D.len = fmtN(Math.round(Math.max(dx, dy) * 16) / 16);
        D.wid = fmtN(Math.round(Math.min(dx, dy) * 16) / 16);
        src.plan = true;
        src.area = g.area / 144;
        src.shaped = Math.abs(dx * dy - g.area) > 1;
      }
    } catch {
      /* room not drawable yet: the survey keeps its own size */
    }
  }

  const toilet = existing(doc, 'toilet');
  if (toilet) {
    const ri = typeof toilet.props.roughIn === 'number' ? toilet.props.roughIn : 12;
    D.toilet = String([10, 12, 14].reduce((a, b) => (Math.abs(b - ri) < Math.abs(a - ri) ? b : a)));
    src.fromPlan.add('toilet');
  }
  const bath = existing(doc, ['tub', 'shower']);
  if (bath) {
    D.tubLen = fmtN(bath.width);
    src.fromPlan.add('tubLen');
    if (bath.type === 'tub' && (bath.props.drain === 'left' || bath.props.drain === 'right')) {
      D.drain = bath.props.drain;
      src.fromPlan.add('drain');
    }
  }
  const vanity = existing(doc, 'vanity');
  if (vanity) {
    D.vanity = fmtN(vanity.width);
    src.fromPlan.add('vanity');
  }
  return { D, src };
}

/** Survey answers that are measurements in inches (the app's keypad, feet allowed). */
export const INCH_FIELDS = new Set(['len', 'wid', 'ceil', 'door', 'floorOff', 'floorRun', 'plumbOff', 'diag1', 'diag2', 'tubLen', 'vanity', 'subfloor', 'path']);

/**
 * The answers as the old survey's math reads them: measurements typed with
 * feet (4' 11") become plain inches, since the old tool only took inches.
 */
export function forCalc(D: SurveyD): SurveyD {
  const out: SurveyD = { ...D };
  for (const id of INCH_FIELDS) {
    const v = D[id];
    if (typeof v !== 'string' || !v.trim()) continue;
    const n = parseInches(v);
    out[id] = n === null ? v : fmtN(n);
  }
  return out;
}

/** Is this answer read-only here (it comes from the floor plan)? */
export const fromPlan = (src: SurveySource, id: string) => src.fromPlan.has(id) || (src.plan && (id === 'len' || id === 'wid'));

const labels = (D: SurveyD, id: string): string[] => {
  const v = D[id];
  const opts = FIELDS[id]?.opts ?? [];
  return Array.isArray(v) ? v.map((k) => opts.find((o) => o[0] === k)?.[1] ?? k) : [];
};
const label = (D: SurveyD, id: string): string => {
  const v = D[id];
  if (typeof v !== 'string' || !v) return '';
  return FIELDS[id]?.opts?.find((o) => o[0] === v)?.[1] ?? v;
};

/** Save the survey, writing shared answers back where they live. */
export function writeSurvey(doc: JobDoc, D: SurveyD, src: SurveySource): void {
  doc.job.contractor = String(D.contractor ?? '');
  doc.job.client = String(D.homeowner ?? '');
  doc.job.address = String(D.address ?? '');
  doc.job.date = String(D.date ?? '');
  const room = doc.rooms[0];
  const ceilIn = parseInches(String(D.ceil ?? ''));
  if (room && ceilIn !== null && ceilIn >= 24 && ceilIn <= 240) room.ceilingHeight = ceilIn;

  const answers: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(D)) {
    if (SHARED.includes(k)) continue;
    answers[k] = v;
  }
  // Kept with the survey until the floor plan has them.
  for (const k of ['len', 'wid', 'toilet', 'tubLen', 'drain', 'vanity']) if (!fromPlan(src, k) && D[k] !== undefined) answers[k] = D[k];
  if (!room && D.ceil !== undefined) answers.ceil = D.ceil;

  const year = Number.parseInt(String(D.year ?? ''), 10);
  const m = (id: string) => {
    const v = Number.parseFloat(String(D[id] ?? ''));
    return Number.isFinite(v) ? v : null;
  };
  const moisture: Record<string, number> = {};
  for (const [k, id] of [
    ['tub', 'mTub'],
    ['toilet', 'mToilet'],
    ['window', 'mWindow'],
  ] as const) {
    const v = m(id);
    if (v !== null) moisture[k] = v;
  }
  const photos: Record<string, boolean> = {};
  for (const l of labels(D, 'photos')) photos[l] = true;
  const join = (parts: string[]) => parts.filter(Boolean).join('; ');
  const sv: Survey = {
    id: doc.survey?.id ?? newId(),
    jobId: doc.job.id,
    yearBuilt: Number.isFinite(year) && year > 1700 ? year : null,
    plumbing: join([labels(D, 'supply').length ? 'Supply: ' + labels(D, 'supply').join(', ') : '', labels(D, 'drainPipe').length ? 'Drain: ' + labels(D, 'drainPipe').join(', ') : '']),
    electrical: join([label(D, 'gfci') ? 'GFCI: ' + label(D, 'gfci') : '', label(D, 'circuit') ? 'Dedicated 20A: ' + label(D, 'circuit') : '', label(D, 'fan') ? 'Fan: ' + label(D, 'fan') : '']),
    moisture,
    hazards: labels(D, 'suspect'),
    access: join([label(D, 'stairs') ? 'Stairs: ' + label(D, 'stairs') : '', label(D, 'onlyBath') ? 'Only bathroom: ' + label(D, 'onlyBath') : '', String(D.parking ?? '')]),
    photos,
    answers: { ...answers, ...(Number.isFinite(year) ? {} : { year: D.year ?? '' }) },
  };
  doc.survey = sv;
}

/** Start the floor plan as a rectangle from the survey's room size. Returns false if the size isn't filled in. */
export function startPlan(doc: JobDoc, D: SurveyD): boolean {
  const len = parseInches(String(D.len ?? ''));
  const wid = parseInches(String(D.wid ?? ''));
  if (!len || !wid || len < 12 || wid < 12) return false;
  const room = ensureRoom(doc);
  if (roomWalls(doc, room.id).some((w) => w.length > 0)) return false;
  makeRectangle(doc, room.id, len, wid);
  const ceil = parseInches(String(D.ceil ?? ''));
  if (ceil !== null && ceil >= 24 && ceil <= 240) room.ceilingHeight = ceil;
  return true;
}
