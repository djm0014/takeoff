import { describe, expect, it } from 'vitest';
import { backupAge, backupDue, backupFileName, phoneToRestore, planRestore, readRestorable, toBackup } from '../src/data/backup';
import { toJobFile } from '../src/data/jobfile';
import { createJob } from '../src/data/model';

const job = (name: string, updatedAt: string) => {
  const d = createJob({ name });
  d.job.updatedAt = updatedAt;
  return d;
};

describe('backup', () => {
  it('reads back every job and the phone settings', () => {
    const a = job('Smith', '2026-12-01T00:00:00Z');
    const b = job('Hall', '2026-12-02T00:00:00Z');
    const got = readRestorable(toBackup([a, b], { bathSettings: '{"tileEach":0.625}', junk: 'x' }));
    expect(got.backup).toBe(true);
    expect(got.jobs.map((j) => j.job.name)).toEqual(['Smith', 'Hall']);
    expect(got.phone).toEqual({ bathSettings: '{"tileEach":0.625}' });
  });

  it('also reads a single job file', () => {
    const got = readRestorable(toJobFile(job('Smith', '2026-12-01T00:00:00Z')));
    expect(got.backup).toBe(false);
    expect(got.jobs).toHaveLength(1);
  });

  it('turns away other files', () => {
    expect(() => readRestorable('{"kind":"other"}')).toThrow(/not a DraftThat/);
    expect(() => readRestorable('nope')).toThrow(/not a DraftThat/);
  });

  it('adds new jobs, the newer copy wins', () => {
    const a = job('A', '2026-12-05T00:00:00Z');
    const b = job('B', '2026-12-05T00:00:00Z');
    const c = job('C', '2026-12-05T00:00:00Z');
    const onPhone = new Map([
      [b.job.id, '2026-12-01T00:00:00Z'],
      [c.job.id, '2026-12-09T00:00:00Z'],
    ]);
    expect(planRestore([a, b, c], onPhone).map((p) => p.step)).toEqual(['add', 'replace', 'keep']);
  });

  it('puts settings back only where the phone has none', () => {
    expect(phoneToRestore({ paper: 'p', titleBlock: 't' }, (k) => k === 'paper')).toEqual({ titleBlock: 't' });
  });

  it('is due with jobs and no backup in a week', () => {
    const now = new Date('2026-12-13T12:00:00');
    expect(backupDue(0, null, now)).toBe(false);
    expect(backupDue(2, null, now)).toBe(true);
    expect(backupDue(2, new Date('2026-12-10T12:00:00').toISOString(), now)).toBe(false);
    expect(backupDue(2, new Date('2026-12-05T12:00:00').toISOString(), now)).toBe(true);
    expect(backupAge(new Date('2026-12-12T09:00:00').toISOString(), now)).toBe('yesterday');
    expect(backupAge(null, now)).toBe('never');
    expect(backupFileName(now)).toBe('plumb-backup-2026-12-13.json');
  });
});
