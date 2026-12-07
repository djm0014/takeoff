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
 * The floor plan's things (owner, Dec 7, as on Existing): the vanity and toilet slide side to side once unlocked in
 * their sheet; it's the same item, so the floor plan moves too. With MEP on, the rough-in drags: the existing light
 * box (Electrical; unlocked first when measured on the floor plan), the sink drain (Plumbing; side to side only when
 * it's the existing drain kept in place, else up and down) and the supplies (up and down, as a pair).
 *
 * Sconces (Dec 7) are a pair on one mirror, mirror images: either one moves both. Up and down sets the box height
 * (linked to start: a little above the mirror's center; Unlink first); side to side sets the gap from the mirror's
 * edge, so they stay on the mirror's centerline.
 *
 * Same feel as the other wall views (`plan/wallDrag.ts`): 1/2″ steps, one direction per drag, snaps to the middle
 * of the wall, the vanity's centerline and the mirror's within 1″.
 */
import { formatInches } from '../lib/inches';
import type { DragWay, Grip } from '../plan/wallDrag';
import type { VanityD } from './settings';
import { optOf, vOf, type VanityResult } from './solve';

/** 'sconce' is the right one of the pair, 'sconceL' the left; either moves both. */
export type VKey = 'mirror' | 'light' | 'outlet' | 'bidet' | 'wallout' | 'cab' | 'vanity' | 'toilet' | 'lightbox' | 'drain' | 'supply' | 'sconce' | 'sconceL';
const KEYS: string[] = ['mirror', 'light', 'outlet', 'bidet', 'wallout', 'cab', 'vanity', 'toilet', 'lightbox', 'drain', 'supply', 'sconce', 'sconceL'];
const isSconce = (k: VKey) => k === 'sconce' || k === 'sconceL';
/** Things that live on the floor plan and are locked until unlocked in their sheet. */
const PLAN_OWNED: VKey[] = ['vanity', 'toilet', 'lightbox', 'drain'];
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
  if (k === 'vanity') return true;
  if (k === 'toilet') return !!R.wc && R.tc !== null;
  if (k === 'lightbox') return D.lt !== 'none' && D.lbkeep === 'keep' && optOf(D, 'lbx') !== null && optOf(D, 'lbh') !== null;
  if (k === 'drain' || k === 'supply') return R.cls.length > 0;
  if (isSconce(k)) return D.lt === 'sconce' && R.sconces.length === 2;
  return !!R.cab;
}

const fromPlan = (D: VanityD, key: string) => (D._plan ?? '').split(',').includes(key);
/** The existing drain kept where it is (one sink): its place along the wall is its own number. */
const drainOwnX = (D: VanityD, R: VanityResult) => D.plumb === 'keep' && R.n === 1 && R.drainX !== null;

/** What it's linked to, or null when it's free (never linked, or unlinked). */
export function linkedTo(D: VanityD, R: VanityResult, k: VKey): string | null {
  const blank = (key: string) => optOf(D, key) === null;
  if (k === 'mirror') return blank('mx') ? (R.n === 2 ? 'the middle of the vanity' : 'the sink') : null;
  if (k === 'light') return blank('lx') || D.lset !== 'aff' ? 'the mirror' : null;
  if (k === 'outlet') return blank('recx') ? 'the side of the mirror and lights' : null;
  if (k === 'bidet') return blank('bidx') && R.wc && R.tc !== null ? 'the toilet' : null;
  if (k === 'cab') return blank('cabx') && R.wc && R.tc !== null ? 'the toilet' : null;
  if (isSconce(k)) return blank('saff') ? 'the mirror' : null;
  return null;
}

/**
 * How it drags now: both ways when free, not at all while linked or when there are two of it. `unlocked`: its
 * floor-plan numbers were unlocked in its sheet.
 */
export function vDragWay(D: VanityD, R: VanityResult, k: VKey, unlocked = false): DragWay {
  if (!present(D, R, k)) return null;
  if (k === 'vanity' || k === 'toilet') return unlocked ? 'x' : null;
  if (k === 'lightbox') return fromPlan(D, 'lbx') && !unlocked ? null : 'xy';
  if (k === 'drain') return drainOwnX(D, R) && (!fromPlan(D, 'exdx') || unlocked) ? 'xy' : 'y';
  if (k === 'supply') return 'y';
  return linkedTo(D, R, k) ? null : 'xy';
}

/** Locked to the floor plan until unlocked (the vanity, toilet, and a light box or drain measured there). */
export const planOwned = (k: VKey) => PLAN_OWNED.includes(k);

/** Where it is: x along the wall (center; the cabinet's left edge), y AFF (mirror and cabinet: bottom; light: box). */
export function vGrip(D: VanityD, R: VanityResult, k: VKey): Grip {
  if (k === 'vanity') return { x: R.x0, y: 0 };
  if (k === 'toilet') return { x: R.tc ?? 0, y: 0 };
  if (k === 'lightbox') return { x: vOf(D, 'lbx'), y: vOf(D, 'lbh') };
  if (k === 'drain') return { x: drainOwnX(D, R) ? R.drainX! : R.cls[0]!, y: vOf(D, 'drain') };
  if (k === 'supply') return { x: R.cls[0]!, y: vOf(D, 'sup') };
  if (isSconce(k)) {
    const sc = R.sconces[k === 'sconceL' ? 0 : 1]!;
    return { x: sc.c, y: sc.box };
  }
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
  const g = vGrip(D, R, k);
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
  else if (isSconce(k)) D.saff = fmtN(g.y);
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
  if (isSconce(k)) D.saff = '';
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
  if (way !== 'y' && isSconce(k)) {
    // The gap from the mirror's edge, the same both sides; kept on the wall.
    const [l, r] = [R.sconces[0]!, R.sconces[1]!];
    const mc = (l.c + r.c) / 2;
    const off0 = Math.abs(from.x - mc);
    const off = off0 + (k === 'sconceL' ? -dx : dx);
    const room = Math.min(mc, W - mc) - r.w / 2;
    // The gap when the drag started (from the layout then: the settings change as the finger moves).
    const half = R.mirs.length === 1 ? R.mirs[0]!.w / 2 : 8;
    const gap0 = off0 - r.w / 2 - half;
    const gap = snap(Math.min(Math.max(gap0 + off - off0, 0), Math.max(0, gap0 + room - off0)));
    D.sgap = fmtN(gap);
  } else if (way !== 'y') {
    let x = snap(from.x + dx);
    if (k === 'vanity') {
      // Its left end, kept on the wall; snaps centered on the wall.
      if (Math.abs(x + R.vw / 2 - W / 2) <= 1) x = W / 2 - R.vw / 2;
      D.vpos = 'left';
      D.voff = fmtN(Math.min(Math.max(x, 0), Math.max(0, W - R.vw)));
    } else if (k === 'toilet') {
      if (Math.abs(x - W / 2) <= 1) x = W / 2;
      D.wcx = fmtN(Math.min(Math.max(x, 0), W));
    } else if (k === 'cab') {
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
      const key = ({ mirror: 'mx', light: 'lx', outlet: 'recx', bidet: 'bidx', wallout: 'wox', lightbox: 'lbx', drain: 'exdx' } as Record<string, string>)[k];
      if (key) D[key] = fmtN(x);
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
    } else if (isSconce(k)) {
      D.saff = fmtN(y);
    } else {
      const key = ({ outlet: 'rech', bidet: 'bidh', wallout: 'woh', cab: 'cabb', lightbox: 'lbh', drain: 'drain', supply: 'sup' } as Record<string, string>)[k];
      if (key) D[key] = fmtN(y);
    }
  }
  return JSON.stringify(D) !== before;
}

const NAMES: Record<VKey, string> = {
  mirror: 'Mirror', light: 'Light box', outlet: 'Vanity outlet', bidet: 'Bidet outlet', wallout: 'Wall outlet', cab: 'Storage cabinet',
  vanity: 'Vanity', toilet: 'Toilet', lightbox: 'Existing light box', drain: 'Sink drain', supply: 'Supplies', sconce: 'Sconces', sconceL: 'Sconces',
};

/** The numbers shown while dragging (from the layout after the move): with a direction picked, just that one. */
export function vReadout(D: VanityD, R: VanityResult, k: VKey, way: DragWay): string {
  if (!present(D, R, k)) return '';
  const g = vGrip(D, R, k);
  const name = k === 'mirror' && D.mir !== 'mirror' ? 'Medicine cabinet' : k === 'vanity' && D.sink === 'ped' ? 'Pedestal sink' : NAMES[k];
  if (k === 'vanity') return `${name}: left end ${f(g.x)} from the left corner · ℄ ${f(g.x + R.vw / 2)}`;
  if (k === 'toilet') return `${name}: ℄ ${f(g.x)} from the left corner`;
  if (k === 'supply') return `${name}: ${f(g.y)} AFF`;
  if (isSconce(k)) {
    const xs = `${f(vOf(D, 'sgap'))} off the mirror, each side`;
    const ys = `boxes ${f(g.y)} AFF`;
    return way === 'x' ? `${name}: ${xs}` : way === 'y' ? `${name}: ${ys}` : `${name}: ${xs} · ${ys}`;
  }
  const xs = k === 'cab' ? `left edge ${f(g.x)} from the left corner` : `℄ ${f(g.x)} from the left corner`;
  const ys = `${k === 'mirror' || k === 'cab' ? 'bottom ' : ''}${f(g.y)} AFF`;
  if (way === 'x') return `${name}: ${xs}`;
  if (way === 'y') return `${name}: ${ys}`;
  return `${name}: ${xs} · ${ys}`;
}

/** A dashed guide through it along the direction it's moving (SVG; y = H − AFF). */
export function vGuide(D: VanityD, R: VanityResult, k: VKey, way: DragWay): string {
  if ((way !== 'x' && way !== 'y') || !present(D, R, k)) return '';
  const g = vGrip(D, R, k);
  const x = k === 'cab' ? g.x + R.cab!.w / 2 : k === 'vanity' ? g.x + R.vw / 2 : g.x;
  // The vanity and toilet slide along a line at the counter and the seat.
  if (k === 'vanity' || k === 'toilet') {
    const y = R.H - (k === 'vanity' ? R.counter : vOf(D, 'wcseat'));
    return `<line class="drag-guide" x1="0" y1="${y}" x2="${R.Wd}" y2="${y}"/>`;
  }
  if (way === 'y') return `<line class="drag-guide" x1="${x}" y1="0" x2="${x}" y2="${R.H}"/>`;
  const y = R.H - g.y;
  return `<line class="drag-guide" x1="0" y1="${y}" x2="${R.Wd}" y2="${y}"/>`;
}
