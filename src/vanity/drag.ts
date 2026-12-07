/**
 * Dragging the vanity wall's own things on Design, in Build (owner, Dec 6): "the linked items come unlinked when
 * dragging. if they are linked to start, there should be an 'unlink' button to acknowledge that your linked system is
 * now unlinked. it should retain the ability to auto center and link with other vanity objects like it is currently."
 *
 * Linked to start: the mirror (centered on the sink), the light bar (on the mirror), the vanity outlet (beside the
 * mirror and lights), the bidet outlet (12″ past the toilet) and the storage cabinet (15″ past the toilet). They drag
 * once Unlink is tapped in their sheet; Link again puts them back on the rule. The wall outlet is free from the start.
 * Unlinking writes where it is now as numbers, so nothing moves until it's dragged.
 *
 * Same feel as the other wall views (`plan/wallDrag.ts`): 1/2″ steps, one direction per drag, snaps to the middle
 * of the wall, the vanity's centerline and the mirror's within 1″.
 */
import { formatInches } from '../lib/inches';
import type { DragWay, Grip } from '../plan/wallDrag';
import type { VanityD } from './settings';
import { optOf, type VanityResult } from './solve';

export type VKey = 'mirror' | 'light' | 'outlet' | 'bidet' | 'wallout' | 'cab';
const KEYS: string[] = ['mirror', 'light', 'outlet', 'bidet', 'wallout', 'cab'];
export const isVKey = (k: string | null): k is VKey => !!k && KEYS.includes(k);

const fmtN = (v: number) => formatInches(Math.round(v * 16) / 16, { mark: false });
const f = (v: number) => formatInches(Math.round(v * 16) / 16);
const STEP = 0.5;
const snap = (v: number) => Math.round(v / STEP) * STEP;

/** Is it on the drawing as one thing that can be dragged? (Two mirrors or two bars, one per sink, stay on the rule.) */
function present(D: VanityD, R: VanityResult, k: VKey): boolean {
  if (k === 'mirror') return R.mirs.length === 1;
  if (k === 'light') return D.lt === 'bar' && R.lights.length === 1;
  if (k === 'outlet') return !!R.rec;
  if (k === 'bidet') return R.outs.some((o) => o.key === 'bid');
  if (k === 'wallout') return R.outs.some((o) => o.key === 'wo');
  return !!R.cab;
}

/** What it's linked to, or null when it's free (never linked, or unlinked). */
export function linkedTo(D: VanityD, R: VanityResult, k: VKey): string | null {
  const blank = (key: string) => optOf(D, key) === null;
  if (k === 'mirror') return blank('mx') ? (R.n === 2 ? 'the middle of the vanity' : 'the sink') : null;
  if (k === 'light') return blank('lx') || D.lset !== 'aff' ? 'the mirror' : null;
  if (k === 'outlet') return blank('recx') ? 'the side of the mirror and lights' : null;
  if (k === 'bidet') return blank('bidx') && R.wc && R.tc !== null ? 'the toilet' : null;
  if (k === 'cab') return blank('cabx') && R.wc && R.tc !== null ? 'the toilet' : null;
  return null;
}

/** How it drags now: both ways when free, not at all while linked or when there are two of it. */
export function vDragWay(D: VanityD, R: VanityResult, k: VKey): DragWay {
  return present(D, R, k) && !linkedTo(D, R, k) ? 'xy' : null;
}

/** Where it is: x along the wall (center; the cabinet's left edge), y AFF (mirror and cabinet: bottom; light: box). */
export function vGrip(R: VanityResult, k: VKey): Grip {
  if (k === 'mirror') return { x: R.mirs[0]!.c, y: R.mirs[0]!.b };
  if (k === 'light') return { x: R.lights[0]!.c, y: R.lights[0]!.box };
  if (k === 'outlet') return { x: R.rec!.x, y: R.rec!.aff };
  if (k === 'cab') return { x: R.cab!.x, y: R.cab!.b };
  const o = R.outs.find((x) => x.key === (k === 'bidet' ? 'bid' : 'wo'))!;
  return { x: o.x, y: o.aff };
}

/** Unlink: write where it is now, so it stays put until dragged or typed. */
export function unlink(D: VanityD, R: VanityResult, k: VKey): void {
  if (!present(D, R, k)) return;
  const g = vGrip(R, k);
  if (k === 'mirror') {
    D.mx = fmtN(g.x);
    D.place = 'bot';
    D.mb = fmtN(g.y);
  } else if (k === 'light') {
    D.lx = fmtN(g.x);
    D.lset = 'aff';
    D.laff = fmtN(g.y);
  } else if (k === 'outlet') D.recx = fmtN(g.x);
  else if (k === 'bidet') D.bidx = fmtN(g.x);
  else if (k === 'cab') D.cabx = fmtN(g.x);
}

