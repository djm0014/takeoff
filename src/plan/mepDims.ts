/**
 * MEP dimensions on a wall (owner, Dec 24, `docs/mep-dimensions.md`): with a trade switched on, the wall views and
 * details dimension only that trade's things, the way someone in the room would find them with a tape.
 *
 * A few things set a master centerline: the sink (vanity), the toilet, the valve (or the drain) of a tub or shower.
 * Each is measured once from its own tape point, the nearest corner or door casing, or centered on its tub or
 * shower; the things that work off it (the sink's drain and supplies, sconces and light; the toilet's supply; the
 * head, handheld and spout) are measured off the centerline. Outlets and switches go to the nearest corner, door
 * casing or side of the vanity. Heights AFF up the left for the trade's things only.
 */
import type { Item, JobDoc, Wall } from '../data/model';
import { formatInches } from '../lib/inches';
import { casingShown, toiletCenter } from './items';
import { VALVE_SET, endSpan, isPoint, kindOf, pointInfo, type PointKind, type Trade } from './points';

/**
 * A run of dimensions: its stops, left to right, and the height it's drawn at (owner, Dec 30: "closer to what is
 * being measured would be more useful"): a point's spot at the point's own height, a master centerline's tape run
 * just above its things.
 */
export interface Chain {
  xs: number[];
  /** AFF it's drawn at, on the wall. */
  at: number;
}

/** A height up the left: AFF, where its dashed line goes, its name. */
export interface MepHeight {
  at: number;
  x: number;
  label: string;
}

/** A master centerline and its words: "℄ sink", and where it's measured from when that's off the drawing. */
export interface MasterCl {
  x: number;
  label: string;
}

/**
 * A thing said the way a lead would answer "where's the drain going?" (owner, Dec 31: "drain is 19″ AFF and 2″ left
 * of vanity CL"), for its tag: what and how high, then where along the wall.
 */
export interface Say {
  x: number;
  at: number;
  lines: [string, string];
}

export interface MepDims {
  heights: MepHeight[];
  chains: Chain[];
  cls: MasterCl[];
  says: Say[];
}

interface Ref {
  at: number;
  label: string;
}

/** The short names up the left (the column is narrow). */
const SHORT: Partial<Record<PointKind, string>> = {
  sinkDrain: 'Drain',
  sinkHot: 'Supply',
  sinkCold: 'Supply',
  toiletSupply: 'Toilet supply',
  valve: 'Valve',
  head: 'Shower head',
  handheld: 'Handheld',
  spout: 'Tub spout',
  outlet: 'Outlet',
  switch: 'Switch',
  light: 'Light box',
  register: 'Register',
};

const q = (x: number) => Math.round(x * 16) / 16;
/** A master centerline's tape run sits this far above the highest of its things. */
const LIFT = 6;
interface Spot {
  x: number;
  at: number;
}
const f = (x: number) => formatInches(q(x));

/**
 * The trade's dimensions on this wall. `items` are what the wall drawing draws (the design's things, the vanity's
 * own pieces and outlets); `from`/`to` the stretch shown (a detail's zone, or the whole wall).
 */
