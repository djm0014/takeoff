/**
 * Measure, one for every Build screen (design rule 13; owner Dec 20: "tightening up the measuring tool", then "yes
 * let's do 1 and 2": Measure on the wall screens too). The screen says what can be snapped to (`targets`, in its
 * drawing's units: inches, the plan's or the wall's); this part does the rest the one way:
 *
 * - a finger down shows the crosshair under it, with dashed lines out to the walls (or the wall's edges) and the
 *   distances by its ring; once it slides the crosshair rides 64px above the finger; lift to set the spot;
 * - corners, faces and edges snap; from a face the second spot holds square off it, Free lets it go anywhere;
 * - while aiming the second spot a dashed line runs from the first, its length live;
 * - the words, the length and Done in the top row (sideways: a bar under the drawing);
 * - the drawing black and white while measuring; one finger aims instead of panning, two still pinch.
 */
import { formatInches } from '../lib/inches';
import type { Pt } from '../plan/geometry';
import { distance, secondPoint, snapPoint, toFace, type Snap, type Targets } from '../plan/measure';
import type { BuildRow, ToolRow } from './buildRow';

/** How close a finger has to land to a corner, face or edge to snap to it: a fingertip. */
export const MEASURE_SNAP_PX = 24;
/** Once a finger slides, the crosshair rides this far above it so the finger doesn't cover it (owner, Dec 19). */
export const AIM_ABOVE_PX = 64;
/** A drag starts past this much movement. */
const SLOP = 8;

const SVGNS = 'http://www.w3.org/2000/svg';

/** The two square directions to run the crosshair's lines: along and across the room (or the wall). */
export interface Axes {
  U: Pt;
  V: Pt;
}

/**
 * The crosshair: lines along and across through the spot, out to the faces, each with the distance to the nearer
 * face that way, written close to the ring (owner, Dec 20: halfway out can be under a finger); a ring on the spot.
 */
export function crosshairSvg(t: Targets, q: Pt, axes: Axes, fs: number, closes = false, cls = 'outline-aim'): string {
  let s = '';
  for (const dir of [axes.U, axes.V]) {
    const back = { x: -dir.x, y: -dir.y };
    const f1 = toFace(t, q, dir);
    const f2 = toFace(t, q, back);
    const e1 = f1 ?? 0;
    const e2 = f2 ?? 0;
    s += `<path class="aim-line" d="M${q.x + back.x * e2} ${q.y + back.y * e2}L${q.x + dir.x * e1} ${q.y + dir.y * e1}"/>`;
    const near = f1 !== null && (f2 === null || f1 <= f2) ? { d: f1, dir } : f2 !== null ? { d: f2, dir: back } : null;
    if (near && near.d > 0.4) {
      const at = Math.min(near.d / 2, fs * 2.2);
      const mx = q.x + near.dir.x * at;
      const my = q.y + near.dir.y * at;
      let ang = (Math.atan2(near.dir.y, near.dir.x) * 180) / Math.PI;
      if (ang > 90) ang -= 180;
      if (ang < -90) ang += 180;
      s += `<text class="aim-t" x="${mx}" y="${my - fs * 0.35}" font-size="${fs * 0.75}" text-anchor="middle" transform="rotate(${ang} ${mx} ${my})">${formatInches(near.d)}</text>`;
    }
  }
  s += `<circle class="aim-ring${closes ? ' closes' : ''}" cx="${q.x}" cy="${q.y}" r="${fs * (closes ? 0.6 : 0.4)}"/>`;
  return `<g class="${cls}">${s}</g>`;
}

/** The nearer face each way, for words: [along, across] (null where none). */
export function nearFaces(t: Targets, q: Pt, axes: Axes): (number | null)[] {
  return [axes.U, axes.V].map((dir) => {
    const a = toFace(t, q, dir);
    const b = toFace(t, q, { x: -dir.x, y: -dir.y });
    return a === null ? b : b === null ? a : Math.min(a, b);
  });
}

