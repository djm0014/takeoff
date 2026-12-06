/**
 * Size in landscape on the wall views (owner, Dec 6): a tall wall in a wide card can only fill the card's height,
 * so Size zooms to the wall face (ceiling to floor, the side walls in view) instead of widening the card. Tap again
 * to go back. The labels above and the dims below go off the edge while it's on; pinch and drag still work. Kept
 * for the session, so jumping views keeps it (design rule 1: switching views keeps the zoom).
 */
import type { ViewBox } from '../lib/panzoom';

const KEY = 'wallFit';
const landscapeWide = () => typeof matchMedia === 'function' && matchMedia('(orientation: landscape) and (min-width: 600px)').matches;

export function fitOn(): boolean {
  try {
    return sessionStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}

export function setFit(on: boolean): void {
  try {
    if (on) sessionStorage.setItem(KEY, '1');
    else sessionStorage.removeItem(KEY);
  } catch {
    /* lasts for this screen only */
  }
}

/** The view that just holds the wall face and its side walls; null when the drawing has no face. */
export function fitBox(svg: SVGSVGElement | null): ViewBox | null {
  const f = svg?.querySelector('.face');
  if (!f) return null;
  const W = Number(f.getAttribute('width'));
  const H = Number(f.getAttribute('height'));
  if (!(W > 0 && H > 0)) return null;
  return fitView(W, H);
}

/** The wall face W × H with a sliver round it: the side walls (fs × 0.8 wide in the shared frame) and the lines. */
export function fitView(W: number, H: number): ViewBox {
  const fs = Math.max(W, H) / 26;
  const side = fs * 0.8 + 0.5;
  return [-side, -1, W + 2 * side, H + 2];
}

/** The zoom a view opens with: what the user left it at, else the wall when Size is on in landscape. */
export function startView(svg: SVGSVGElement | null, kept: ViewBox | null): ViewBox | null {
  if (kept) return kept;
  return landscapeWide() && fitOn() ? fitBox(svg) : null;
}
