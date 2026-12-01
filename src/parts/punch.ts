/**
 * A job's punch list (owner, Nov 30, 2026): things to fix or finish, jotted
 * down as they're seen. One list per job. Sharing it with everyone on the
 * project waits for accounts (Milestone 8).
 */
import { newId } from '../data/model';

export interface PunchItem {
  id: string;
  text: string;
  /** Where on the job, free text: "wall 2 by the door". */
  where: string;
  addedAt: string;
  done: { at: string } | null;
  /** When it went into the job's archive (owner, Dec 1: archive completed tasks, a master list for the project). */
  archived?: string;
}

export function newPunch(text: string, fields: Partial<Omit<PunchItem, 'id' | 'text'>> = {}): PunchItem {
  return { id: newId(), text: text.trim(), where: '', addedAt: new Date().toISOString(), done: null, ...fields };
}

/** Open (oldest first, as they were found), done (newest first), and the archive (newest first). */
export function groupPunch(items: PunchItem[]): { open: PunchItem[]; done: PunchItem[]; archived: PunchItem[] } {
  return {
    open: items.filter((i) => !i.done && !i.archived).sort((a, b) => a.addedAt.localeCompare(b.addedAt)),
    done: items.filter((i) => i.done && !i.archived).sort((a, b) => b.done!.at.localeCompare(a.done!.at)),
    archived: items.filter((i) => i.archived).sort((a, b) => b.archived!.localeCompare(a.archived!) || (b.done?.at ?? '').localeCompare(a.done?.at ?? '')),
  };
}

/** Put the done items in the archive. Returns how many. */
export function archiveDone(items: PunchItem[], at = new Date()): number {
  const g = groupPunch(items);
  for (const i of g.done) i.archived = at.toISOString();
  return g.done.length;
}

/** "3 open · 2 done", "All done", or "Nothing on it". */
export function punchLine(items: PunchItem[]): string {
  const g = groupPunch(items);
  if (!g.open.length && !g.done.length) return g.archived.length ? `All done · ${g.archived.length} archived` : 'Nothing on it';
  if (!g.open.length) return 'All done';
  return [`${g.open.length} open`, g.done.length ? `${g.done.length} done` : ''].filter(Boolean).join(' · ');
}

/** The open punch items as a text message: a dash for each, where it is after. Done items are left out. */
export function punchText(items: PunchItem[], title: string, now = new Date()): string {
  const g = groupPunch(items);
  const out = [`${title} · ${now.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}`, ''];
  if (g.open.length) out.push(...g.open.map((i) => `- ${i.text}${i.where ? ` - ${i.where}` : ''}`));
  else out.push('Nothing open.');
  return out.join('\n');
}

const day = (iso: string) => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

/** The done items as a text message, before they're archived: a dash for each, with where and the day it was done. */
export function doneText(items: PunchItem[], title: string, now = new Date()): string {
  const g = groupPunch(items);
  const out = [`${title} · done · ${now.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}`, ''];
  if (g.done.length) out.push(...g.done.map((i) => `- ${i.text}${i.where ? ` - ${i.where}` : ''} (done ${day(i.done!.at)})`));
  else out.push('Nothing done yet.');
  return out.join('\n');
}

/** The whole archive, the job's master list of finished items, oldest first. */
export function archiveText(items: PunchItem[], title: string, now = new Date()): string {
  const g = groupPunch(items);
  const out = [`${title} · archive · ${now.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`, ''];
  if (g.archived.length) out.push(...[...g.archived].reverse().map((i) => `- ${i.text}${i.where ? ` - ${i.where}` : ''}${i.done ? ` (done ${day(i.done.at)})` : ''}`));
  else out.push('Nothing archived yet.');
  return out.join('\n');
}