/** Wrap the drawing (all but its defs) in a black-and-white group: Measure's orange is the only color. */
export function monoDrawing(svg: SVGSVGElement | null): void {
  if (!svg || svg.querySelector(':scope > g.mono')) return;
  const g = document.createElementNS(SVGNS, 'g');
  g.setAttribute('class', 'mono');
  g.setAttribute('filter', 'url(#plan-mono)');
  g.append(...[...svg.childNodes].filter((n) => !(n instanceof Element && n.tagName.toLowerCase() === 'defs')));
  svg.append(g);
  svg.insertAdjacentHTML('afterbegin', '<defs><filter id="plan-mono" color-interpolation-filters="sRGB"><feColorMatrix type="saturate" values="0"/></filter></defs>');
}

export interface MeasureHost {
  /** The drawing's box (its `<svg>` is redrawn by the screen). */
  svgWrap: HTMLElement;
  row: BuildRow;
  /** The top row is on screen (upright, viewing or Build). */
  headShows(): boolean;
  /** What snaps, in the drawing's units. */
  targets(): Targets;
  axes(): Axes;
  /** The label size, in the drawing's units. */
  fs(): number;
  /** Stud to stud between two spots, when it means something (the plan's wall faces). */
  studs?(a: Snap, b: Snap): number | null;
  /** The crosshair's distances in words while aiming the first spot. */
  aimWords?(q: Pt): string;
  /** Sideways (no top row): a bar under the drawing; null hides it. */
  bar?(text: string | null): void;
  /** Measure turned on or off: the screen sets its button, redraws, lays out. */
  changed(on: boolean): void;
}

export interface Measure {
  readonly on: boolean;
  set(on: boolean): void;
  /** Pointer events while on; true when Measure took it. */
  down(e: PointerEvent): boolean;
  move(e: PointerEvent): boolean;
  up(e: PointerEvent): boolean;
  cancel(e: PointerEvent): boolean;
  /** After the screen redraws its drawing: black and white, then the marks. */
  redrawn(): void;
  /** The words again (the phone turned). */
  paintWords(): void;
}

