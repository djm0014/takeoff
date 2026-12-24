/**
 * Drawings (owner, Dec 1–2, 2026): the job's sheets, made from the job as it
 * stands, so they're never out of date. Each sheet is shown on the phone (fit
 * to the screen) and printed on 8½×11 at a real scale with a scale bar and a
 * title block (filler for now).
 *
 * Sheets: P-1 floor plan, P-2 existing and demo, then an elevation for every
 * wall with a vanity (E-…, the vanity wall's elevation with what was added on
 * it) or a tile layout (the tile elevation).
 */
import { wallName } from '../plan/wallNames';
import type { Id, JobDoc } from '../data/model';
import type { Frame } from './notes';
import { cRv } from '../tile/solve';
import { planChanges } from '../plan/changes';
import { drawPlan } from '../plan/draw';
import { drawExisting, existingOn } from '../plan/elevation';
import { drawVanityZone } from '../plan/vanityZone';
import { drawValveZone } from '../plan/valveZone';
import { tileBuilderOn } from '../settings/tileBuilder';
import { framing } from '../plan/framing';
import { isPoint, pointInfo } from '../plan/points';
import { geometry, minorWall, roomWalls } from '../plan/room';
import { STEPS as TILE_STEPS } from '../tile/fields';
import { readTile } from '../tile/bind';
import { drawTile } from '../tile/draw';
import { layout } from '../tile/solve';
import { vanityItemOf } from '../vanity/bind';
import { drawSection, sectionsOf } from '../plan/sections';
import { syncVanityLooks } from '../vanity/extras';

export interface Sheet {
  /** P-1, P-2, E-1… */
  code: string;
  title: string;
  sub: string;
  /** Full SVG text, its coordinates in inches. */
  svg: string;
  /** The class the drawing's styles hang on (plan-svg for the plan; the others style their own svg). */
  wrap: string;
  /** The wall it's of, for elevations. */
  wallId?: Id;
  /** Nothing on it yet (a plumbing plan with no plumbing): starts left out of the set. */
  empty?: boolean;
  kind: 'plan' | 'demo' | 'plumbing' | 'electrical' | 'mechanical' | 'framing' | 'existing' | 'vanity' | 'tile' | 'section' | 'detail' | 'notes';
  /** A section's cut, for its key in the set. */
  sectionId?: Id;
  /** Where its notes are, and how they map onto the drawing. */
  frame: Frame;
}

/** The viewBox of an SVG string: [x, y, w, h] in inches. */
export function viewBoxOf(svg: string): [number, number, number, number] {
  const m = /viewBox="([^"]+)"/.exec(svg);
  const v = (m?.[1] ?? '0 0 100 100').trim().split(/[\s,]+/).map(Number);
  return [v[0] ?? 0, v[1] ?? 0, v[2] ?? 100, v[3] ?? 100];
}

