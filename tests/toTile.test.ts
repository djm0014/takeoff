import { describe, expect, it } from 'vitest';
import type { Wall } from '../src/data/model';
import { setTape, setToTile, tapeLength } from '../src/plan/toTile';

const wall = (length: number): Wall => ({ id: 'w', roomId: 'r', number: 4, length, turn: 90, studSize: '2x4', finishThickness: 0.5, open: false, firstStud: null, tileHeight: null, tileLayout: null });

describe('measured to tile', () => {
  it('takes the thickness from Bath settings (1/2″ to start)', () => {
    const w = wall(58);
    setToTile(w, 2);
    expect(w.toTile).toEqual({ ends: 2, each: 0.5 });
    expect(w.length).toBe(59);
  });
  it('adds the tile at both ends to the tape', () => {
    const w = wall(0);
    setToTile(w, 2, 1 / 2);
    setTape(w, 58);
    expect(w.length).toBe(59);
    expect(tapeLength(w)).toBe(58);
  });
  it('keeps the tape when the ends or thickness change', () => {
    const w = wall(58);
    setToTile(w, 2, 1 / 2);
    expect(w.length).toBe(59);
    setToTile(w, 1, 1 / 2);
    expect(w.length).toBe(58.5);
    setToTile(w, 1, 3 / 4);
    expect(w.length).toBe(58.75);
    setToTile(w, 0);
    expect(w.length).toBe(58);
    expect(w.toTile).toBeUndefined();
  });
});
