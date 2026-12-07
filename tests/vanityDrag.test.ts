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
    expect(vDragTo(D, R, 'mirror', vGrip(R, 'mirror'), -6.2, 0, 'x')).toBe(true);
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
    vDragTo(D, R, 'light', vGrip(R, 'light'), 0, 4, 'y');
    const R2 = solve(D);
    expect(R2.lights[0]!.box).toBe(R.lights[0]!.box + 4);
    // Moving the mirror now leaves the light where it is.
    unlink(D, R2, 'mirror');
    vDragTo(D, solve(D), 'mirror', vGrip(solve(D), 'mirror'), 8, 0, 'x');
    expect(solve(D).lights[0]!.c).toBe(R2.lights[0]!.c);
  });

  it('the vanity outlet unlinks from the side of the mirror and moves both ways', () => {
    const D = base();
    let R = solve(D);
    expect(linkedTo(D, R, 'outlet')).not.toBeNull();
    unlink(D, R, 'outlet');
    R = solve(D);
    vDragTo(D, R, 'outlet', vGrip(R, 'outlet'), 0, 6, 'y');
    expect(solve(D).rec!.aff).toBe(R.rec!.aff + 6);
    expect(solve(D).rec!.x).toBe(R.rec!.x);
  });

  it('the wall outlet is free from the start, kept on the wall', () => {
    const D = base();
    const R = solve(D);
    vDragTo(D, R, 'wallout', vGrip(R, 'wallout'), 999, -999, 'xy');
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
    vDragTo(D, R, 'mirror', vGrip(R, 'mirror'), -100, 0, 'x');
    expect(solve(D).mirs[0]!.x).toBe(0);
  });
});
