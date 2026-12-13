/**
 * Back up all jobs and restore them (owner, Dec 13). The jobs are read ahead of the tap, because
 * iPhone opens the share sheet only straight from a tap: by the time a read from storage comes
 * back, the tap no longer counts.
 */
import {
  BACKUP_KEYS,
  backupAge,
  backupFileName,
  lastBackup,
  markBackedUp,
  phoneToRestore,
  planRestore,
  readRestorable,
  toBackup,
} from '../data/backup';
import { JobFormatError, type JobDoc } from '../data/model';
import { jobs } from '../data/storage';
import { downloadText, pickTextFile, toast } from '../lib/dom';

function phoneValues(): Record<string, string> {
  const out: Record<string, string> = {};
  try {
    for (const k of BACKUP_KEYS) {
      const v = localStorage.getItem(k);
      if (v !== null) out[k] = v;
    }
  } catch {
    /* private mode */
  }
  return out;
}

/** Every saved job, read now so a later tap can share them at once. */
export async function loadAllJobs(): Promise<JobDoc[]> {
  const store = jobs();
  const list = await store.list();
  const docs = await Promise.all(list.map((j) => store.get(j.id).catch(() => null)));
  return docs.filter((d): d is JobDoc => !!d);
}

/**
 * Make the backup file and hand it to the share sheet (Save to Files, iCloud Drive, AirDrop,
 * Mail), or download it where there's no share sheet. Call from the tap itself.
 */
export function backUpNow(docs: JobDoc[], done?: () => void): void {
  const name = backupFileName();
  const text = toBackup(docs, phoneValues());
  const n = `${docs.length} job${docs.length === 1 ? '' : 's'}`;
  const file = new File([text], name, { type: 'application/json' });
  const canShare = typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] });
  if (canShare) {
    navigator.share({ files: [file], title: name }).then(
      () => {
        markBackedUp();
        toast(`Backed up ${n}.`);
        done?.();
      },
      (err: Error) => {
        if (err?.name !== 'AbortError') toast('Couldn’t open the share sheet. Try again.', 'error');
      },
    );
    return;
  }
  downloadText(name, text);
  markBackedUp();
  toast(`Backed up ${n}: ${name}`);
  done?.();
}

/** "Last backup: today" / "No backup yet". */
export function backupLine(): string {
  const last = lastBackup();
  return last ? `Last backup: ${backupAge(last)}` : 'No backup yet';
}

/** Pick a backup or a job file and put its jobs back. Newer copies are never written over. */
export async function restoreFromFile(done?: () => void): Promise<void> {
  const text = await pickTextFile();
  if (text === null) return;
  const store = jobs();
  try {
    const got = readRestorable(text);
    const onPhone = new Map((await store.list()).map((j) => [j.id, j.updatedAt]));
    const plan = planRestore(got.jobs, onPhone);
    let added = 0;
    let replaced = 0;
    let kept = 0;
    for (const { doc, step } of plan) {
      if (step === 'keep') {
        kept++;
        continue;
      }
      await store.save(doc, { keepDate: true });
      if (step === 'add') added++;
      else replaced++;
    }
    let settings = 0;
    try {
      const put = phoneToRestore(got.phone, (k) => localStorage.getItem(k) !== null);
      for (const [k, v] of Object.entries(put)) localStorage.setItem(k, v);
      settings = Object.keys(put).length;
    } catch {
      /* private mode */
    }
    const jobsWord = (x: number) => `${x} job${x === 1 ? '' : 's'}`;
    const parts = [
      added ? `${jobsWord(added)} added` : '',
      replaced ? `${jobsWord(replaced)} updated` : '',
      kept ? `${jobsWord(kept)} already up to date on this phone` : '',
      settings ? 'settings put back' : '',
    ].filter(Boolean);
    toast(parts.length ? `${parts.join(', ')}.` : 'Nothing to restore in that file.');
    done?.();
  } catch (err) {
    toast(err instanceof JobFormatError ? err.message : 'Could not restore from that file.', 'error');
  }
}
