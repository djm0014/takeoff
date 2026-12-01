import { describe, expect, it } from 'vitest';
import { groupPunch, newPunch, punchLine } from '../src/parts/punch';
import { setQuick, takeQuick } from '../src/parts/quick';
import { href, parseRoute } from '../src/router';

describe('punch list', () => {
  it('groups open and done', () => {
    const a = newPunch(' Caulk tub to tile ', { where: 'wall 2', addedAt: '2026-11-30T10:00:00Z' });
    const b = newPunch('Touch up casing', { addedAt: '2026-11-30T09:00:00Z' });
    const c = newPunch('Grout haze', { done: { at: '2026-11-30T11:00:00Z' } });
    expect(a.text).toBe('Caulk tub to tile');
    const g = groupPunch([a, b, c]);
    expect(g.open.map((i) => i.text)).toEqual(['Touch up casing', 'Caulk tub to tile']);
    expect(g.done.map((i) => i.text)).toEqual(['Grout haze']);
    expect(punchLine([a, b, c])).toBe('2 open · 1 done');
    expect(punchLine([c])).toBe('All done');
    expect(punchLine([])).toBe('Nothing on it');
  });

  it('routes to a job’s punch list', () => {
    expect(parseRoute('#/job/abc/punch')).toEqual({ name: 'punch', jobId: 'abc' });
    expect(href({ name: 'punch', jobId: 'a b' })).toBe('#/job/a%20b/punch');
  });

  it('hands a quick add to its own list once', () => {
    setQuick({ kind: 'punch', jobId: 'j1', text: 'Fix the shim' });
    expect(takeQuick('parts', 'j1')).toBeNull();
    expect(takeQuick('punch', 'j2')).toBeNull();
    expect(takeQuick('punch', 'j1')?.text).toBe('Fix the shim');
    expect(takeQuick('punch', 'j1')).toBeNull();
    setQuick({ kind: 'running', text: 'Blades' });
    expect(takeQuick('running', undefined)?.text).toBe('Blades');
  });
});

import { archiveDone, archiveText, doneText } from '../src/parts/punch';
describe('punch list archive (owner, Dec 1)', () => {
  const now = new Date(2026, 11, 1, 16, 0);
  it('sends the done items, then archives them off the list', () => {
    const a = newPunch('Caulk tub to tile', { where: 'wall 2', done: { at: new Date(2026, 11, 1, 9).toISOString() } });
    const b = newPunch('Touch up casing');
    const items = [a, b];
    expect(doneText(items, 'Punch list · Smith Bath', now)).toBe('Punch list · Smith Bath · done · Tue, Dec 1\n\n- Caulk tub to tile - wall 2 (done Dec 1)');
    expect(archiveDone(items, now)).toBe(1);
    const g = groupPunch(items);
    expect(g.done).toEqual([]);
    expect(g.open.map((i) => i.text)).toEqual(['Touch up casing']);
    expect(g.archived.map((i) => i.text)).toEqual(['Caulk tub to tile']);
    expect(punchLine(items)).toBe('1 open');
    expect(archiveText(items, 'Punch list · Smith Bath', now)).toBe('Punch list · Smith Bath · archive · Dec 1, 2026\n\n- Caulk tub to tile - wall 2 (done Dec 1)');
    b.done = { at: now.toISOString() };
    archiveDone(items, now);
    expect(punchLine(items)).toBe('All done · 2 archived');
  });
});