export function jobSheets(doc: JobDoc): Sheet[] {
  syncVanityLooks(doc); // the vanity builder's sink type on the plan's vanity (owner, Dec 19)
  const room = doc.rooms[0];
  if (!room) return [];
  const walls = roomWalls(doc, room.id);
  if (walls.length < 1) return [];
  const out: Sheet[] = [];
  let g;
  try {
    g = geometry(doc, room.id);
  } catch {
    return [];
  }
  const plan = (view: 'design' | 'demo' | 'framing', points: 'all' | 'plumbing' | 'electrical' | 'mechanical' | 'none', moves?: 'plumbing' | 'electrical' | 'mechanical') =>
    drawPlan({
      room: g,
      walls,
      items: doc.items,
      view,
      zones: [],
      showDims: true,
      demoFloor: !!room.demoFloor,
      highlightWall: null,
      labels: false,
      bulkheadLabels: true,
      points,
      // Section cuts on the floor plan (owner, Dec 17).
      sections: view === 'design' && points === 'none' ? sectionsOf(doc) : undefined,
      framing: view === 'framing' && g.closed && !g.problems.length ? framing(g, walls, doc.items) : undefined,
      // The plumbing and electrical plans show what moves (existing → new) and what's new.
      moves: moves
        ? planChanges(doc)
            .list.filter((c) => c.trade === moves && (c.action === 'move' || c.action === 'new'))
            .map((c) => ({ from: c.from, to: c.to, kind: c.action as 'move' | 'new' }))
        : undefined,
    });
  const P = { spot: { on: 'plan' as const } };
  out.push({ code: 'P-1', title: 'Floor plan', sub: 'Walls, fixtures, dimensions', svg: plan('design', 'none'), wrap: 'plan-svg', kind: 'plan', frame: P });
  out.push({ code: 'P-2', title: 'Existing and demo', sub: 'What comes out, what stays', svg: plan('demo', 'all'), wrap: 'plan-svg', kind: 'demo', frame: P });
  // No plumbing or electrical points on the job: that plan has nothing on it and starts left out (focus.md step 6).
  const hasTrade = (t: 'plumbing' | 'electrical') => doc.items.some((i) => isPoint(i) && pointInfo(i).trade === t);
  out.push({ code: 'P-3', title: 'Plumbing plan', sub: 'Drains, supplies, valves: new and moved', svg: plan('design', 'plumbing', 'plumbing'), wrap: 'plan-svg mep-on', kind: 'plumbing', frame: P, empty: !hasTrade('plumbing') });
  out.push({ code: 'P-4', title: 'Electrical plan', sub: 'Boxes, outlets, switches: new and moved', svg: plan('design', 'electrical', 'electrical'), wrap: 'plan-svg mep-on', kind: 'electrical', frame: P, empty: !hasTrade('electrical') });
  // Mechanical (Dec 4: MEP), only when the job has a fan or register: after the others, so their numbers don't change.
  const mech = doc.items.some((i) => isPoint(i) && pointInfo(i).trade === 'mechanical');
  if (g.closed && !g.problems.length) out.push({ code: 'P-5', title: 'Framing plan', sub: 'Studs, plates, blocking', svg: plan('framing', 'none'), wrap: 'plan-svg', kind: 'framing', frame: P });
  if (mech) out.push({ code: `P-${out.length + 1}`, title: 'Mechanical plan', sub: 'Exhaust fan, registers', svg: plan('design', 'mechanical', 'mechanical'), wrap: 'plan-svg mep-on', kind: 'mechanical', frame: P });

  let e = 0;
  walls.forEach((w, k) => {
    const n = k + 1;
    // A partition's 4 1/2″ end gets no sheet unless something is on it (owner, Dec 9).
    if (minorWall(doc, w)) return;
    // Named from what's on it, or the owner's name (Dec 9); the number stays under it.
    const nm = wallName(doc, w);
    const sub = (t: string) => (nm === `Wall ${n}` ? t : `Wall ${n} · ${t.charAt(0).toLowerCase()}${t.slice(1)}`);
    // The wall as found, when anything is on it (owner, Dec 2: the complete set).
    if (existingOn(doc, w).length) {
      try {
        const d = drawExisting(doc, w, room.ceilingHeight);
        const svg = `<svg class="ex-svg" viewBox="${d.vb}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Wall ${n} existing">${d.svg}</svg>`;
        out.push({ code: `E-${++e}`, title: `${nm} · Existing`, sub: sub('As found, with its plumbing and electrical'), svg, wrap: 'ex-wrap', wallId: w.id, kind: 'existing', frame: { spot: { on: 'wall', wallId: w.id }, H: room.ceilingHeight } });
      } catch {
        /* left off */
      }
    }
    // A vanity wall as designed: the one wall drawing, whole, with its heights (Dec 24, details-plan step 7: the
    // vanity builder's own drawing retired). The vanity zone's D sheet carries the full set of numbers; this one is
    // the context (owner: "the E sheets show context and are still important").
    if (vanityItemOf(doc, w.id)) {
      try {
        const d = drawExisting(doc, w, room.ceilingHeight, { design: true, dims: true, plates: true });
        const svg = `<svg class="ex-svg" viewBox="${d.vb}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Wall ${n} design">${d.svg}</svg>`;
        out.push({ code: `E-${++e}`, title: `${nm} · Design`, sub: sub('As designed, with its heights'), svg, wrap: 'ex-wrap', wallId: w.id, kind: 'vanity', frame: { spot: { on: 'wall', wallId: w.id }, H: room.ceilingHeight } });
      } catch {
        /* a vanity wall that can't be drawn yet is left off */
      }
    }
    // The tile builder's sheets only while it's switched on (Dec 18).
    if (w.tileLayout && tileBuilderOn()) {
      try {
        const { S, ui } = readTile(doc, w.id);
        if (ui.cur < TILE_STEPS.length - 1) return;
        const L = layout(S, ui.optIdx, ui);
        if (!L) return;
        const d = drawTile(L.S, L.r);
        const svg = `<svg class="tile-svg" viewBox="${d.vb}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Wall ${n} tile layout">${d.h}</svg>`;
        out.push({ code: `E-${++e}`, title: `${nm} · Tile layout`, sub: sub('Tile layout and courses'), svg, wrap: 'tile-wrap', wallId: w.id, kind: 'tile', frame: { spot: { on: 'wall', wallId: w.id }, H: Math.max(L.S.ceilL, cRv(L.S)), xOff: 0.5 } });
      } catch {
        /* left off until its tile setup is finished */
      }
    }
  });
  // Sections (owner, Dec 17): each cut as found and as designed (owner, Dec 18: "Existing is also important").
  let sn = 0;
  for (const cut of sectionsOf(doc)) {
    for (const design of [false, true]) {
      const d = drawSection(doc, cut, design);
      if (!d) continue;
      const word = design ? 'Design' : 'Existing';
      const svg = `<svg class="sc-svg" viewBox="${d.vb}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Section ${cut.name}, ${word.toLowerCase()}">${d.svg}</svg>`;
      out.push({ code: `S-${++sn}`, title: `${cut.name}–${cut.name} · ${word}`, sub: design ? 'Section as designed: what it cuts, and past the cut' : 'Section as found: what it cuts, and past the cut', svg, wrap: 'sc-wrap', kind: 'section', sectionId: `${cut.id}:${design ? 'design' : 'existing'}`, frame: { spot: { on: 'plan' } } });
    }
  }
  // Details (owner, Dec 24: "the vanity and shower zone will be their own sheets as details. the E sheets show
  // context and are still important"): D-n, the vanity zone of each vanity wall, fully dimensioned, at its own scale.
  let dn = 0;
  walls.forEach((w, k) => {
    if (!vanityItemOf(doc, w.id)) return;
    try {
      const z = drawVanityZone(doc, w, room.ceilingHeight, { dims: true, lines: true });
      if (!z) return;
      const nm = wallName(doc, w);
      const n = k + 1;
      const svg = `<svg class="ex-svg" viewBox="${z.vb}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Wall ${n} vanity zone">${z.svg}</svg>`;
      out.push({ code: `D-${++dn}`, title: `${nm} · Vanity zone`, sub: `${nm === `Wall ${n}` ? '' : `Wall ${n} · `}Vanity detail: heights, centerlines, rough-in`, svg, wrap: 'ex-wrap', wallId: w.id, kind: 'detail', frame: { spot: { on: 'wall', wallId: w.id }, H: room.ceilingHeight } });
    } catch {
      /* a vanity that can't be worked out yet is left off */
    }
  });
  // The shower valve wall of each tub or shower (Dec 24, details-plan step 6): valve, head, handheld, spout.
  walls.forEach((w, k) => {
    try {
      const z = drawValveZone(doc, w, room.ceilingHeight, { dims: true, lines: true });
      if (!z) return;
      const nm = wallName(doc, w);
      const n = k + 1;
      const what = z.zone.fixture.type === 'tub' ? 'Tub' : 'Shower';
      const svg = `<svg class="ex-svg" viewBox="${z.vb}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Wall ${n} ${what.toLowerCase()} valve">${z.svg}</svg>`;
      out.push({ code: `D-${++dn}`, title: `${nm} · ${what} valve`, sub: `${nm === `Wall ${n}` ? '' : `Wall ${n} · `}Valve detail: valve, head, spout, AFF and off the valve${z.zone.typical ? ' (usual spots, not placed yet)' : ''}`, svg, wrap: 'ex-wrap', wallId: w.id, kind: 'detail', sectionId: `valve:${w.id}`, // its own key in the set (a wall can have both details)
         frame: { spot: { on: 'wall', wallId: w.id }, H: room.ceilingHeight } });
    } catch {
      /* left off */
    }
  });
  return out;
}