export function mepDims(doc: JobDoc, wall: Wall, items: Item[], trades: readonly Trade[], from = 0, to = wall.length): MepDims {
  const W = wall.length;
  const on = (t: Trade) => trades.includes(t);
  const inView = (x: number) => x >= from - 0.5 && x <= to + 0.5;
  const heights: MepHeight[] = [];
  const chains: Chain[] = [];
  const cls: MasterCl[] = [];
  const says: Say[] = [];
  const claimed = new Set<string>();
  const pts = items.filter((it) => isPoint(it) && it.status !== 'remove' && pointInfo(it).place !== 'ceiling' && on(pointInfo(it).trade));

  // Tape points: the corners and each door's casing (or jamb with casings hidden).
  const refs: Ref[] = [
    { at: 0, label: 'left corner' },
    { at: W, label: 'right corner' },
  ];
  for (const d of items.filter((it) => it.type === 'door' && it.status !== 'remove')) {
    const c = casingShown(d);
    const word = c > 0 ? 'door casing' : 'door jamb';
    refs.push({ at: d.position - c, label: word }, { at: d.position + d.width + c, label: word });
  }
  const nearest = (x: number, extra: Ref[] = []): Ref =>
    [...refs, ...extra].filter((r) => r.at >= -0.01 && r.at <= W + 0.01).reduce((a, b) => (Math.abs(b.at - x) < Math.abs(a.at - x) ? b : a));

  /** A master centerline from its tape point, just above its things, and each height's things off it at that height. */
  const master = (x: number, name: string, ref: Ref | { a: Ref; b: Ref; words: string }, off: Spot[], above = 0, ownTag = true) => {
    const top = Math.max(above, ...off.map((o) => o.at)) + LIFT;
    if ('words' in ref) {
      chains.push({ xs: [ref.a.at, x, ref.b.at], at: top });
      cls.push({ x, label: `℄ ${name} ${ref.words}` });
    } else {
      chains.push({ xs: [ref.at, x].sort((a, b) => a - b), at: top });
      // Off the drawing (a detail zoomed past it): the label says where the tape goes (owner, Dec 24).
      cls.push({ x, label: inView(ref.at) ? `℄ ${name}` : `℄ ${name} ${f(Math.abs(x - ref.at))} from ${ref.label}` });
      if (ownTag) says.push({ x, at: Infinity, lines: [`${name[0]!.toUpperCase()}${name.slice(1)} ℄ is ${f(Math.abs(x - ref.at))}`, `from the ${ref.label}`] });
    }
    for (const at of [...new Set(off.map((o) => q(o.at)))]) {
      const xs = [...new Set([x, ...off.filter((o) => q(o.at) === at).map((o) => o.x)].map(q))].sort((a, b) => a - b);
      if (xs.length > 1) chains.push({ xs, at });
    }
  };
  const spot = (p: Item): Spot => ({ x: p.position, at: p.elevation ?? 0 });
  /** Where along the wall, off a centerline: "on the sink ℄", "2″ left of the sink ℄". */
  const offCl = (x: number, c: number, name: string) => (Math.abs(x - c) < 1 / 32 ? `on the ${name} ℄` : `${f(Math.abs(x - c))} ${x < c ? 'left' : 'right'} of the ${name} ℄`);
  const say = (x: number, at: number, a: string, b: string) => says.push({ x, at, lines: [a, `and ${b}`] });
  const high = (p: Item) => (pointInfo(p).place === 'wall' ? `${f(p.elevation ?? 0)} AFF` : 'in the floor');
  /** A thing off its centerline. A pair at one height with one name (the supplies) said once. */
  const sayOff = (ps: Item[], c: number, cname: string, nameOf: (p: Item) => string) => {
    const done = new Set<Item>();
    for (const p of ps) {
      if (done.has(p)) continue;
      const k = kindOf(p);
      const twin = (k === 'sinkHot' || k === 'sinkCold') && ps.find((o) => o !== p && !done.has(o) && (kindOf(o) === 'sinkHot' || kindOf(o) === 'sinkCold') && Math.abs((o.elevation ?? 0) - (p.elevation ?? 0)) < 1 / 16);
      if (twin) {
        done.add(p).add(twin);
        const mid = (p.position + twin.position) / 2;
        say(Math.max(p.position, twin.position), p.elevation ?? 0, `Supply lines are ${f(p.elevation ?? 0)} AFF`, `${f(Math.abs(p.position - twin.position))} apart, ${Math.abs(mid - c) < 1 / 32 ? `centered on the ${cname} ℄` : `centered ${offCl(mid, c, cname)}`}`);
        continue;
      }
      done.add(p);
      say(p.position, p.elevation ?? 0, `${nameOf(p)} is ${high(p)}`, offCl(p.position, c, cname));
    }
  };
  const height = (p: Item) => {
    const info = pointInfo(p);
    if (info.place === 'wall') heights.push({ at: p.elevation ?? 0, x: p.position, label: SHORT[kindOf(p)] ?? info.name });
  };

  // The vanity: the sink's centerline (each sink's), its drain and supplies; its light and sconces with Electrical.
  for (const v of items.filter((it) => it.type === 'vanity' && it.status !== 'remove')) {
    const x0 = v.position;
    const x1 = v.position + v.width;
    const at = Array.isArray(v.props.sinkAt) && v.props.sinkAt.length ? (v.props.sinkAt as number[]).map((a) => x0 + a) : [x0 + v.width / 2];
    const mine = pts.filter((p) => (p.props.of === v.id || (p.position >= x0 - 0.5 && p.position <= x1 + 0.5)) && ['sinkDrain', 'sinkHot', 'sinkCold', 'light'].includes(kindOf(p)));
    const lamps = on('electrical') ? items.filter((it) => ((it.type as string) === 'sconce' || (it.type as string) === 'vanity-light') && it.position + it.width / 2 >= x0 - 24 && it.position + it.width / 2 <= x1 + 24) : [];
    const wallFaucet = on('plumbing') && v.props.faucetWall === true && typeof v.props.spout === 'number';
    // With Plumbing on the sink's centerline shows even before its drain and supplies are placed.
    if (!mine.length && !lamps.length && !wallFaucet && !on('plumbing')) continue;
    for (const p of mine) {
      claimed.add(p.id);
      height(p);
    }
    for (const l of lamps) heights.push({ at: l.elevation ?? 0, x: l.position + l.width / 2, label: (l.type as string) === 'sconce' ? 'Sconce' : 'Light' });
    if (wallFaucet) heights.push({ at: v.props.spout as number, x: at[0]!, label: 'Wall faucet' });
    at.forEach((c, i) => {
      const near = mine.filter((p) => at.length === 1 || Math.abs(p.position - c) <= Math.abs(p.position - (at[1 - i] ?? c)));
      const lampsHere = i === 0 ? lamps : [];
      const top = typeof v.height === 'number' ? v.height : 32;
      // The light and sconces are far above the drain and supplies: the tape run sits over the sink's own things.
      const lampSpots = lampsHere.map((l) => ({ x: l.position + l.width / 2, at: l.elevation ?? 0 }));
      master(c, at.length > 1 ? `sink ${i + 1}` : 'sink', nearest(c), [...near.map(spot), ...(wallFaucet && i === 0 ? [{ x: c, at: v.props.spout as number }] : [])], near.length ? 0 : top);
      for (const ls of lampSpots) if (Math.abs(ls.x - c) > 1 / 32) chains.push({ xs: [c, ls.x].map(q).sort((a, b) => a - b), at: ls.at });
      const cname = at.length > 1 ? `sink ${i + 1}` : 'sink';
      sayOff(near, c, cname, (p) => ({ sinkDrain: 'Drain', sinkHot: 'Hot supply', sinkCold: 'Cold supply', light: 'Light box' })[kindOf(p) as string] ?? pointInfo(p).name);
      if (wallFaucet && i === 0) say(c, v.props.spout as number, `Wall faucet spout is ${f(v.props.spout as number)} AFF`, `on the ${cname} ℄`);
      const sconces = lampsHere.filter((l) => (l.type as string) === 'sconce');
      if (sconces.length === 2) {
        const [a, b] = sconces.map((l) => l.position + l.width / 2).sort((m, n) => m - n) as [number, number];
        say(b, sconces[0]!.elevation ?? 0, `Sconces are ${f(sconces[0]!.elevation ?? 0)} AFF`, `${f(b - a)} apart, ${Math.abs((a + b) / 2 - c) < 1 / 32 ? `centered on the ${cname} ℄` : `centered ${offCl((a + b) / 2, c, cname)}`}`);
      } else for (const l of sconces) say(l.position + l.width / 2, l.elevation ?? 0, `Sconce is ${f(l.elevation ?? 0)} AFF`, offCl(l.position + l.width / 2, c, cname));
      for (const l of lampsHere.filter((x) => (x.type as string) === 'vanity-light')) say(l.position + l.width / 2, l.elevation ?? 0, `Vanity light is ${f(l.elevation ?? 0)} AFF`, offCl(l.position + l.width / 2, c, cname));
    });
  }

  // The toilet: its centerline (the flange's) and its supply.
  if (on('plumbing')) {
    for (const t of items.filter((it) => it.type === 'toilet' && it.status !== 'remove')) {
      const c = toiletCenter(t);
      const mine = pts.filter((p) => (p.props.of === t.id || Math.abs(p.position - c) <= t.width / 2 + 6) && (kindOf(p) === 'toiletSupply' || kindOf(p) === 'flange'));
      for (const p of mine) {
        claimed.add(p.id);
        height(p);
      }
      const tr = nearest(c);
      master(c, 'toilet', tr, mine.filter((p) => pointInfo(p).place === 'wall').map(spot), 12, false);
      // The centerline and the flange in one (owner, Dec 31: "they essentially say the same thing and no one is looking
      // at the flange in elevation"): "Toilet centerline is 40″ from the right corner and 12″ off the wall".
      const ri = typeof t.props.roughIn === 'number' ? t.props.roughIn : 12;
      say(c, 0, `Toilet centerline is ${f(Math.abs(c - tr.at))} from the ${tr.label}`, `${f(ri)} off the wall`);
      for (const p of mine) if (kindOf(p) !== 'flange') sayOff([p], c, 'toilet', () => 'Toilet supply');
    }
  }

  // A tub or shower: the valve's centerline (or the drain's), centered on it when it is, and the head, handheld and
  // spout off it (owner, Dec 24: "the distance between the edge of the curb ... and the finished surface of the tiled
  // wall").
  if (on('plumbing')) {
    for (const fx of doc.items.filter((it) => (it.type === 'tub' || it.type === 'shower') && it.status !== 'remove')) {
      let a: number;
      let b: number;
      let curbSide: 'a' | 'b' | null = null;
      if (fx.wallId === wall.id) {
        a = fx.position;
        b = fx.position + fx.width;
      } else {
        const e = (['left', 'right'] as const).map((sd) => ({ sd, e: endSpan(doc, fx, sd) })).find((x) => x.e?.wallId === wall.id);
        if (!e?.e) continue;
        a = e.e.a;
        b = e.e.b;
        // A left end meets this wall's right corner: the room side, the curb, is toward the left.
        curbSide = e.sd === 'left' ? 'a' : 'b';
      }
      const mine = pts.filter((p) => !claimed.has(p.id) && (p.props.of === fx.id || (p.position >= a - 0.5 && p.position <= b + 0.5)) && (VALVE_SET.includes(kindOf(p)) || kindOf(p) === 'tubDrain' || kindOf(p) === 'showerDrain'));
      if (!mine.length) continue;
      for (const p of mine) {
        claimed.add(p.id);
        height(p);
      }
      const m = mine.find((p) => kindOf(p) === 'valve') ?? mine.find((p) => kindOf(p) === 'showerDrain' || kindOf(p) === 'tubDrain') ?? mine[0]!;
      const x = m.position;
      const what = kindOf(m) === 'valve' ? 'valve' : 'drain';
      const end = fx.type === 'tub' ? 'tub end' : curbSide ? 'curb' : 'shower end';
      const ea: Ref = { at: a, label: curbSide === 'a' ? (fx.type === 'shower' && fx.props.curb !== 'curbless' ? 'curb' : end) : curbSide ? 'tiled wall' : end };
      const eb: Ref = { at: b, label: curbSide === 'b' ? (fx.type === 'shower' && fx.props.curb !== 'curbless' ? 'curb' : end) : curbSide ? 'tiled wall' : end };
      const off = mine.filter((p) => p !== m && pointInfo(p).place === 'wall').map(spot);
      const kind = fx.type === 'tub' ? 'Tub' : 'Shower';
      const nameV = (p: Item) => ({ valve: `${kind} valve`, head: 'Shower head', handheld: 'Handheld', spout: 'Tub spout', tubDrain: 'Tub drain', showerDrain: 'Shower drain' })[kindOf(p) as string] ?? pointInfo(p).name;
      const sayM = (where: string) => say(m.position, m.elevation ?? 0, `${nameV(m)} is ${high(m)}`, where);
      if (Math.abs(x - (a + b) / 2) < 0.5) {
        const words = curbSide && fx.type === 'shower' && fx.props.curb !== 'curbless' ? 'centered between curb and wall' : `centered on the ${fx.type}`;
        master(x, what, { a: ea, b: eb, words }, off, m.elevation ?? 0);
        sayM(words.replace('between curb', 'between the curb'));
      } else {
        const r = nearest(x, [ea, eb]);
        master(x, what, r, off, m.elevation ?? 0, false); // the valve's own tag says where its ℄ is
        sayM(`${f(Math.abs(x - r.at))} from the ${r.label}`);
      }
      // The rest of the set, off the valve's (or drain's) centerline.
      sayOff(mine.filter((p) => p !== m), x, what, nameV);
    }
  }

  // Everything else of the trade: to the nearest corner, door casing or side of the vanity (owner's rule for outlets
  // and switches).
  const sides: Ref[] = items.filter((it) => it.type === 'vanity' && it.status !== 'remove').flatMap((v) => [
    { at: v.position, label: 'vanity side' },
    { at: v.position + v.width, label: 'vanity side' },
  ]);
  for (const p of pts) {
    if (claimed.has(p.id)) continue;
    height(p);
    const r = nearest(p.position, sides);
    if (Math.abs(r.at - p.position) > 1 / 32) chains.push({ xs: [r.at, p.position].sort((x, y) => x - y), at: p.elevation ?? 0 });
    say(p.position, p.elevation ?? 0, `${pointInfo(p).name} is ${high(p)}`, Math.abs(r.at - p.position) < 1 / 32 ? `at the ${r.label}` : `${f(Math.abs(r.at - p.position))} from the ${r.label}`);
  }

  // A detail lists only what's inside its break lines.
  return { heights: heights.filter((h) => inView(h.x)), chains, cls, says: says.filter((x) => inView(x.x)) };
}
