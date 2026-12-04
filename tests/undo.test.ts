import { describe, expect, it, vi } from 'vitest';
import { createJob } from '../src/data/model';
import { undoStack } from '../src/lib/undo';

describe('Undo in Build', () => {
  it('undoes and redoes edits in place, a quick burst as one step', () => {
    vi.useFakeTimers();
    const doc = createJob({ name: 'A' });
    const u = undoStack(doc);
    doc.job.name = 'B';
    u.note();
    vi.advanceTimersByTime(2000);
    doc.job.name = 'C';
    u.note();
    doc.job.name = 'CD'; // typed right after: same step
    u.note();
    expect(u.undo()).toBe(true);
    expect(doc.job.name).toBe('B');
    expect(u.undo()).toBe(true);
    expect(doc.job.name).toBe('A');
    expect(u.canUndo).toBe(false);
    expect(u.redo()).toBe(true);
    expect(doc.job.name).toBe('B');
    doc.job.name = 'E';
    u.note();
    expect(u.canRedo).toBe(false);
    vi.useRealTimers();
  });
});
