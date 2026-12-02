/**
 * Notes on the drawings (owner, Dec 2, 2026): "notes should also appear where
 * they correspond to. I think they should behave just like the punchlist list
 * and can be marked as resolved and go to an archive. the idea is that notes
 * can be made on the fly and can be resolved later."
 *
 * A note is a numbered bubble pinned to a spot in the room: on the floor plan
 * (room coordinates, inches) or on a wall (along it from its left corner, and
 * its height AFF). So it shows on every drawing of that spot (P-1 and P-2 for
 * the plan; a wall's elevations and its wall screen) and moves with the room.
 * Numbers are the job's, never reused.
 */
import { newId, type Id, type JobDoc } from '../data/model';

export type Anchor = { on: 'plan'; x: number; y: number } | { on: 'wall'; wallId: Id; x: number; aff: number };

export interface DrawNote {
  id: string;
  n: number;
  text: string;
  anchor: Anchor;
  addedAt: string;
  resolved: { at: string } | null;
  archived?: string;
}

export const notesOf = (doc: JobDoc): DrawNote[] => (doc.drawNotes ??= []);

export function newNote(doc: JobDoc, anchor: Anchor, text = ''): DrawNote {
  const list = notesOf(doc);
  const n = list.reduce((m, x) => Math.max(m, x.n), 0) + 1;
  const note: DrawNote = { id: newId(), n, text: text.trim(), anchor, addedAt: new Date().toISOString(), resolved: null };
  list.push(note);
  return note;
}

/** Open (by number), resolved (newest first), archived. */
export function groupNotes(list: DrawNote[]): { open: DrawNote[]; resolved: DrawNote[]; archived: DrawNote[] } {
  return {
    open: list.filter((x) => !x.resolved && !x.archived).sort((a, b) => a.n - b.n),
    resolved: list.filter((x) => x.resolved && !x.archived).sort((a, b) => b.resolved!.at.localeCompare(a.resolved!.at)),
    archived: list.filter((x) => x.archived).sort((a, b) => a.n - b.n),
  };
}

export function archiveResolved(list: DrawNote[], at = new Date()): number {
  const g = groupNotes(list);
  for (const x of g.resolved) x.archived = at.toISOString();
  return g.resolved.length;
}

/** Where a drawing's notes are: the plan, or one wall. */
export type NoteSpot = { on: 'plan' } | { on: 'wall'; wallId: Id };
export const onSpot = (a: Anchor, spot: NoteSpot): boolean => (spot.on === 'plan' ? a.on === 'plan' : a.on === 'wall' && a.wallId === spot.wallId);

/**
 * Turns a note's spot into drawing coordinates and back. Plan drawings are in
 * room inches. An elevation runs x along the wall (from `xOff`, ½″ for a tile
 * wall measured stud to stud) and y down from its ceiling height `H`.
 */
export interface Frame {
  spot: NoteSpot;
  H?: number;
  xOff?: number;
}
export function toDrawing(a: Anchor, f: Frame): [number, number] | null {
  if (!onSpot(a, f.spot)) return null;
  if (a.on === 'plan') return [a.x, a.y];
  return [a.x + (f.xOff ?? 0), (f.H ?? 96) - a.aff];
}
export function fromDrawing(x: number, y: number, f: Frame): Anchor {
  const r = (v: number) => Math.round(v * 16) / 16;
  if (f.spot.on === 'plan') return { on: 'plan', x: r(x), y: r(y) };
  return { on: 'wall', wallId: f.spot.wallId, x: r(x - (f.xOff ?? 0)), aff: r((f.H ?? 96) - y) };
}

/**
 * The bubbles on a drawing, sized to it (`size`: the drawing's larger side).
 * Open notes in orange; resolved ones gray (left off when printing).
 */
export function bubblesSvg(list: DrawNote[], f: Frame, size: number, opts: { print?: boolean; activeId?: string | null } = {}): string {
  const r = Math.max(2.2, size / 42);
  let s = '';
  for (const x of list) {
    if (x.archived || (opts.print && x.resolved)) continue;
    const p = toDrawing(x.anchor, f);
    if (!p) continue;
    const cls = `nb${x.resolved ? ' nb-done' : ''}${x.id === opts.activeId ? ' nb-on' : ''}`;
    const fill = x.resolved ? '#9aa29f' : '#c9541a';
    s += `<g class="${cls}" data-note="${x.id}"><circle cx="${p[0]}" cy="${p[1]}" r="${r}" style="fill:${fill};stroke:#fff;stroke-width:${r * 0.12}"/><text x="${p[0]}" y="${p[1]}" dy="0.35em" text-anchor="middle" font-size="${r * 1.15}" font-weight="700" font-family="Barlow, Helvetica, Arial, sans-serif" style="fill:#fff;font-size:${r * 1.15}px;font-weight:700">${x.n}</text></g>`;
  }
  return s;
}

/** Add bubbles to a drawing's SVG text. */
export const withBubbles = (svg: string, bubbles: string): string => (bubbles ? svg.replace(/<\/svg>\s*$/, `${bubbles}</svg>`) : svg);
