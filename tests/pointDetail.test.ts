import { describe, expect, it } from 'vitest';
import { newPoint } from '../src/plan/points';
import { hasDetails, isDetailed, pointWords, setDetail, setDetailed } from '../src/plan/pointDetail';

const pt = (kind: Parameters<typeof newPoint>[0], picks: Record<string, string> = {}, detailed = true) => {
  const p = newPoint(kind, 'w', 'new', 10, 42);
  setDetailed(p, detailed);
  for (const [k, v] of Object.entries(picks)) setDetail(p, k, v);
  return p;
};

describe('simple or detailed points (owner, Dec 9)', () => {
  it('simple is just the name, whatever was picked', () => {
    expect(pointWords(pt('outlet', { gangs: '2', type: 'gfci' }, false))).toBe('Outlet');
  });
  it('detailed reads in trade words', () => {
    expect(pointWords(pt('outlet', { gangs: '2', type: 'gfci' }))).toBe('2-gang GFCI outlet');
    expect(pointWords(pt('outlet', { gangs: '1', type: 'standard' }))).toBe('1-gang outlet');
    expect(pointWords(pt('switch', { gangs: '2', type: 'rocker' }))).toBe('2-gang rocker switch');
    expect(pointWords(pt('switch', { type: 'timer' }))).toBe('Fan timer');
    expect(pointWords(pt('light', { shape: 'round', feeds: 'vanity' }))).toBe('Round light box · vanity light');
    expect(pointWords(pt('sinkHot', { size: '1/2', material: 'pex' }))).toBe('Sink hot supply · 1/2″ PEX');
    expect(pointWords(pt('tubDrain', { size: '1 1/2' }))).toBe('Tub drain · 1 1/2″');
    expect(pointWords(pt('fan', { cfm: '80', duct: '4' }))).toBe('Exhaust fan · 80 CFM · 4″ duct');
  });
  it('a valve is just a valve', () => {
    const v = pt('valve');
    expect(hasDetails(v)).toBe(false);
    expect(isDetailed(v)).toBe(false);
    expect(pointWords(v)).toBe('Valve');
  });
  it('clearing a pick', () => {
    const p = pt('outlet', { gangs: '2' });
    setDetail(p, 'gangs', null);
    expect(pointWords(p)).toBe('Outlet');
  });
});
