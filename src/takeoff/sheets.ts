/**
 * The old Sheet goods takeoff calculator (public/legacy/takeoff-calculator),
 * ported as is: sheets laid with the long edge across the framing, end joints
 * on framing centers, joints staggered a bay from the course below, offcuts
 * trimmed to an on-center length and reused when they span two bays, last
 * course ripped. Checked against the old tool by tests/fixtures/sheet-scenarios.json.
 */

export type PieceType = 'full' | 'cut' | 'reuse';
export interface Piece {
  x: number;
  len: number;
  type: PieceType;
}
export interface SheetRow {
  y: number;
  h: number;
  pieces: Piece[];
  joints: number[];
}
export interface SheetLayout {
  rows: SheetRow[];
  sheets: number;
  effL: number;
  trimmed: boolean;
  reused: number;
  hasRip: boolean;
}

/** Lay sheets over a roomX (across the framing) by roomY area, framing at s on center. */
export function compute(roomX: number, roomY: number, s: number, sheetL: number, sheetW: number): SheetLayout {
  const effL = Math.floor(sheetL / s + 1e-6) * s;
  const trimmed = effL < sheetL - 0.05;
  const minStag = s;
  const minOff = 2 * s;
  const nRows = Math.max(1, Math.ceil(roomY / sheetW - 1e-9));
  let sheets = 0;
  const inv: number[] = [];
  const out: SheetRow[] = [];
  let prevJ: number[] | null = null;
  let reused = 0;
  function jointsFor(start: number): number[] {
    const js: number[] = [];
    let x = 0;
    if (start > 0) {
      x = Math.min(start, roomX);
      if (x < roomX - 0.01) js.push(x);
    }
    while (x + effL < roomX - 0.01) {
      x += effL;
      js.push(x);
    }
    return js;
  }
  function stagOK(js: number[]): boolean {
    if (!prevJ || !prevJ.length || !js.length) return true;
    for (let a = 0; a < js.length; a++) for (let b = 0; b < prevJ.length; b++) if (Math.abs(js[a]! - prevJ[b]!) < minStag - 0.01) return false;
    return true;
  }
  for (let r = 0; r < nRows; r++) {
    const y = r * sheetW;
    const h = Math.min(sheetW, roomY - y);
    const pieces: Piece[] = [];
    let x = 0;
    inv.sort((a, b) => b - a);
    let startIdx = -1;
    for (let i = 0; i < inv.length; i++) {
      if (stagOK(jointsFor(inv[i]!))) {
        startIdx = i;
        break;
      }
    }
    if (startIdx >= 0) {
      const oc = inv.splice(startIdx, 1)[0]!;
      const used = Math.min(oc, roomX);
      pieces.push({ x, len: used, type: 'reuse' });
      reused++;
      x += used;
      const lf = Math.floor((oc - used) / s + 1e-6) * s;
      if (lf >= minOff) inv.push(lf);
    } else if (!stagOK(jointsFor(0))) {
      const half = Math.floor(effL / 2 / s + 1e-6) * s;
      if (half > 0) {
        const u2 = Math.min(half, roomX);
        pieces.push({ x, len: u2, type: 'cut' });
        sheets++;
        x += u2;
        const lf2 = Math.floor((sheetL - half) / s + 1e-6) * s;
        if (lf2 >= minOff) inv.push(lf2);
      }
    }
    while (roomX - x >= effL - 0.01) {
      pieces.push({ x, len: effL, type: 'full' });
      sheets++;
      x += effL;
    }
    const rem = roomX - x;
    if (rem > 0.01) {
      inv.sort((a, b) => a - b);
      let eIdx = -1;
      for (let k = 0; k < inv.length; k++) {
        if (inv[k]! >= rem - 0.01) {
          eIdx = k;
          break;
        }
      }
      if (eIdx >= 0) {
        const oc2 = inv.splice(eIdx, 1)[0]!;
        pieces.push({ x, len: rem, type: 'reuse' });
        reused++;
        const lf3 = Math.floor((oc2 - rem) / s + 1e-6) * s;
        if (lf3 >= minOff) inv.push(lf3);
      } else {
        pieces.push({ x, len: rem, type: 'cut' });
        sheets++;
        const lf4 = Math.floor((sheetL - rem) / s + 1e-6) * s;
        if (r < nRows - 1 && lf4 >= minOff) inv.push(lf4);
      }
    }
    prevJ = [];
    for (let p = 1; p < pieces.length; p++) prevJ.push(pieces[p]!.x);
    out.push({ y, h, pieces, joints: prevJ.slice() });
  }
  return { rows: out, sheets, effL, trimmed, reused, hasRip: Math.abs(roomY - nRows * sheetW) > 0.01 };
}

/** The old tool's feet-and-inches label: 18' 6". */
export function fmtFtIn(t: number): string {
  const f = Math.floor(t / 12 + 1e-6);
  const i = Math.round((t - f * 12) * 10) / 10;
  return i > 0 ? f + "' " + i + '"' : f + "'";
}

/** The old tool's numbers and notes for an L × W room (its render()), for the fixture tests. */
export function oldTool(L: number, W: number, s: number, sheetL: number, swap: boolean) {
  const sheetW = 48;
  if (L < 12 || W < 12) return { sheets: '–', waste: '–', area: '–', rows: '–', notes: ['Enter room dimensions of at least 1 foot each.'], stamp: fmtFtIn(L) + ' × ' + fmtFtIn(W) + ' • ' + s + '" O.C.' };
  const cx = swap ? W : L;
  const cy = swap ? L : W;
  const res = compute(cx, cy, s, sheetL, sheetW);
  const areaSf = (L * W) / 144;
  const shSf = (sheetL * sheetW) / 144;
  const waste = res.sheets > 0 ? ((res.sheets * shSf - areaSf) / (res.sheets * shSf)) * 100 : 0;
  const n: string[] = [];
  n.push('Sheets laid with the long edge across the framing, so every end joint lands on a center at ' + s + '" O.C.');
  if (res.trimmed) n.push('Note: ' + sheetL + '" sheets are not an even multiple of ' + s + '" spacing — each full sheet is trimmed to ' + res.effL + '" so both ends land on centers.');
  if (res.reused > 0) n.push(res.reused + ' offcut' + (res.reused > 1 ? 's' : '') + ' reused after trimming back to the nearest on-center length.');
  if (res.hasRip) n.push('Last course is ripped to width; rip strip counted as waste.');
  n.push('End joints staggered at least one bay from the course below.');
  return {
    sheets: String(res.sheets),
    waste: waste.toFixed(1) + '%',
    area: Math.round(areaSf * 10) / 10 + ' sf',
    rows: String(res.rows.length),
    notes: n,
    stamp: fmtFtIn(L) + ' × ' + fmtFtIn(W) + ' • ' + s + '" O.C.',
    pieces: res.rows.reduce((k, r) => k + r.pieces.length, 0),
  };
}
