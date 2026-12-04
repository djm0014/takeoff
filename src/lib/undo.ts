/**
 * Undo and Redo for a screen's edits to the job (owner, Dec 4: more buttons for
 * the Build column). Each edit is noted after the screen saves; edits close
 * together (typing a number, a drag) are one step. The job is restored in place,
 * so everything holding it sees the change.
 */
import type { JobDoc } from '../data/model';

export interface Undo {
  /** Call after an edit (the autosaver's schedule does it). */
  note(): void;
  undo(): boolean;
  redo(): boolean;
  /** Start over from the job as it is now (after a screen's first draw, which may tidy the record). */
  reset(): void;
  readonly canUndo: boolean;
  readonly canRedo: boolean;
}

const MAX = 60;

export function undoStack(doc: JobDoc, opts: { quiet?: number; onChange?: () => void } = {}): Undo {
  const quiet = opts.quiet ?? 800;
  let base = JSON.stringify(doc);
  const past: string[] = [];
  const future: string[] = [];
  let last = 0;
  const put = (s: string) => {
    const d = JSON.parse(s) as JobDoc;
    for (const k of Object.keys(doc)) if (!(k in d)) delete (doc as unknown as Record<string, unknown>)[k];
    Object.assign(doc, d);
    base = s;
    last = 0;
    opts.onChange?.();
  };
  return {
    note() {
      const now = JSON.stringify(doc);
      if (now === base) return;
      const t = Date.now();
      // A burst of edits (keystrokes, a drag) undoes as one.
      if (!past.length || t - last > quiet) {
        past.push(base);
        if (past.length > MAX) past.shift();
      }
      last = t;
      base = now;
      future.length = 0;
      opts.onChange?.();
    },
    undo() {
      const s = past.pop();
      if (s === undefined) return false;
      future.push(base);
      put(s);
      return true;
    },
    redo() {
      const s = future.pop();
      if (s === undefined) return false;
      past.push(base);
      put(s);
      return true;
    },
    reset() {
      base = JSON.stringify(doc);
      past.length = 0;
      future.length = 0;
      opts.onChange?.();
    },
    get canUndo() {
      return past.length > 0;
    },
    get canRedo() {
      return future.length > 0;
    },
  };
}

/** Note every save as an edit: wraps the autosaver's schedule. */
export function noteSaves(saver: { schedule(): void }, u: Undo): void {
  const sched = saver.schedule.bind(saver);
  saver.schedule = () => {
    sched();
    u.note();
  };
}
