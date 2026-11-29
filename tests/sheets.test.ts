import { describe, expect, it } from 'vitest';
import data from './fixtures/sheet-scenarios.json';
import { compute, oldTool } from '../src/takeoff/sheets';

describe('sheet goods layout matches the old calculator', () => {
  for (const sc of data.screens) {
    it(`screen: ${sc.name}`, () => {
      const L = sc.lenFt * 12 + sc.lenIn;
      const W = sc.widFt * 12 + sc.widIn;
      const got = oldTool(L, W, parseFloat(sc.spacing), parseFloat(sc.sheet), sc.dir === 'length');
      const exp = sc.expected!;
      expect([got.sheets, got.waste, got.area, got.rows, got.stamp, got.notes]).toEqual([exp.sheets, exp.waste, exp.area, exp.rows, exp.stamp, exp.notes]);
      if (got.pieces !== undefined) expect(got.pieces).toBe(exp.pieces);
    });
  }
  for (const c of data.computes) {
    it(`compute: ${c.name}`, () => {
      expect(compute(c.x, c.y, c.s, c.L, c.W)).toEqual(c.expected);
    });
  }
});
