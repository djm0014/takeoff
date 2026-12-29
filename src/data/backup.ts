/**
 * Back up all jobs (owner, Dec 13, after losing every job when the home-screen icon was deleted):
 * one file with every job, plus the phone's own settings and the running list, saved through the
 * share sheet (Files / iCloud Drive). Restore reads it back, or a single job file. Sync (Milestone 8)
 * is the real fix; this is the safety net until then.
 */
import { fromJobFile, FILE_KIND } from './jobfile';
import { JobFormatError, migrate, type JobDoc } from './model';

export const BACKUP_KIND = 'plumb/backup';

/** Phone-only things that are work, not screen state: kept in the backup. */
export const BACKUP_KEYS = [
  'runningParts',
  'takeoffPrices',
  'titleBlock',
  'paper',
  'lineWeights',
  'bathSettings',
  'myNumbers',
  'doorSettings',
  'partsReminder',
  'tileBuilder',
  // Your defaults too (owner, Dec 29): light or dark, Simple or Detailed points.
  'bathroom-tools:theme',
  'bathroom-tools:point-detail',
] as const;

export interface BackupFile {
  kind: typeof BACKUP_KIND;
  exportedAt: string;
  jobs: JobDoc[];
  /** localStorage values by key, as stored (text). */
  phone: Record<string, string>;
}

export function toBackup(docs: JobDoc[], phone: Record<string, string>, now = new Date()): string {
  const file: BackupFile = { kind: BACKUP_KIND, exportedAt: now.toISOString(), jobs: docs, phone };
  return JSON.stringify(file);
}

export function backupFileName(now = new Date()): string {
  const d = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  return `plumb-backup-${d}.json`;
}

/** What a picked file holds: a whole backup, or one job file. */
export interface Restorable {
  jobs: JobDoc[];
  phone: Record<string, string>;
  backup: boolean;
}

export function readRestorable(text: string): Restorable {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text.replace(/^\uFEFF/, ''));
  } catch {
    throw new JobFormatError('That file is not a DraftThat backup or job file.');
  }
  const kind = (parsed as { kind?: unknown } | null)?.kind;
  if (kind === FILE_KIND) return { jobs: [fromJobFile(text)], phone: {}, backup: false };
  if (kind !== BACKUP_KIND) throw new JobFormatError('That file is not a DraftThat backup or job file.');
  const file = parsed as Partial<BackupFile>;
  const jobs: JobDoc[] = [];
  for (const raw of Array.isArray(file.jobs) ? file.jobs : []) {
    try {
      jobs.push(migrate(raw));
    } catch {
      // A job this version can't read is left out, not the whole backup.
    }
  }
  const phone: Record<string, string> = {};
  for (const k of BACKUP_KEYS) {
    const v = file.phone?.[k];
    if (typeof v === 'string') phone[k] = v;
  }
  return { jobs, phone, backup: true };
}

export type RestoreStep = 'add' | 'replace' | 'keep';

/**
 * What happens to each job in the file: new to this phone → add; on the phone already → the newer
 * copy wins (the file's replaces an older one; a newer one on the phone is kept). Nothing is asked
 * job by job, and nothing newer is ever written over.
 */
export function planRestore(incoming: JobDoc[], onPhone: Map<string, string>): { doc: JobDoc; step: RestoreStep }[] {
  return incoming.map((doc) => {
    const have = onPhone.get(doc.job.id);
    if (have === undefined) return { doc, step: 'add' };
    return { doc, step: (doc.job.updatedAt ?? '') > have ? 'replace' : 'keep' };
  });
}

/** Phone settings from a backup go back only where the phone has none (a new phone, a deleted icon). */
export function phoneToRestore(phone: Record<string, string>, has: (k: string) => boolean): Record<string, string> {
  return Object.fromEntries(Object.entries(phone).filter(([k]) => !has(k)));
}

// When the last backup was made, for the reminder on Home.
const LAST = 'lastBackup';
export const BACKUP_EVERY_DAYS = 7;

export function lastBackup(): string | null {
  try {
    return localStorage.getItem(LAST);
  } catch {
    return null;
  }
}

export function markBackedUp(now = new Date()): void {
  try {
    localStorage.setItem(LAST, now.toISOString());
  } catch {
    /* private mode */
  }
}

/** True when there are jobs and no backup in the last week. */
export function backupDue(jobCount: number, last: string | null, now = new Date()): boolean {
  if (!jobCount) return false;
  if (!last) return true;
  const t = Date.parse(last);
  return isNaN(t) || now.getTime() - t > BACKUP_EVERY_DAYS * 86400000;
}

/** "today", "yesterday", "5 days ago", "never". */
export function backupAge(last: string | null, now = new Date()): string {
  if (!last) return 'never';
  const t = Date.parse(last);
  if (isNaN(t)) return 'never';
  const day = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const n = Math.round((day(now) - day(new Date(t))) / 86400000);
  return n <= 0 ? 'today' : n === 1 ? 'yesterday' : `${n} days ago`;
}
