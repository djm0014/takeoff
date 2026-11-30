import { describe, expect, it } from 'vitest';
import { groupParts, listLine, markOrdered, newPart, searchUrl, shortDay, storeName } from '../src/parts/parts';
import { daysLabel, reminderIcs, timeLabel } from '../src/parts/reminder';
import { href, parseRoute } from '../src/router';

describe('parts to order', () => {
  it('puts the part’s words in each store’s search', () => {
    const p = newPart('  3/4″ PEX elbows & tees ');
    expect(p.text).toBe('3/4″ PEX elbows & tees');
    expect(searchUrl('homedepot', p)).toBe('https://www.homedepot.com/s/3%2F4%E2%80%B3%20PEX%20elbows%20%26%20tees');
    expect(searchUrl('lowes', p)).toBe('https://www.lowes.com/search?searchTerm=3%2F4%E2%80%B3%20PEX%20elbows%20%26%20tees');
    expect(searchUrl('amazon', p)).toBe('https://www.amazon.com/s?k=3%2F4%E2%80%B3%20PEX%20elbows%20%26%20tees');
  });

  it('groups order today, can wait, ordered', () => {
    const a = newPart('a', { addedAt: '2026-11-30T10:00:00Z' });
    const b = newPart('b', { when: 'later', addedAt: '2026-11-30T09:00:00Z' });
    const c = newPart('c', { addedAt: '2026-11-30T08:00:00Z' });
    const d = newPart('d');
    d.tried = 'lowes';
    markOrdered(d);
    expect(d.ordered?.from).toBe('lowes');
    expect(storeName(d.ordered!.from)).toBe('Lowe’s');
    const g = groupParts([a, b, c, d]);
    expect(g.today.map((p) => p.text)).toEqual(['c', 'a']);
    expect(g.later.map((p) => p.text)).toEqual(['b']);
    expect(g.ordered.map((p) => p.text)).toEqual(['d']);
    expect(listLine([a, b, c, d])).toBe('3 parts · 2 to order today');
    expect(listLine([b])).toBe('1 part');
    expect(listLine([d])).toBe('All ordered');
    expect(listLine([])).toBe('Nothing to order');
  });

  it('says the day short', () => {
    const now = new Date(2026, 10, 30, 17, 0); // Mon Nov 30
    expect(shortDay(new Date(2026, 10, 30, 8).toISOString(), now)).toBe('Today');
    expect(shortDay(new Date(2026, 10, 27, 8).toISOString(), now)).toBe('Fri');
    expect(shortDay(new Date(2026, 10, 2, 8).toISOString(), now)).toBe('Nov 2');
  });

  it('routes to a job’s list and the running list', () => {
    expect(parseRoute('#/parts')).toEqual({ name: 'parts' });
    expect(parseRoute('#/job/abc/parts')).toEqual({ name: 'parts', jobId: 'abc' });
    expect(href({ name: 'parts' })).toBe('#/parts');
    expect(href({ name: 'parts', jobId: 'a b' })).toBe('#/job/a%20b/parts');
  });
});

describe('order reminder', () => {
  it('labels the time and days', () => {
    expect(timeLabel('16:30')).toBe('4:30 PM');
    expect(timeLabel('09:05', true)).toBe('9:05');
    expect(timeLabel('00:15')).toBe('12:15 AM');
    expect(daysLabel([5, 1, 2, 3, 4])).toBe('Weekdays');
    expect(daysLabel([0, 1, 2, 3, 4, 5, 6])).toBe('Every day');
    expect(daysLabel([6, 1])).toBe('Mon Sat');
  });

  it('writes a repeating calendar alert at the phone’s own time', () => {
    const ics = reminderIcs({ time: '16:30', days: [1, 2, 3, 4, 5] }, 'https://example.com/app/#/parts', new Date(2026, 10, 30, 9, 0));
    const lines = ics.split('\r\n');
    expect(lines[0]).toBe('BEGIN:VCALENDAR');
    expect(lines).toContain('DTSTART:20261130T163000');
    expect(lines).toContain('DTEND:20261130T164000');
    expect(lines).toContain('RRULE:FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR');
    expect(lines).toContain('TRIGGER:PT0M');
    expect(lines).toContain('URL:https://example.com/app/#/parts');
    expect(Math.max(...lines.map((l) => new TextEncoder().encode(l).length))).toBeLessThanOrEqual(75);
    expect(ics.replace(/\r\n /g, '')).toContain('DESCRIPTION:Anything marked Order today still not checked off? Open the parts list: https://example.com/app/#/parts');
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true);
  });
});

import { partsText as _pt } from '../src/parts/parts';
import { newPunch as _np, punchText as _pu } from '../src/parts/punch';
describe('sending a list as a text', () => {
  const now = new Date(2026, 10, 30, 16, 0);
  it('writes parts with dashes, order today first, ordered left out', () => {
    const a = newPart('Round metal junction box', { qty: 2, note: 'ceiling light', addedAt: '2026-11-30T08:00:00Z' });
    const b = newPart('Kerdi-Band', { addedAt: '2026-11-30T09:00:00Z' });
    const c = newPart('Towel bar 24″', { when: 'later' });
    const d = newPart('Durock');
    markOrdered(d);
    expect(_pt([c, b, a, d], 'Parts to order · Smith Bath', now)).toBe(
      ['Parts to order · Smith Bath · Mon, Nov 30', '', 'ORDER TODAY', '- Round metal junction box (×2) - ceiling light', '- Kerdi-Band', '', 'CAN WAIT', '- Towel bar 24″'].join('\n'),
    );
    expect(_pt([d], 'Running list', now)).toBe('Running list · Mon, Nov 30\n\nNothing left to order.');
  });
  it('writes the open punch items with where they are', () => {
    const a = _np('Caulk tub to tile', { where: 'wall 2', addedAt: '2026-11-30T08:00:00Z' });
    const b = _np('Touch up casing', { addedAt: '2026-11-30T09:00:00Z' });
    const c = _np('Grout haze', { done: { at: '2026-11-30T10:00:00Z' } });
    expect(_pu([b, c, a], 'Punch list · Smith Bath', now)).toBe('Punch list · Smith Bath · Mon, Nov 30\n\n- Caulk tub to tile - wall 2\n- Touch up casing');
    expect(_pu([c], 'Punch list', now)).toBe('Punch list · Mon, Nov 30\n\nNothing open.');
  });
});