/* ---------- printing (8½×11 to start; bigger paper from Settings) ---------- */

/** Architect's scales, inches on paper per foot, largest first. */
export const SCALES: [number, string][] = [
  [3, "3″ = 1'-0″"],
  [1.5, "1½″ = 1'-0″"],
  [1, "1″ = 1'-0″"],
  [0.75, "¾″ = 1'-0″"],
  [0.5, "½″ = 1'-0″"],
  [0.375, "⅜″ = 1'-0″"],
  [0.25, "¼″ = 1'-0″"],
  [0.1875, "³⁄₁₆″ = 1'-0″"],
  [0.125, "⅛″ = 1'-0″"],
];

/** Room for the drawing on a letter page (inches), after margins and the title block. */
export const AREA = {
  landscape: { w: 7.6, h: 6.9 },
  portrait: { w: 7.3, h: 7.9 },
};

export interface Fit {
  orientation: 'landscape' | 'portrait';
  /** Paper inches per foot. */
  perFoot: number;
  label: string;
  /** Size of the drawing on paper, inches. */
  w: number;
  h: number;
}

/**
 * The biggest standard scale the drawing fits at, and the page turned the way
 * that allows it (landscape when it's a tie and the drawing is wider than tall).
 */
export function fitSheet(widthIn: number, heightIn: number, area: Record<'landscape' | 'portrait', { w: number; h: number }> = AREA, mode: 'scale' | 'fit' = 'scale'): Fit {
  const best = (o: 'landscape' | 'portrait') => {
    const a = area[o];
    if (mode === 'fit') {
      // As big as the page allows (owner, Dec 11: "max out the drawing").
      const pf = Math.min((a.w * 12) / Math.max(widthIn, 1), (a.h * 12) / Math.max(heightIn, 1));
      return { orientation: o, perFoot: pf, label: 'Not to scale', w: (widthIn * pf) / 12, h: (heightIn * pf) / 12 } as Fit;
    }
    const s = SCALES.find(([pf]) => (widthIn * pf) / 12 <= a.w && (heightIn * pf) / 12 <= a.h) ?? SCALES[SCALES.length - 1]!;
    return { orientation: o, perFoot: s[0], label: s[1], w: (widthIn * s[0]) / 12, h: (heightIn * s[0]) / 12 } as Fit;
  };
  const L = best('landscape');
  const P = best('portrait');
  if (L.perFoot > P.perFoot) return L;
  if (P.perFoot > L.perFoot) return P;
  return widthIn >= heightIn ? L : P;
}