export function measureTool(o: MeasureHost): Measure {
  let on = false;
  let a: Snap | null = null;
  let b: Snap | null = null;
  let aim: Snap | null = null;
  let downAt: { x: number; y: number } | null = null;
  let raised = false;
  const fingers = new Set<number>();
  let mine: ToolRow | null = null;
  /** From a face the second spot holds square off it (owner, Dec 20); Free lets it go anywhere. */
  let square = true;
  const squaring = () => square && !!a && !b && a.kind === 'face';
  const svg = () => o.svgWrap.querySelector('svg');

  const reading = (p: Snap, q: Snap) => {
    const d = distance(p, q);
    const studs = o.studs?.(p, q) ?? null;
    return `${formatInches(d)}${d >= 24 ? ` (${formatInches(d, { feet: true })})` : ''}${studs !== null ? ` · stud to stud ${formatInches(studs)}` : ''}`;
  };
  const aimWords = (q: Pt) => {
    if (o.aimWords) return o.aimWords(q);
    const ds = nearFaces(o.targets(), q, o.axes()).filter((d): d is number => d !== null);
    return ds.length ? `${ds.map((d) => formatInches(d)).join(' · ')} to the walls` : 'Measure: touch the first spot';
  };
  function words(): string {
    if (a && !b && aim) return reading(a, aim);
    if (!a && aim) return aimWords(aim.p);
    if (!a) return 'Measure: touch the first spot';
    if (!b) return squaring() ? 'Second spot: square off the wall' : 'Now the second spot';
    return reading(a, b);
  }
  function paintWords() {
    if (!on) {
      o.bar?.(null);
      return;
    }
    const text = words();
    if (o.headShows()) {
      o.bar?.(null);
      // From a face: Square or Free on the left (what tapping it switches to).
      const left: [string, () => void] | undefined = a && !b && a.kind === 'face' ? [square ? 'Free' : 'Square', () => { square = !square; paintWords(); }] : undefined;
      if (!mine || o.row.tool !== mine) {
        mine = { text, left, right: ['Done', () => m.set(false)] };
        o.row.show(mine);
      } else if (mine.text !== text || mine.left?.[0] !== left?.[0]) {
        mine.text = text;
        mine.left = left;
        o.row.paint();
      }
      return;
    }
    if (mine && o.row.tool === mine) o.row.show(null);
    mine = null;
    o.bar?.(text);
  }
  function aimAt(x: number, y: number, above = 0): Snap | null {
    const s = svg();
    const mtx = s?.getScreenCTM();
    if (!s || !mtx) return null;
    const p = new DOMPoint(x, y - above).matrixTransform(mtx.inverse());
    const tol = MEASURE_SNAP_PX / (mtx.a || 1);
    const t = o.targets();
    return !a || b || !square ? snapPoint(t, { x: p.x, y: p.y }, tol) : secondPoint(t, a, { x: p.x, y: p.y }, tol);
  }
  function paintMarks() {
    const s = svg();
    s?.querySelector('.measure-marks')?.remove();
    s?.querySelector('.measure-aim')?.remove();
    if (!s || !on) return;
    const fs = o.fs();
    if (aim) s.insertAdjacentHTML('beforeend', crosshairSvg(o.targets(), aim.p, o.axes(), fs, false, 'outline-aim measure-aim'));
    if (!a) return;
    const r = fs * 0.28;
    const dot = (q: Snap) => `<circle cx="${q.p.x}" cy="${q.p.y}" r="${r}"/>`;
    let g = dot(a);
    if (!b && aim) g += `<line class="live" x1="${a.p.x}" y1="${a.p.y}" x2="${aim.p.x}" y2="${aim.p.y}"/>`;
    if (b) {
      const mx = (a.p.x + b.p.x) / 2;
      const my = (a.p.y + b.p.y) / 2;
      let ang = (Math.atan2(b.p.y - a.p.y, b.p.x - a.p.x) * 180) / Math.PI;
      if (ang > 90) ang -= 180;
      if (ang < -90) ang += 180;
      g += `<line x1="${a.p.x}" y1="${a.p.y}" x2="${b.p.x}" y2="${b.p.y}"/>${dot(b)}`;
      g += `<text x="${mx}" y="${my - fs * 0.35}" font-size="${fs * 0.9}" text-anchor="middle" transform="rotate(${ang} ${mx} ${my})">${formatInches(distance(a, b))}</text>`;
    }
    s.insertAdjacentHTML('beforeend', `<g class="measure measure-marks">${g}</g>`);
  }
  const refresh = () => {
    paintMarks();
    paintWords();
  };

  const m: Measure = {
    get on() {
      return on;
    },
    set(v) {
      on = v;
      a = b = aim = null;
      downAt = null;
      fingers.clear();
      if (!v && mine && o.row.tool === mine) o.row.show(null);
      mine = null;
      o.svgWrap.classList.toggle('measuring', v);
      o.changed(v);
      paintWords();
    },
    down(e) {
      if (!on) return false;
      fingers.add(e.pointerId);
      if (fingers.size > 1) {
        // Two fingers: a pinch to zoom, not a spot.
        downAt = null;
        aim = null;
        refresh();
        return true;
      }
      downAt = { x: e.clientX, y: e.clientY };
      raised = false;
      aim = aimAt(e.clientX, e.clientY);
      e.preventDefault();
      refresh();
      return true;
    },
    move(e) {
      if (!on || !downAt) return on;
      if (!raised && Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) >= SLOP) raised = true;
      aim = aimAt(e.clientX, e.clientY, raised ? AIM_ABOVE_PX : 0);
      refresh();
      return true;
    },
    up(e) {
      if (!on) return false;
      fingers.delete(e.pointerId);
      const d = downAt;
      const at = aim;
      downAt = null;
      aim = null;
      if (d && at) {
        if (!a || b) {
          a = at;
          b = null;
        } else b = at;
      }
      refresh();
      return true;
    },
    cancel(e) {
      if (!on) return false;
      fingers.delete(e.pointerId);
      downAt = null;
      aim = null;
      refresh();
      return true;
    },
    redrawn() {
      if (!on) return;
      monoDrawing(svg());
      paintMarks();
    },
    paintWords,
  };
  return m;
}
