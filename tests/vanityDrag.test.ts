import { describe, expect, it } from 'vitest';
import { canRelink, linkedTo, relink, unlink, vDragTo, vDragWay, vGrip, vReadout } from '../src/vanity/drag';
import { DEF, type VanityD } from '../src/vanity/settings';
import { solve } from '../src/vanity/solve';

// Owner, Dec 6: linked things need Unlink before they drag; Link again puts them back on the rule.
const base = (): VanityD => ({ ...DEF, wall: '60', qdone: '1', rec: 'R', wo: 'yes' });

describe('dragging on the vanity wall (Design)', () => {
  it('blank overrides leave the layout as the old tool had it', () => {
    const D = base();
    const R = solve(D);
    expect(R.mirs[0]!.c).toBe(R.vc);
    expect(R.lights[0]!.c).toBe(R.mirs[0]!.c);
  });

  it('the mirror starts linked to the sink and does not drag', () => {
    const D = base();
    const R = solve(D);
    expect(linkedTo(D, R, 'mirror')).toBe('the sink');
    expect(vDragWay(D, R, 'mirror')).toBeNull();
    expect(vDragWay(D, R, 'wallout')).toBe('xy');
  });

  it('Unlink keeps it where it is; then it drags; Link again centers it on the sink', () => {
    const D = base();
    let R = solve(D);
    const before = { ...R.mirs[0]! };
    unlink(D, R, 'mirror');
    R = solve(D);
    expect(R.mirs[0]!.c).toBe(before.c);
    expect(R.mirs[0]!.b).toBe(before.b);
    expect(vDragWay(D, R, 'mirror')).toBe('xy');
    expect(vDragTo(D, R, 'mirror', vGrip(D, R, 'mirror'), -6.2, 0, 'x')).toBe(true);
    R = solve(D);
    expect(R.mirs[0]!.c).toBe(before.c - 6);
    expect(R.mirs[0]!.b).toBe(before.b);
    // The light bar stays linked: it follows the mirror.
    expect(R.lights[0]!.c).toBe(before.c - 6);
    expect(vReadout(D, R, 'mirror', 'x')).toContain('from the left corner');
    expect(canRelink(D, R, 'mirror')).toBe(true);
    relink(D, 'mirror');
    R = solve(D);
    expect(R.mirs[0]!.c).toBe(R.vc);
  });

  it('a mirror dragged near the sink snaps to its centerline', () => {
    const D = base();
    let R = solve(D);
    unlink(D, R, 'mirror');
    R = solve(D);
    vDragTo(D, R, 'mirror', { x: R.vc - 5, y: R.mirs[0]!.b }, 4.4, 0, 'x');
    expect(solve(D).mirs[0]!.c).toBe(R.vc);
  });

  it('an unlinked light bar holds its own place and height', () => {
    const D = base();
    let R = solve(D);
    unlink(D, R, 'light');
    expect(D.lset).toBe('aff');
    R = solve(D);
    vDragTo(D, R, 'light', vGrip(D, R, 'light'), 0, 4, 'y');
    const R2 = solve(D);
    expect(R2.lights[0]!.box).toBe(R.lights[0]!.box + 4);
    // Moving the mirror now leaves the light where it is.
    unlink(D, R2, 'mirror');
    vDragTo(D, solve(D), 'mirror', vGrip(D, solve(D), 'mirror'), 8, 0, 'x');
    expect(solve(D).lights[0]!.c).toBe(R2.lights[0]!.c);
  });

  it('the vanity outlet unlinks from the side of the mirror and moves both ways', () => {
    const D = base();
    let R = solve(D);
    expect(linkedTo(D, R, 'outlet')).not.toBeNull();
    unlink(D, R, 'outlet');
    R = solve(D);
    vDragTo(D, R, 'outlet', vGrip(D, R, 'outlet'), 0, 6, 'y');
    expect(solve(D).rec!.aff).toBe(R.rec!.aff + 6);
    expect(solve(D).rec!.x).toBe(R.rec!.x);
  });

  it('the wall outlet is free from the start, kept on the wall', () => {
    const D = base();
    const R = solve(D);
    vDragTo(D, R, 'wallout', vGrip(D, R, 'wallout'), 999, -999, 'xy');
    expect(solve(D).outs.find((o) => o.key === 'wo')).toMatchObject({ x: 60, aff: 0 });
    expect(canRelink(D, R, 'wallout')).toBe(false);
  });
});

describe('kept on the wall', () => {
  it('a mirror stops with its edge at the corner', () => {
    const D = base();
    let R = solve(D);
    unlink(D, R, 'mirror');
    R = solve(D);
    vDragTo(D, R, 'mirror', vGrip(D, R, 'mirror'), -100, 0, 'x');
    expect(solve(D).mirs[0]!.x).toBe(0);
  });
});

