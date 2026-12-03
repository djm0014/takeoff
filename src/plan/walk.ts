/**
 * Walking the room on the drawing (owner, Dec 2, 2026): "instead of the turn
 * left or right 90 buttons, is there a way to have arrows appear on the plan
 * itself that can be tapped so one doesn't have to imagine walking along the
 * wall ... maybe instead of wall thickness appearing we just keep a simple line
 * drawing."
 *
 * The walk is drawn as plain lines from the starting corner (a dot), wall 1
 * going up. At the end of the last wall two arrows show the ways the room can
 * turn; when one wall can come straight back to the start, that arrow closes
 * the room. Coordinates are plan inches, y down (up the screen is −y).
 */
import type { Wall } from '../data/model';
import { formatInches } from '../lib/inches';

type V = [number, number];

/** Turn a heading `deg` degrees to the right (clockwise on the screen). */
const turn = (h: V, deg: number): V => {
  const t = (deg * Math.PI) / 180;
  return [h[0] * Math.cos(t) - h[1] * Math.sin(t), h[0] * Math.sin(t) + h[1] * Math.cos(t)];
};

export interface Walk {
  /** Corners, from the start; one more than walls with a length. */
  pts: V[];
  /** Heading of the last wall. */
  heading: V;
}

/** The corners of the walk so far. The last wall's turn is still to be picked, so it isn't used. */
export function walkPath(walls: Wall[], start = 0): Walk {
  let p: V = [0, 0];
  let h: V = turn([0, -1], start);
  const pts: V[] = [p];
  walls.forEach((w, i) => {
    if (i > 0) h = turn(h, walls[i - 1]!.turn);
    p = [p[0] + h[0] * w.length, p[1] + h[1] * w.length];
    pts.push(p);
  });
  return { pts, heading: h };
}

export interface Close {
  side: 'left' | 'right';
  /** Length of the closing wall. */
  length: number;
  /** Its turn back into wall 1 (+90 right, −90 left). */
  back: number;
}

/**
 * Can one more wall, turning left or right, come straight back to the start and
 * meet wall 1 square? (A walk of right angles closes on an even wall.)
 */
export function closing(walls: Wall[], tol = 1 / 16, start = 0): Close | null {
  if (walls.length < 3 || !(walls[walls.length - 1]!.length > 0)) return null;
  const { pts, heading } = walkPath(walls, start);
  const e = pts[pts.length - 1]!;
  const d: V = [-e[0], -e[1]];
  const len = Math.hypot(d[0], d[1]);
  if (len < tol) return null;
  const u: V = [d[0] / len, d[1] / len];
  for (const [side, deg] of [['right', 90], ['left', -90]] as const) {
    const t = turn(heading, deg);
    if (Math.abs(t[0] - u[0]) < 1e-6 + tol / len && Math.abs(t[1] - u[1]) < 1e-6 + tol / len) {
      // Then square into wall 1 (its starting direction).
      const h1 = turn([0, -1], start);
      const right = turn(u, 90);
      const left = turn(u, -90);
      const same = (a: V) => Math.abs(a[0] - h1[0]) < 1e-6 && Math.abs(a[1] - h1[1]) < 1e-6;
      const back = same(right) ? 90 : same(left) ? -90 : null;
      if (back === null) return null;
      return { side, length: Math.round(len * 16) / 16, back };
    }
  }
  return null;
}

const r2 = (v: number) => Math.round(v * 100) / 100;

/** The walk as a simple line drawing, with the turn arrows (data-turn) at the end of the last wall. */
export function walkSvg(walls: Wall[], start = 0, arrows = true): string {
  const { pts, heading } = walkPath(walls, start);
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const span = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys), 48);
  const a = span * 0.28; // arrow length
  const fs = span / 11;
  const last = walls[walls.length - 1];
  const e = pts[pts.length - 1]!;
  const ready = arrows && !!last && last.length > 0;
  const close = closing(walls, 1 / 16, start);
  let s = '';
  // Walls: plain lines, the one being entered in the accent color.
  for (let i = 0; i < walls.length; i++) {
    const p = pts[i]!;
    const q = pts[i + 1]!;
    if (!(walls[i]!.length > 0)) continue;
    const cur = i === walls.length - 1;
    s += `<line class="walk-line${cur ? ' cur' : ''}" x1="${r2(p[0])}" y1="${r2(p[1])}" x2="${r2(q[0])}" y2="${r2(q[1])}"/>`;
    const m: V = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    const n = turn(walls[i]!.length > 0 ? [(q[0] - p[0]) / walls[i]!.length, (q[1] - p[1]) / walls[i]!.length] : [0, -1], -90);
    const lp: V = [m[0] + n[0] * fs * 1.3, m[1] + n[1] * fs * 1.3];
    s += `<text class="walk-dim" x="${r2(lp[0])}" y="${r2(lp[1])}" font-size="${r2(fs * 0.75)}" text-anchor="middle" dominant-baseline="central">${i + 1}: ${formatInches(walls[i]!.length, { mark: false, feet: walls[i]!.length >= 24 }).replace('′-', "'-")}</text>`;
  }
  // The starting corner.
  s += `<circle class="walk-start" cx="0" cy="0" r="${r2(fs * 0.45)}"/>`;
  s += `<text class="walk-dim" x="0" y="${r2(fs * 1.5)}" font-size="${r2(fs * 0.75)}" text-anchor="middle">start</text>`;
  // Turn arrows at the end of the last wall.
  if (ready) {
    for (const [side, deg] of [['left', -90], ['right', 90]] as const) {
      const isClose = close?.side === side;
      const t = turn(heading, deg);
      const L = isClose ? Math.min(a, close!.length * 0.6) : a;
      const tip: V = [e[0] + t[0] * L, e[1] + t[1] * L];
      const wing = turn(t, 150);
      const wing2 = turn(t, -150);
      const hd = fs * 0.7;
      const lbl: V = [e[0] + t[0] * (L + fs * 2.4), e[1] + t[1] * (L + fs * 2.4)];
      s += `<g class="walk-arrow${isClose ? ' close' : ''}" data-turn="${isClose ? 'close' : side}">`;
      s += `<circle class="walk-hit" cx="${r2((e[0] + tip[0]) / 2)}" cy="${r2((e[1] + tip[1]) / 2)}" r="${r2(L * 0.75)}"/>`;
      s += `<path d="M${r2(e[0])} ${r2(e[1])}L${r2(tip[0])} ${r2(tip[1])}M${r2(tip[0] + wing[0] * hd)} ${r2(tip[1] + wing[1] * hd)}L${r2(tip[0])} ${r2(tip[1])}L${r2(tip[0] + wing2[0] * hd)} ${r2(tip[1] + wing2[1] * hd)}"/>`;
      s += `<text x="${r2(lbl[0])}" y="${r2(lbl[1])}" font-size="${r2(fs * 0.95)}" text-anchor="middle" dominant-baseline="central">${isClose ? '✓ Close' : side === 'left' ? 'Left' : 'Right'}</text>`;
      s += '</g>';
    }
  }
  // Frame: everything plus room for the arrows.
  const ax = [...xs, e[0] - a - fs * 4.5, e[0] + a + fs * 4.5];
  const ay = [...ys, e[1] - a - fs * 3, e[1] + a + fs * 3];
  const pad = fs * 2.5;
  const x0 = Math.min(...ax) - pad;
  const y0 = Math.min(...ay) - pad;
  const w = Math.max(...ax) - x0 + pad;
  const hh = Math.max(...ay) - y0 + pad;
  return `<svg class="walk-svg" viewBox="${r2(x0)} ${r2(y0)} ${r2(w)} ${r2(hh)}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="The room so far">${s}</svg>`;
}

