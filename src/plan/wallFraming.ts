/**
 * A wall's framing elevation (the wall screen's Framing view, owner Dec 5,
 * 2026): studs 16″ on center from the wall's first stud (or its left end),
 * plates, door and window openings with kings, jacks, headers and cripples,
 * and blocking for what the design hangs on the wall: grab bars, the valve, the
 * vanity. Facing the wall from inside, inches, y up from the floor.
 */
import type { Item, JobDoc, Wall } from '../data/model';
import { formatInches } from '../lib/inches';
import { ACCESSORIES, accessoryKind, devicePlate, isAccessory, isDevice } from '../vanity/wallItems';
import { EXISTING, doorHead, elevFrame, wallFace } from './elevation';
import { isPoint, kindOf } from './points';

const r2 = (v: number) => Math.round(v * 100) / 100;
const S = 1.5; // a stud's face

export interface Member {
  kind: 'stud' | 'plate' | 'king' | 'jack' | 'header' | 'sill' | 'cripple' | 'blocking';
  x: number;
  y: number;
  w: number;
  h: number;
  /** Blocking and openings the design adds. */
  isNew?: boolean;
  label?: string;
}

export interface Framing {
  members: Member[];
  /** What to do, in plain words, for the list under the drawing. */
  todo: string[];
}

/** Stud centers 16″ on center, an end stud at each end. */
export function studCenters(wall: Wall): number[] {
  const W = wall.length;
  // Layout from the left corner: centers at 16, 32, 48… unless the first stud was measured.
  const first = wall.firstStud ?? 16;
  const out = [S / 2];
  for (let c = first; c < W - S; c += 16) if (c > S && Math.abs(c - out[out.length - 1]!) >= S) out.push(c);
  out.push(W - S / 2);
  return out;
}

/** What stays on the wall in the design: everything not coming out. */
const kept = (doc: JobDoc, wall: Wall): Item[] => doc.items.filter((i) => i.wallId === wall.id && i.status !== 'remove');

export function wallFraming(doc: JobDoc, wall: Wall, ceiling: number): Framing {
  const W = wall.length;
  const H = ceiling;
  const m: Member[] = [];
  const todo: string[] = [];
  const f = (v: number) => formatInches(Math.round(v * 16) / 16);
  m.push({ kind: 'plate', x: 0, y: 0, w: W, h: S }, { kind: 'plate', x: 0, y: H - S, w: W, h: S }, { kind: 'plate', x: 0, y: H - 2 * S, w: W, h: S });
  const items = kept(doc, wall);
  // Openings: a door's rough opening is its slab plus 2″, 2″ over its head (82″ for an 80″ door); a window's is its size.
  const openings = items
    .filter((i) => i.type === 'door' || i.type === 'window')
    .map((i) => {
      if (i.type === 'door') return { item: i, x0: i.position, x1: i.position + i.width, b: S, t: doorHead(i) + 2 };
      const sill = i.elevation ?? EXISTING.windowSill;
      return { item: i, x0: i.position, x1: i.position + i.width, b: sill, t: i.height ? sill + i.height : EXISTING.windowHead };
    });
  const studs = studCenters(wall);
  for (const c of studs) {
    const o = openings.find((p) => c + S / 2 > p.x0 - 2 * S && c - S / 2 < p.x1 + 2 * S);
    if (!o) {
      m.push({ kind: 'stud', x: c - S / 2, y: S, w: S, h: H - 3 * S });
      continue;
    }
    // Inside the opening: cripples above the header (and below a window's sill).
    if (c - S / 2 >= o.x0 && c + S / 2 <= o.x1) {
      const hdrTop = o.t + 7.25;
      if (hdrTop < H - 2 * S) m.push({ kind: 'cripple', x: c - S / 2, y: hdrTop, w: S, h: H - 2 * S - hdrTop });
      if (o.item.type === 'window' && o.b - S > S) m.push({ kind: 'cripple', x: c - S / 2, y: S, w: S, h: o.b - S - S });
    }
  }
  for (const o of openings) {
    const isNew = o.item.status === 'new';
    const name = o.item.type === 'door' ? 'Door' : 'Window';
    m.push(
      { kind: 'king', x: o.x0 - 2 * S, y: S, w: S, h: H - 3 * S, isNew },
      { kind: 'jack', x: o.x0 - S, y: S, w: S, h: o.t - S, isNew },
      { kind: 'jack', x: o.x1, y: S, w: S, h: o.t - S, isNew },
      { kind: 'king', x: o.x1 + S, y: S, w: S, h: H - 3 * S, isNew },
      { kind: 'header', x: o.x0 - S, y: o.t, w: o.x1 - o.x0 + 2 * S, h: 7.25, isNew, label: `${name} header` },
    );
    if (o.item.type === 'window') m.push({ kind: 'sill', x: o.x0, y: o.b - S, w: o.x1 - o.x0, h: S, isNew });
    if (isNew) todo.push(`${name} opening: ${f(o.x1 - o.x0)} wide × ${f(o.t - o.b)} high, ${f(o.x0)} from the left corner`);
  }
  // Blocking runs stud to stud across what it carries.
  const bayL = (x: number) => Math.max(S, ...studs.filter((c) => c <= x).map((c) => c + S / 2));
  const bayR = (x: number) => Math.min(W - S, ...studs.filter((c) => c >= x).map((c) => c - S / 2));
  const block = (x0: number, x1: number, y: number, h: number, label: string) => {
    const a = bayL(x0);
    const b = bayR(x1);
    if (b - a < 1) return;
    m.push({ kind: 'blocking', x: a, y: y - h / 2, w: b - a, h, isNew: true, label });
    todo.push(`${label}: ${f(a)} to ${f(b)}, centered ${f(y)} AFF`);
  };
  for (const it of items) {
    if (isAccessory(it) && ACCESSORIES[accessoryKind(it)].blocking) block(it.position, it.position + it.width, it.elevation ?? 34, 7.25, `${ACCESSORIES[accessoryKind(it)].name} blocking`);
    if (isPoint(it) && kindOf(it) === 'valve') block(it.position - 4, it.position + 4, it.elevation ?? 30, 5.5, 'Valve blocking');
    if (it.type === 'vanity' && !isPoint(it)) {
      // Hung on the wall (owner, Dec 30): the blocking band behind its hanging rail or hanger, the minimum, and a note
      // to follow the manufacturer's mounting instructions.
      const lo = typeof it.props.blockLo === 'number' ? it.props.blockLo : null;
      const hi = typeof it.props.blockHi === 'number' ? it.props.blockHi : null;
      if ((it.props.mount === 'float' || it.props.mount === 'wall') && lo !== null && hi !== null && hi > lo) {
        const hh = Math.max(5.5, hi - lo);
        const x0 = it.props.mount === 'wall' ? it.position - 2 : it.position;
        const x1 = it.props.mount === 'wall' ? it.position + it.width + 2 : it.position + it.width;
        block(x0, x1, (lo + hi) / 2, hh, `${it.props.mount === 'wall' ? 'Sink' : 'Vanity'} blocking (min.)`);
        todo.push('Blocking shown is the minimum. Follow the manufacturer’s mounting instructions.');
      } else block(it.position, it.position + it.width, (it.height ?? EXISTING.vanityTop) - 4, 5.5, 'Vanity blocking');
    }
  }
  return { members: m, todo };
}