describe('floor-plan things and rough-in on Design (Dec 7)', () => {
  it('the vanity slides side to side only once unlocked; the mirror follows', () => {
    const D = base();
    let R = solve(D);
    expect(vDragWay(D, R, 'vanity')).toBeNull();
    expect(vDragWay(D, R, 'vanity', true)).toBe('x');
    vDragTo(D, R, 'vanity', vGrip(D, R, 'vanity'), -4.2, 0, 'x');
    const R2 = solve(D);
    expect(R2.x0).toBe(R.x0 - 4);
    expect(R2.mirs[0]!.c).toBe(R2.vc);
    vDragTo(D, R2, 'vanity', vGrip(D, R2, 'vanity'), -999, 0, 'x');
    expect(solve(D).x0).toBe(0);
    expect(vReadout(D, solve(D), 'vanity', 'x')).toContain('left end 0″');
  });

  it('the toilet slides by its centerline once unlocked', () => {
    const D: VanityD = { ...base(), wc: 'left', wcx: '48' };
    const R = solve(D);
    expect(vDragWay(D, R, 'toilet')).toBeNull();
    vDragTo(D, R, 'toilet', vGrip(D, R, 'toilet'), 2, 0, 'x');
    expect(solve(D).tc).toBe(50);
  });

  it('supplies go up and down only; a new drain too; the kept drain both ways', () => {
    const D = base();
    let R = solve(D);
    expect(vDragWay(D, R, 'supply')).toBe('y');
    vDragTo(D, R, 'supply', vGrip(D, R, 'supply'), 0, 2, 'y');
    expect(D.sup).toBe('24');
    D.plumb = 'move';
    expect(vDragWay(D, solve(D), 'drain')).toBe('y');
    D.plumb = 'keep';
    D.exdx = '20';
    R = solve(D);
    expect(vDragWay(D, R, 'drain')).toBe('xy');
    D._plan = 'exdx';
    expect(vDragWay(D, R, 'drain')).toBe('y');
    expect(vDragWay(D, R, 'drain', true)).toBe('xy');
    vDragTo(D, R, 'drain', vGrip(D, R, 'drain'), 3, 0, 'x');
    expect(D.exdx).toBe('23');
  });

  it('the existing light box: locked when measured on the floor plan', () => {
    const D: VanityD = { ...base(), lbkeep: 'keep', lbx: '30', lbh: '80', _plan: 'lbx,lbh' };
    const R = solve(D);
    expect(vDragWay(D, R, 'lightbox')).toBeNull();
    expect(vDragWay(D, R, 'lightbox', true)).toBe('xy');
    vDragTo(D, R, 'lightbox', vGrip(D, R, 'lightbox'), 0, -2, 'y');
    expect(D.lbh).toBe('78');
  });
});

describe('sconces (Dec 7)', () => {
  const sc = (): VanityD => ({ ...base(), lt: 'sconce' });
  it('start linked to the mirror; Unlink keeps their height', () => {
    const D = sc();
    let R = solve(D);
    expect(linkedTo(D, R, 'sconce')).toBe('the mirror');
    expect(vDragWay(D, R, 'sconceL')).toBeNull();
    const box = R.sconces[0]!.box;
    unlink(D, R, 'sconce');
    R = solve(D);
    expect(R.sconces[0]!.box).toBe(box);
    expect(vDragWay(D, R, 'sconceL')).toBe('xy');
  });

  it('either one moves both: up and down, and out from the mirror the same both sides', () => {
    const D = sc();
    let R = solve(D);
    unlink(D, R, 'sconce');
    R = solve(D);
    vDragTo(D, R, 'sconceL', vGrip(D, R, 'sconceL'), 0, 3, 'y');
    let R2 = solve(D);
    expect(R2.sconces.map((s) => s.box)).toEqual([R.sconces[0]!.box + 3, R.sconces[1]!.box + 3]);
    // The left one dragged left 2″: both 2″ farther from the mirror.
    vDragTo(D, R2, 'sconceL', vGrip(D, R2, 'sconceL'), -2, 0, 'x');
    const R3 = solve(D);
    expect(R3.sconces[0]!.c).toBe(R2.sconces[0]!.c - 2);
    expect(R3.sconces[1]!.c).toBe(R2.sconces[1]!.c + 2);
    expect(vReadout(D, R3, 'sconceL', 'x')).toBe('Sconces: 6″ off the mirror, each side');
    // Pulled in past the mirror's edge: stops at no gap. Way out: stops at the wall.
    vDragTo(D, R3, 'sconce', vGrip(D, R3, 'sconce'), -99, 0, 'x');
    expect(D.sgap).toBe('0');
    R2 = solve(D);
    vDragTo(D, R2, 'sconce', vGrip(D, R2, 'sconce'), 99, 0, 'x');
    const R4 = solve(D);
    expect(R4.sconces[0]!.x).toBeGreaterThanOrEqual(-0.5);
    expect(R4.sconces[1]!.x + R4.sconces[1]!.w).toBeLessThanOrEqual(60.5);
    relink(D, 'sconce');
    expect(D.saff).toBe('');
  });
});

describe('sconces dragged in many small moves', () => {
  it('end where one move would put them, kept on the wall', () => {
    const D: VanityD = { ...base(), lt: 'sconce' };
    unlink(D, solve(D), 'sconce');
    const R = solve(D);
    const g = vGrip(D, R, 'sconceL');
    for (let dx = -1; dx >= -40; dx--) vDragTo(D, R, 'sconceL', g, dx, 0, 'x');
    const R2 = solve(D);
    expect(R2.sconces[0]!.x).toBeGreaterThanOrEqual(0);
    expect(R2.sconces[0]!.x).toBeLessThan(0.5);
  });
});