/**
 * The length that puts the end of the last wall level with the start, so one
 * straight wall across closes the room (owner, Dec 3: "extend to starting point
 * line"). Only for a wall running the same way as wall 1 (or back against it),
 * since the wall across has to meet wall 1 square. Null when it doesn't apply.
 */
export function lineUp(walls: Wall[], start = 0): number | null {
  if (walls.length < 3) return null;
  const { pts, heading } = walkPath(walls, start);
  const p = pts[pts.length - 2]!;
  const h1 = turn([0, -1], start);
  if (Math.abs(heading[0] * h1[1] - heading[1] * h1[0]) > 1e-6) return null; // not parallel to wall 1
  const L = -(p[0] * heading[0] + p[1] * heading[1]);
  return L > 0.5 ? Math.round(L * 16) / 16 : null;
}

/**
 * The last wall points straight at the start: it can run right to it and close
 * (owner, Dec 3: "then simply a close button"). Its length to the start, and
 * its turn into wall 1. Null when it doesn't line up.
 */
export function closeHere(walls: Wall[], start = 0, tol = 1 / 16): { length: number; back: number } | null {
  if (walls.length < 4) return null;
  const { pts, heading } = walkPath(walls, start);
  const p = pts[pts.length - 2]!;
  const toS: V = [-p[0], -p[1]];
  const d = toS[0] * heading[0] + toS[1] * heading[1];
  const off = Math.abs(toS[0] * heading[1] - toS[1] * heading[0]);
  if (d <= 0.5 || off > tol) return null;
  const h1 = turn([0, -1], start);
  const same = (a: V) => Math.abs(a[0] - h1[0]) < 1e-6 && Math.abs(a[1] - h1[1]) < 1e-6;
  const back = same(turn(heading, 90)) ? 90 : same(turn(heading, -90)) ? -90 : null;
  return back === null ? null : { length: Math.round(d * 16) / 16, back };
}

export interface GapFix {
  wallId: string;
  number: number;
  from: number;
  to: number;
  /** Which way it closes: along the walls running across, or up and down (on the screen). */
  axis: 'across' | 'up and down';
}

/**
 * Ways to close an open room by changing one wall's length (owner, Dec 3: "the
 * same wall extension logic ... it can tell the distance needed to close the
 * gap"). Each wall running the way part of the gap runs can take it up; a gap
 * both ways needs one fix each way. Square rooms only (walls along the axes).
 */
export function gapFixes(g: { walls: { index: number; start: { x: number; y: number }; end: { x: number; y: number }; length: number }[]; gap: { x: number; y: number }; closed: boolean }, walls: Wall[]): GapFix[] {
  if (g.closed) return [];
  const out: GapFix[] = [];
  g.walls.forEach((wg, i) => {
    const w = walls[i];
    if (!w || !(wg.length > 0)) return;
    const ux = (wg.end.x - wg.start.x) / wg.length;
    const uy = (wg.end.y - wg.start.y) / wg.length;
    if (Math.abs(ux) > 1e-6 && Math.abs(uy) > 1e-6) return; // angled: not offered
    const d = g.gap.x * ux + g.gap.y * uy;
    if (Math.abs(d) < 1 / 32) return;
    const to = Math.round((w.length + d) * 16) / 16;
    if (to < 1) return;
    out.push({ wallId: w.id, number: w.number, from: w.length, to, axis: Math.abs(ux) > Math.abs(uy) ? 'across' : 'up and down' });
  });
  return out;
}