/** The framing elevation as SVG. */
export function drawWallFraming(doc: JobDoc, wall: Wall, ceiling: number, screen = false): { vb: string; svg: string; todo: string[] } {
  const W = Math.max(wall.length, 12);
  const H = Math.max(ceiling, 60);
  // On screen: the same frame and wall as the other three views (design rules 1 and 5).
  const frame = screen ? elevFrame(W, H) : null;
  const fs = frame ? frame.fs : Math.max(W, H) * 0.03;
  const Y = (y: number) => H - y;
  const fr = wallFraming(doc, { ...wall, length: W }, H);
  let s = frame ? wallFace(W, H, fs) : `<rect class="fr-wall" x="0" y="0" width="${r2(W)}" height="${r2(H)}"/>`;
  for (const mb of fr.members) s += `<rect class="fr-${mb.kind}${mb.isNew ? ' fr-new' : ''}" x="${r2(mb.x)}" y="${r2(Y(mb.y + mb.h))}" width="${r2(mb.w)}" height="${r2(mb.h)}"/>`;
  // The boxes that stay or go in, drawn as the devices (owner, Dec 5); new ones in orange.
  for (const it of doc.items) if (it.wallId === wall.id && isDevice(it) && it.status !== 'remove') s += devicePlate(it, H, `fr-dev${it.status === 'new' ? ' fr-new' : ''}`);
  for (const mb of fr.members) {
    if (!mb.label) continue;
    s += `<text class="fr-lbl" x="${r2(mb.x + mb.w / 2)}" y="${r2(Y(mb.y + mb.h) - fs * 0.3)}" font-size="${r2(fs * 0.6)}" text-anchor="middle">${mb.label}</text>`;
  }
  // On screen the corner labels sit under the floor, as on the other views; the sheets keep them on top.
  // On screen, the wall's length only, tight under the floor (owner, Dec 23: the end words go).
  const ly = frame ? H + fs * 1.1 : -fs * 0.8;
  s += `${frame ? '' : `<text class="fr-lbl" x="0" y="${r2(ly)}" font-size="${r2(fs * 0.6)}">Left corner</text>`}<text class="fr-lbl" x="${r2(W)}" y="${r2(ly)}" font-size="${r2(fs * 0.6)}" text-anchor="end">${formatInches(wall.length)}</text>`;
  if (frame) return { vb: frame.vb, svg: s, todo: fr.todo };
  const pad = fs * 1.2;
  return { vb: `${r2(-pad)} ${r2(-fs * 2.2)} ${r2(W + 2 * pad)} ${r2(H + fs * 3.4)}`, svg: s, todo: fr.todo };
}
