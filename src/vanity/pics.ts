/**
 * The vanity picked from pictures (owner, Dec 29–30: "vanity options showing up like the shower glass options"):
 * what it is (a vanity on the floor, a floating vanity, a wall-mounted sink, a pedestal) and the sink (undermount,
 * drop-in, vessel), each a small side view like the drawings (the vanity: its top past the front and the toe kick,
 * no faucet). The picture decides the questions that follow.
 */
import type { VanityD } from './settings';

export type VanityKind = 'floor' | 'float' | 'wall' | 'ped';
export type SinkKind = 'under' | 'dropin' | 'vessel';

export const VANITY_KINDS: [VanityKind, string][] = [
  ['floor', 'Vanity'],
  ['float', 'Floating'],
  ['wall', 'Wall sink'],
  ['ped', 'Pedestal'],
];
export const SINK_KINDS: [SinkKind, string][] = [
  ['under', 'Undermount'],
  ['dropin', 'Drop-in'],
  ['vessel', 'Vessel'],
];

/** What the vanity is. Older walls have no `kind`: a pedestal from the sink type, else a vanity on the floor. */
export function vanityKind(D: VanityD): VanityKind {
  const k = D.kind as VanityKind;
  if (k === 'float' || k === 'floor') return D.sink === 'ped' ? 'ped' : k;
  if (k === 'wall' || k === 'ped') return D.sink === 'ped' ? k : 'floor';
  return D.sink === 'ped' ? 'ped' : 'floor';
}

/**
 * Pick what it is. A wall sink and a pedestal are a basin with no cabinet (the sink type 'ped', so its width, depth
 * and rim); back to a cabinet, the sink it had.
 */
export function setVanityKind(D: VanityD, k: VanityKind): void {
  D.kind = k;
  if (k === 'wall' || k === 'ped') {
    if (D.sink !== 'ped') D.ksink = D.sink ?? 'under';
    D.sink = 'ped';
  } else if (D.sink === 'ped') D.sink = D.ksink && D.ksink !== 'ped' ? D.ksink : 'under';
}

/** Hung on the wall: no toe kick, its bottom dimensioned, blocking (the minimum) in the schedule and on Framing. */
export const hungKind = (k: VanityKind) => k === 'float' || k === 'wall';

const P = (d: string, dash = false) => `<path d="${d}"${dash ? ' stroke-dasharray="2 2"' : ''}/>`;

/** A side view of each kind, the wall at the left and the floor along the bottom. */
export function kindPic(k: VanityKind): string {
  let s = P('M4 37H50') + '<path class="vp-wall" d="M8 2V37"/>';
  if (k === 'floor') s += P('M8 10H44V13H8') + P('M41 13V31H38V37H8');
  else if (k === 'float') s += P('M8 8H44V11H8') + P('M41 11V26H8');
  else if (k === 'wall') s += P('M8 12H44Q42 24 27 24Q12 24 8 12Z') + P('M27 24V29Q27 32 23 32H8', true);
  else s += P('M8 10H44Q42 20 27 20Q12 20 8 10Z') + P('M23 20L21 37M31 20L33 37');
  return `<svg viewBox="0 0 54 40" aria-hidden="true">${s}</svg>`;
}

/** The sink in the counter, from the side. */
export function sinkPic(k: SinkKind): string {
  let s = '';
  if (k === 'under') s = P('M4 12H50') + P('M14 13V24Q27 30 40 24V13', true);
  else if (k === 'dropin') s = P('M4 12H50') + P('M11 10.5H43') + P('M14 12V22Q27 28 40 22V12');
  else s = P('M4 24H50') + P('M13 10H41Q40 23 27 23Q14 23 13 10Z');
  return `<svg viewBox="0 0 54 34" aria-hidden="true">${s}</svg>`;
}