/** The notes page (N-1), when there are open notes: a key plan with the plan's bubbles, and every open note. */
export function notesSheet(sheets: Sheet[], openCount: number): Sheet | null {
  const p1 = sheets.find((s) => s.kind === 'plan');
  if (!p1 || !openCount) return null;
  return { ...p1, code: 'N-1', title: 'Notes', sub: `${openCount} open note${openCount === 1 ? '' : 's'}, with a key plan`, kind: 'notes' };
}

/** A sheet's lasting name, for leaving it out of the set (its code can change as walls are added). */
export const sheetKey = (s: Sheet): string => `${s.kind}:${s.sectionId ?? s.wallId ?? ''}`;

/** In the printed set: not left out by hand, and an empty sheet only once put back in by hand. */
export function inSet(doc: { sheetsOff?: string[]; sheetsOn?: string[] }, s: Sheet): boolean {
  const k = sheetKey(s);
  if (doc.sheetsOff?.includes(k)) return false;
  return !s.empty || !!doc.sheetsOn?.includes(k);
}

/** Put a sheet in the set or leave it out. */
export function setInSet(doc: { sheetsOff?: string[]; sheetsOn?: string[] }, s: Sheet, on: boolean): void {
  const k = sheetKey(s);
  const off = new Set(doc.sheetsOff ?? []);
  const yes = new Set(doc.sheetsOn ?? []);
  off.delete(k);
  yes.delete(k);
  if (on && s.empty) yes.add(k);
  if (!on && !s.empty) off.add(k);
  doc.sheetsOff = [...off];
  if (yes.size) doc.sheetsOn = [...yes];
  else delete doc.sheetsOn;
}
