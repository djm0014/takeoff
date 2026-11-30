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
}

export function newPunch(text: string, fields: Partial<Omit<PunchItem, 'id' | 'text'>> = {}): PunchItem {
  return { id: newId(), text: text.trim(), where: '', addedAt: new Date().toISOString(), done: null, ...fields };
}

/** Open (oldest first, as they were found), then done (newest first). */
export function groupPunch(items: PunchItem[]): { open: PunchItem[]; done: PunchItem[] } {
  return {
    open: items.filter((i) => !i.done).sort((a, b) => a.addedAt.localeCompare(b.addedAt)),
    done: items.filter((i) => i.done).sort((a, b) => b.done!.at.localeCompare(a.done!.at)),
  };
}

/** "3 open · 2 done", "All done", or "Nothing on it". */
export function punchLine(items: PunchItem[]): string {
  const g = groupPunch(items);
  if (!items.length) return 'Nothing on it';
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
