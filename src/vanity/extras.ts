/**
 * What the vanity builder adds to its wall, for the other drawings (owner, Dec 19: "anything that is added in vanity
 * builder mode should also be viewable in an elevation and section if it is applicable"). The vanity wall's own
 * drawing has them already; elevations and sections draw from the floor plan's items, so they get them here: the
 * vanity's look (sink type, sinks, faucets) kept on the plan's vanity, and the mirror or medicine cabinet, light bar,
 * sconces and built-in cabinet as items drawn from the object library.
 */
import type { Item, JobDoc, Wall } from '../data/model';
import { readVanity, vanityItemOf } from './bind';
import { vanityProps } from './draw';
import { solve, vOf } from './solve';

/** The plan's vanity keeps the vanity builder's look; older jobs get it filled in from their vanity layout. */
export function syncVanityLooks(doc: JobDoc): void {
  for (const wall of doc.walls) {
    if (!wall.vanity) continue;
    const v = vanityItemOf(doc, wall.id);
    if (!v || v.props.sink !== undefined) continue;
    try {
      const D = readVanity(doc, wall.id);
      Object.assign(v.props, vanityProps(D, solve(D)));
    } catch {
      /* a vanity wall that can't be worked out yet keeps the plain vanity */
    }
  }
}

/** The vanity builder's things on a wall that aren't on the floor plan, as items (new, in the design). */
export function vanityExtras(doc: JobDoc, wall: Wall): Item[] {
  if (!vanityItemOf(doc, wall.id)) return [];
  try {
    const D = readVanity(doc, wall.id);
    const R = solve(D);
    const out: Item[] = [];
    const item = (type: string, part: Partial<Item>): Item => ({ id: `vx-${type}-${out.length}`, type, wallId: wall.id, status: 'new', position: 0, width: 0, depth: 1, props: {}, ...part }) as unknown as Item;
    // A mirror or cabinet already placed on the plan's wall is drawn with it.
    const onPlan = doc.items.some((i) => i.wallId === wall.id && i.status !== 'remove' && (i.type === 'mirror' || i.type === 'medicine-cabinet'));
    if (!onPlan && D.mir !== 'none') {
      const cab = D.mir === 'surf' || D.mir === 'rec';
      const depth = D.mir === 'surf' ? vOf(D, 'mcd') : D.mir === 'rec' ? 0.75 : 1;
      for (const m of R.mirs) out.push(item(cab ? 'medicine-cabinet' : 'mirror', { position: m.x, width: m.w, elevation: m.b, height: m.t - m.b, depth, props: cab ? { mount: D.mir === 'surf' ? 'surface' : 'recessed' } : {} }));
    }
    for (const l of R.lights) out.push(item('vanity-light', { position: l.x, width: l.w, elevation: l.b, height: l.h, depth: vOf(D, 'ldp') || 5 }));
    for (const c of R.sconces) out.push(item('sconce', { position: c.x, width: c.w, elevation: c.b, height: c.h, depth: vOf(D, 'sdp') || 7 }));
    if (R.cab) out.push(item('storage-cabinet', { position: R.cab.x, width: R.cab.w, elevation: R.cab.b, height: R.cab.t - R.cab.b, depth: R.cab.face === 'front' ? vOf(D, 'cabd') || 18 : R.cab.carc || 18, props: { drawers: R.cab.n } }));
    return out;
  } catch {
    return [];
  }
}