/** Link again: back on the rule (centered on the sink, over the mirror, beside them, past the toilet). */
export function relink(D: VanityD, k: VKey): void {
  if (k === 'mirror') D.mx = '';
  if (k === 'light') {
    D.lx = '';
    D.lset = 'gap';
  }
  if (k === 'outlet') D.recx = '';
  if (k === 'bidet') D.bidx = '';
  if (k === 'cab') D.cabx = '';
}

/** Can Link again do anything? (Free from the start: no.) */
export function canRelink(D: VanityD, R: VanityResult, k: VKey): boolean {
  if (k === 'wallout') return false;
  if ((k === 'bidet' || k === 'cab') && !(R.wc && R.tc !== null)) return false;
  return present(D, R, k) && !linkedTo(D, R, k);
}

/**
 * Move it by (dx along the wall, dy up) from `from`, where the drag started (R is the layout at the start). Writes the
 * settings; returns true when they changed.
 */
export function vDragTo(D: VanityD, R: VanityResult, k: VKey, from: Grip, dx: number, dy: number, way: DragWay): boolean {
  if (!way) return false;
  const before = JSON.stringify(D);
  const W = R.Wd;
  if (way !== 'y') {
    let x = snap(from.x + dx);
    if (k === 'cab') {
      const w = R.cab!.w;
      if (Math.abs(x + w / 2 - W / 2) <= 1) x = W / 2 - w / 2;
      D.cabx = fmtN(Math.min(Math.max(x, 0), Math.max(0, W - w)));
    } else {
      // Snaps: the middle of the wall, the vanity's centerline, and the mirror's for the light and outlet.
      const lines = [W / 2, R.vc, ...(k !== 'mirror' && R.mirs.length === 1 ? [R.mirs[0]!.c] : [])];
      const near = lines.find((c) => Math.abs(x - c) <= 1);
      if (near !== undefined) x = near;
      // Kept on the wall: the whole mirror or bar, an outlet's center.
      const half = k === 'mirror' ? R.mirs[0]!.w / 2 : k === 'light' ? R.lights[0]!.w / 2 : 0;
      x = Math.min(Math.max(x, half), Math.max(half, W - half));
      const key = { mirror: 'mx', light: 'lx', outlet: 'recx', bidet: 'bidx', wallout: 'wox' }[k];
      D[key] = fmtN(x);
    }
  }
  if (way !== 'x') {
    const y = Math.min(Math.max(snap(from.y + dy), 0), R.H);
    if (k === 'mirror') {
      D.place = 'bot';
      D.mb = fmtN(y);
    } else if (k === 'light') {
      D.lset = 'aff';
      D.laff = fmtN(y);
    } else D[{ outlet: 'rech', bidet: 'bidh', wallout: 'woh', cab: 'cabb' }[k]] = fmtN(y);
  }
  return JSON.stringify(D) !== before;
}

const NAMES: Record<VKey, string> = { mirror: 'Mirror', light: 'Light box', outlet: 'Vanity outlet', bidet: 'Bidet outlet', wallout: 'Wall outlet', cab: 'Storage cabinet' };

/** The numbers shown while dragging (from the layout after the move): with a direction picked, just that one. */
export function vReadout(D: VanityD, R: VanityResult, k: VKey, way: DragWay): string {
  if (!present(D, R, k)) return '';
  const g = vGrip(R, k);
  const name = k === 'mirror' && D.mir !== 'mirror' ? 'Medicine cabinet' : NAMES[k];
  const xs = k === 'cab' ? `left edge ${f(g.x)} from the left corner` : `℄ ${f(g.x)} from the left corner`;
  const ys = `${k === 'mirror' || k === 'cab' ? 'bottom ' : ''}${f(g.y)} AFF`;
  if (way === 'x') return `${name}: ${xs}`;
  if (way === 'y') return `${name}: ${ys}`;
  return `${name}: ${xs} · ${ys}`;
}

/** A dashed guide through it along the direction it's moving (SVG; y = H − AFF). */
export function vGuide(D: VanityD, R: VanityResult, k: VKey, way: DragWay): string {
  if ((way !== 'x' && way !== 'y') || !present(D, R, k)) return '';
  const g = vGrip(R, k);
  const x = k === 'cab' ? g.x + R.cab!.w / 2 : g.x;
  if (way === 'y') return `<line class="drag-guide" x1="${x}" y1="0" x2="${x}" y2="${R.H}"/>`;
  const y = R.H - g.y;
  return `<line class="drag-guide" x1="0" y1="${y}" x2="${R.Wd}" y2="${y}"/>`;
}
