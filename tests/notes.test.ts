import { describe, expect, it } from 'vitest';
import { createJob } from '../src/data/model';
import { archiveResolved, bubblesSvg, fromDrawing, groupNotes, newNote, notesOf, toDrawing, withBubbles } from '../src/drawings/notes';
import { pageSvg } from '../src/drawings/page';
import { jobSheets, notesSheet } from '../src/drawings/sheets';
import { ensureRoom, makeRectangle, roomWalls } from '../src/plan/room';

describe('notes on the drawings (owner, Dec 2)', () => {
  it('are numbered for the job and never reuse a number', () => {
    const doc = createJob();
    const a = newNote(doc, { on: 'plan', x: 10, y: 20 }, ' move the vanity 5″ left ');
    const b = newNote(doc, { on: 'plan', x: 30, y: 20 });
    expect([a.n, b.n]).toEqual([1, 2]);
    expect(a.text).toBe('move the vanity 5″ left');
    notesOf(doc).splice(1, 1);
    expect(newNote(doc, { on: 'plan', x: 0, y: 0 }).n).toBe(2);
    notesOf(doc).splice(0, 1);
    expect(newNote(doc, { on: 'plan', x: 0, y: 0 }).n).toBe(3);
  });

  it('resolve, then archive, like the punch list', () => {
    const doc = createJob();
    const a = newNote(doc, { on: 'plan', x: 1, y: 1 }, 'a');
    newNote(doc, { on: 'plan', x: 2, y: 2 }, 'b');
    a.resolved = { at: new Date().toISOString() };
    expect(groupNotes(notesOf(doc)).open.map((x) => x.text)).toEqual(['b']);
    expect(archiveResolved(notesOf(doc))).toBe(1);
    const g = groupNotes(notesOf(doc));
    expect(g.resolved).toEqual([]);
    expect(g.archived.map((x) => x.text)).toEqual(['a']);
  });

  it('pin to a spot on a wall and land in the same place on its elevations', () => {
    const frame = { spot: { on: 'wall' as const, wallId: 'w1' }, H: 96 };
    const a = fromDrawing(30, 96 - 42, frame);
    expect(a).toEqual({ on: 'wall', wallId: 'w1', x: 30, aff: 42 });
    expect(toDrawing(a, frame)).toEqual([30, 54]);
    // A tile wall runs stud to stud, ½″ past the finished corner.
    expect(toDrawing(a, { ...frame, xOff: 0.5 })).toEqual([30.5, 54]);
    // Not on another wall, and not on the plan.
    expect(toDrawing(a, { spot: { on: 'wall', wallId: 'w2' } })).toBeNull();
    expect(toDrawing(a, { spot: { on: 'plan' } })).toBeNull();
  });

  it('print only the open ones, and list them on the sheet and the notes page', () => {
    const doc = createJob({ name: 'Carl’s Bath' });
    const room = ensureRoom(doc);
    makeRectangle(doc, room.id, 60, 96);
    const open = newNote(doc, { on: 'plan', x: 20, y: 20 }, 'Flange is cracked, replace');
    const done = newNote(doc, { on: 'plan', x: 40, y: 20 }, 'Client wants 36″ vanity');
    done.resolved = { at: new Date().toISOString() };
    const frame = { spot: { on: 'plan' as const } };
    expect(bubblesSvg(notesOf(doc), frame, 100)).toContain('nb-done');
    expect(bubblesSvg(notesOf(doc), frame, 100, { print: true })).not.toContain('nb-done');
    expect(withBubbles('<svg viewBox="0 0 1 1"></svg>', '<g/>')).toBe('<svg viewBox="0 0 1 1"><g/></svg>');
    const sheets = jobSheets(doc);
    const page = pageSvg(doc, sheets[0]!, 0, 3, '', new Date(), notesOf(doc));
    expect(page).toContain('NOTES');
    expect(page).toContain('1. Flange is cracked, replace');
    expect(page).not.toContain('Client wants');
    const n1 = notesSheet(sheets, groupNotes(notesOf(doc)).open.length)!;
    expect(n1.code).toBe('N-1');
    const np = pageSvg(doc, n1, 2, 3, '', new Date(), notesOf(doc), () => 'P-1');
    expect(np).toContain('OPEN NOTES');
    expect(np).toContain('1. Flange is cracked, replace · P-1');
    expect(open.n).toBe(1);
    // A wall's note isn't on the plan sheet.
    const w = roomWalls(doc, room.id)[0]!;
    newNote(doc, { on: 'wall', wallId: w.id, x: 10, aff: 40 }, 'Blocking for the grab bar');
    expect(pageSvg(doc, sheets[0]!, 0, 3, '', new Date(), notesOf(doc))).not.toContain('grab bar');
  });
});
