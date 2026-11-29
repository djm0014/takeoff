import { describe, expect, it } from 'vitest';
import { createJob } from '../src/data/model';
import { newPlanItem } from '../src/plan/items';
import { ensureRoom, makeRectangle, roomWalls } from '../src/plan/room';
import { openChecks, roomLine } from '../src/screens/jobSummary';
import { readSurvey, writeSurvey } from '../src/survey/bind';
import { readTile, writeTile } from '../src/tile/bind';
import { STEPS } from '../src/tile/fields';
import { addVanity } from '../src/vanity/bind';

describe('job summary', () => {
  it('a new job: survey and floor plan not started', () => {
    const doc = createJob();
    expect(openChecks(doc).map((g) => [g.title, g.note])).toEqual([
      ['Site survey', 'Not started'],
      ['Floor plan', 'Not started'],
    ]);
  });

  it('gathers survey flags, plan checks, vanity and tile walls', () => {
    const doc = createJob();
    const room = ensureRoom(doc);
    makeRectangle(doc, room.id, 60, 96);
    const walls = roomWalls(doc, room.id);
    doc.items.push(newPlanItem('tub', walls[0]!.id, 'new'));
    addVanity(doc, walls[2]!);
    const { D, src } = readSurvey(doc);
    D.year = '1962';
    writeSurvey(doc, D, src);
    const t = readTile(doc, walls[0]!.id);
    t.ui.cur = STEPS.length - 1;
    writeTile(doc, walls[0]!.id, t.S, t.ui);

    const groups = openChecks(doc);
    expect(groups.map((g) => g.title.split(' · ').slice(0, 2).join(' · '))).toEqual(['Site survey', 'Floor plan', 'Plumbing and electrical changes', 'Vanity · wall 3', 'Tile · wall 1']);
    expect(groups[0]!.items.some(([l, t]) => l === 'bad' && /lead/.test(t))).toBe(true);
    expect(groups[2]!.note).toMatch(/new/);
    expect(groups[3]!.note).toBe('Setup not finished');
    expect(groups[4]!.note === 'No slivers anywhere' || groups[4]!.items.length > 0).toBe(true);
    expect(roomLine(doc)).toMatch(/^96″ × 60″ · 40\.0 sq ft · ceiling 96″ · tub, vanity$/);
  });
});
