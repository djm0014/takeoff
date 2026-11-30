/**
 * Quick add from the shortcuts menu (owner, Nov 30, 2026). Typed in the menu,
 * then handed to the list's own screen, which adds it as it opens. Going
 * through the screen (not writing the job here) means the screen you were on
 * saves first, so its copy of the job never writes over the new item.
 */
import type { When } from './parts';

export type QuickKind = 'parts' | 'punch' | 'running';

export interface QuickItem {
  kind: QuickKind;
  jobId?: string;
  text: string;
  when?: When;
  where?: string;
  /** The screen it was typed on, for Go back. */
  from?: string;
}

let pending: QuickItem | null = null;

export function setQuick(item: QuickItem): void {
  pending = item;
}

/** The item waiting for this list, once. */
export function takeQuick(kind: QuickKind, jobId?: string): QuickItem | null {
  const p = pending;
  if (!p || p.kind !== kind || (p.jobId ?? null) !== (jobId ?? null)) return null;
  pending = null;
  return p;
}
