/**
 * Floor plan: the room, its walls, and the doors, windows and fixtures on
 * them, with existing and design views and clearance checks.
 *
 * The room is entered by walking it: start in a corner, enter each wall's
 * length and the turn to the next. Everything is stored on the shared job
 * record, so the wall screens see the same walls and items.
 */
import { curbOpening, fitCurb, fullCurb } from '../plan/curb';
import { SHOWER_GLASS, showerSetup, type ShowerGlass } from '../plan/library';
import { onLeaveBuild } from '../lib/buildHistory';
import { demoList, demoText } from '../plan/demo';
import { VIEW_ICONS, itemIcon, namedIcon } from '../plan/icons';
import { noteSaves, undoStack } from '../lib/undo';
import { pullPanel } from './pullPanel';
import { popMenu } from './buildRail';
import { buildBar, colBtn, mepShows, mepTool, mirrorBtn, moreMenu, rail, undoTools, viewHead } from './buildRail';
import { designPart } from './wallScreen';
import { NO_CHANGE, changesText, planChanges, type ChangeAction } from '../plan/changes';
import { HANDHELD_OFFSET, POINTS, SWITCHED, POINT_STATUS, TYPICAL, defaultPoints, isPoint, kindOf, moveValve, newPoint, valveSpotOf, valveSpots, pointInfo, pointName, pointsOf, type PointKind } from '../plan/points';
import { newId, type Item, type ItemStatus, type JobDoc, type Room, type SectionCut, type StudSize, type Wall } from '../data/model';
import { jobs } from '../data/storage';
import { autosave } from '../lib/autosave';
import { h, icon, ICONS, menuButton, toast, doneButton } from '../lib/dom';
import { buildCard, buildRow, type ToolRow } from './buildRow';
import { formatInches, parseInches } from '../lib/inches';
import { keypadAttrs, keypadHeight, onKeypadChange } from '../lib/keypad';
import { runChecks, type Check } from '../plan/checks';
import { measureTargets, snapPoint, studToStud, toFaceWall } from '../plan/measure';
import { AIM_ABOVE_PX, MEASURE_SNAP_PX, crosshairSvg, measureTool } from './measureTool';
import { mepGroups, thingRows, wallRows, type ReadRow } from '../plan/readout';
import { pointDetailBox } from './pointDetails';
import { drawPlan, visibleIn, type PlanView } from '../plan/draw';
import { blockingText, framing } from '../plan/framing';
import { pointInPolygon, toLocal, toPlan, type Pt, type RoomGeom } from '../plan/geometry';
import { autoSwitch, controlsOf, isSwitched, switchesFor, toggleControl } from '../plan/switchLegs';
import {
  CHOICE_FIELDS,
  curbRun,
  ITEM_NAMES,
  NUMBER_FIELDS,
  doorSize,
  isFixture,
  isPlanItem,
  itemName,
  roughIn,
  toiletCenter,
  newPlanItem,
  type PlanItemType,
} from '../plan/items';
import { fitWallToWall, FIT_RANGE, nearestWall, placeAt } from '../plan/place';
import { addSection, cutLine, sectionsOf } from '../plan/sections';
import { pick, type Picked } from '../plan/pick';
import { jobSheets } from '../drawings/sheets';
import { tileBuilderOn } from '../settings/tileBuilder';
import { BULKHEAD_DROP, BULKHEAD_MIN, BULKHEAD_OUT, closeOutline, fitBulkheads, outlineOnWall, shapeOf, squareFrom } from '../plan/bulkheads';
import { closing, gapFixes, walkSvg, type GapFix } from '../plan/walk';
import { openRoomSketch } from './roomSketch';
import { panZoom, type PanZoom, type ViewBox } from '../lib/panzoom';
import { feetInches, lengthField, TOO_SHORT } from './feetInches';
import { freshVanityWall, readVanity, vanityItemOf, writeVanity } from '../vanity/bind';
import { FIELDS, STEPS, floatBottom, type PicsField, type VanityD } from '../vanity/settings';
import { hungKind, setVanityKind, vanityKind, type VanityKind } from '../vanity/pics';
import { vanityPics } from '../vanity/objSheet';
import { startOf } from '../settings/myNumbers';
import { setTape, tapeLength } from '../plan/toTile';
import { toTileChoice } from './toTileChoice';
import { takeHandoff } from './handoff';
import { glassTopStart, partitionShower } from '../plan/ponyCap';
import { addPartition, deleteWall, ensureRoom, findPartition, geometry, insertWall, makeRectangle, partitionSpot, removePartition, roomWalls, rotateRoom, setPartition, squareGap, type Partition } from '../plan/room';
import { href } from '../router';
import { autoWallName, wallName } from '../plan/wallNames';
import { topbar } from './shell';
import { bubblesSvg, notesOf, withBubbles } from '../drawings/notes';
import { viewBoxOf } from '../drawings/sheets';
import { syncVanityLooks } from '../vanity/extras';

const HINTS: Record<PlanView, string> = {
  demo: 'Tap what comes out: a fixture, mirror, door or window (tap again: it stays). Tap a wall: gut to the studs, again: the wall comes out, again: it stays. Tap a plumbing point to cap it; points left alone stay for the new work to tie into.',
  existing:
    'Existing conditions as measured. Walls are numbered in the order you walked them; distances run from the left corner as you face each wall from inside the room. Drag a fixture, door or window to slide it along its wall.',
  design:
    'Existing items stay, new items show in orange, removed items are dashed. Shaded areas are the clear floor space checked below. Drag to try other locations.',
  framing:
    'Framing for the design: 2×4 or 2×6 studs at 16″ OC from the left end of each plate, single top plate, king and jack studs at openings. Orange bars are blocking. Layout assumes framing ½″ behind the finished face.',
};

const STATUS_OPTIONS: [ItemStatus, string][] = [
  ['existing', 'Existing'],
  ['new', 'New'],
  ['remove', 'Remove'],
];

/** Wide, short screens (a phone on its side, a tablet) get the drawing beside the fields. */
const landscape = matchMedia('(orientation: landscape) and (min-width: 600px)');

/* ---------- drawing size, remembered on this device ---------- */

type PlanSize = 'small' | 'half' | 'large' | 'hidden';
const SIZE_KEY = 'bathroom-tools:plan-size';
function loadPlanSize(): PlanSize {
  try {
    const v = localStorage.getItem(SIZE_KEY);
    // 'small' (the arrows, gone Dec 15) opens at half.
    if (v === 'large' || v === 'hidden') return v;
  } catch {
    /* storage blocked */
  }
  return 'half';
}
function savePlanSize(v: PlanSize): void {
  try {
    localStorage.setItem(SIZE_KEY, v);
  } catch {
    /* storage blocked */
  }
}

const DIMS_KEY = 'bathroom-tools:plan-dims';
function loadDims(): boolean {
  try {
    return localStorage.getItem(DIMS_KEY) !== 'off';
  } catch {
    return true;
  }
}
function saveDims(on: boolean): void {
  try {
    localStorage.setItem(DIMS_KEY, on ? 'on' : 'off');
  } catch {
    /* storage blocked */
  }
}

/** Extra touch area around each item in the drawing, in screen pixels. */
const TOUCH_PAD_PX = 12;
/** How far from the middle of a fingertip a tap reaches for a thing on the plan (Dec 18). */
const PICK_PX = 22;

/* ---------- small input pieces ---------- */

/** Cards whose More is open, by item id. */
const moreOpen = new Set<string>();

function chips<T extends string | number>(
  label: string,
  options: [T, string][],
  current: T,
  onPick: (v: T) => void,
): HTMLElement {
  return h(
    'div',
    { class: 'chips', role: 'radiogroup', 'aria-label': label },
    options.map(([v, text]) =>
      h('button', { type: 'button', role: 'radio', 'aria-checked': String(v === current), onclick: () => onPick(v) }, text),
    ),
  );
}

/** A small plan of each shower glass choice, for its button (Dec 27): walls, the front, the glass and the door's swing. */
function glassPic(v: ShowerGlass): string {
  const gl = (d: string) => `<path class="gp-glass" d="${d}"/>`;
  const sw = (d: string) => `<path class="gp-swing" d="${d}"/>`;
  let s = '<path class="gp-wall" d="M2 20V3H38V20"/>';
  if (v === 'none') s += '<path class="gp-open" d="M2 20H38"/>';
  else if (v === 'panel') s += gl('M2 20H24');
  else if (v === 'door') s += gl('M38 20L12.5 45.5') + sw('M2 20A36 36 0 0 0 12.5 45.5');
  else if (v === 'hinged') s += gl('M2 20H22M38 20V36') + sw('M22 20A16 16 0 0 0 38 36');
  else if (v === 'sliding') s += gl('M2 19H21M19 21H38');
  else s += '<rect class="gp-pony" x="2" y="18" width="20" height="4"/>' + gl('M2 20H22M38 20V36') + sw('M22 20A16 16 0 0 0 38 36');
  return `<svg viewBox="0 0 40 48" aria-hidden="true">${s}</svg>`;
}

const inchText = (v: number) => (v ? formatInches(v, { mark: false }) : '');
const VIEW_NAMES: Record<PlanView, string> = { existing: 'Existing', demo: 'Demo', framing: 'Framing', design: 'Design' };

/** A wall length the way the drawing labels it: 8'-0. */
const ftIn = (v: number) => formatInches(v, { mark: false, feet: v >= 24 });

/** Text input for inches; calls back only with valid numbers. */
function inchInput(label: string, value: number, onValue: (v: number) => void, attrs: Record<string, string> = {}): HTMLElement {
  const input = h('input', { type: 'text', autocomplete: 'off', value: inchText(value), ...keypadAttrs({ nudge: true }), ...attrs });
  input.addEventListener('input', () => {
    const v = input.value.trim() === '' ? 0 : parseInches(input.value);
    input.setAttribute('aria-invalid', String(v === null || v < 0));
    if (v !== null && v >= 0) onValue(v);
  });
  return h('label', { class: 'field' }, h('span', {}, label), input);
}

/** Feet and inches boxes for a wall length. */
/* ---------- the screen ---------- */

/** The plan's notes (made on the Drawings), as bubbles at their spots. */
function planNotes(doc: JobDoc, svg: string): string {
  const [, , w, hh] = viewBoxOf(svg);
  return withBubbles(svg, bubblesSvg(notesOf(doc).filter((x) => !x.archived), { spot: { on: 'plan' } }, Math.max(w, hh)));
}

export async function renderFloorPlan(root: HTMLElement, jobId: string, startView?: PlanView): Promise<void> {
  const store = jobs();
  let loaded: JobDoc | null = null;
  try {
    loaded = await store.get(jobId);
  } catch {
    toast('Could not open that job.', 'error');
  }
  if (!loaded) {
    root.replaceChildren(
      topbar('Job not found', { back: href({ name: 'jobs' }) }),
      h('main', {}, h('p', { class: 'empty' }, 'That job is not saved on this phone.')),
    );
    return;
  }
  const doc: JobDoc = loaded;
  syncVanityLooks(doc); // the vanity builder's sink type on the plan's vanity: a pedestal draws as one (owner, Dec 19)
  const hadRoom = doc.rooms.length > 0;
  const room: Room = ensureRoom(doc);

  let view: PlanView = startView ?? 'existing';
  let dragId: string | null = null;
  let lastWallId: string | null = null;
  /** What's being edited below the drawing, so the drawing can point it out. */
  let focusWallId: string | null = null;
  let focusItemId: string | null = null;
  /**
   * Walls and items folded down to one line (owner, Nov 29: "a 'finish wall' or 'finish vanity' would
   * collapse all entry fields to just 'Wall 1' and 'Vanity'"). Kept on this phone for the job.
   */
  const FOLD_KEY = `planFold:${jobId}`;
  const folded = new Set<string>(
    (() => {
      try {
        return JSON.parse(localStorage.getItem(FOLD_KEY) ?? '[]') as string[];
      } catch {
        return [];
      }
    })(),
  );
  const saveFold = () => {
    try {
      localStorage.setItem(FOLD_KEY, JSON.stringify([...folded].filter((id) => doc.walls.some((w) => w.id === id) || doc.items.some((i) => i.id === id))));
    } catch {
      /* private mode: folding lasts until the screen closes */
    }
  };
  const fold = (id: string) => {
    folded.add(id);
    saveFold();
    // Finished in the pull-up sheet: the sheet goes down too.
    if (sheetFor === id || sheetFor === 'wall:' + id) closeSheet();
    if (focusItemId === id) focusItemId = null;
    renderRoom();
    renderItems();
    renderPlan();
  };
  /** Open a folded card (and the fixture card a point sits in) so it can be shown. */
  const unfold = (id: string): boolean => {
    const it = doc.items.find((i) => i.id === id);
    const parent = it && typeof it.props.of === 'string' ? it.props.of : null;
    const hit = folded.delete(id) || (parent ? folded.delete(parent) : false);
    if (hit) {
      saveFold();
      renderRoom();
      renderItems();
    }
    return hit;
  };
  /**
   * Tap a wall's number or an item's icon: point it out on the drawing and fold or open its card
   * (owner, Nov 29: single tap; the Finish buttons stay).
   */
  const badgeTap = (id: string, wallId: string, isWall: boolean) => {
    const open = !folded.has(id);
    if (open) folded.add(id);
    else {
      folded.delete(id);
      const it = doc.items.find((i) => i.id === id);
      if (it && typeof it.props.of === 'string') folded.delete(it.props.of);
    }
    saveFold();
    focusWallId = wallId;
    focusItemId = isWall ? null : id;
    renderRoom();
    renderItems();
    renderPlan();
  };
  /** The icon button at the left of an item's card. */
  const iconBadge = (it: Item, name: string) => {
    const b = h('button', { class: 'item-icon', type: 'button', 'aria-label': `${name}: show it and ${folded.has(it.id) ? 'open' : 'fold'} its card`, onclick: () => badgeTap(it.id, it.wallId, false) });
    b.innerHTML = itemIcon(it);
    return b;
  };
  let size = loadPlanSize();
  let dims = loadDims();
  /** Build mode: job bar and view tabs hidden so the drawing gets the most room. Entered and left by hand. */
  let build = false;
  let planPz: PanZoom | null = null;
  let planVb: ViewBox | null = null;
  let planHome = '';
  /** Screen pixels per plan inch at the last draw, for sizing touch areas. */
  let pxPerInch = 0;

  const savedNote = h('span', { class: 'saved-note', 'aria-live': 'polite' }, '');
  const buildSaved = h('span', { class: 'build-saved', 'aria-hidden': 'true' }, '');
  const saver = autosave(store, () => doc, (t) => {
    savedNote.textContent = t;
    buildSaved.textContent = t;
  });
  if (!hadRoom) saver.schedule();
  // Undo and Redo in Build (Dec 4): every save is noted; a restore redraws everything.
  const hist = undoStack(doc, { onChange: () => paintUndo() });
  noteSaves(saver, hist);
  // Labels on the drawing ("Toilet (new)") on or off, to see the fixtures without words on them (Dec 4).
  const LABELS_KEY = `planLabels:${jobId}`;
  // Wall numbers (owner, Dec 16: "do you think there is any utility in the wall numbers label? should we add that as a
  // hide/unhide?"); Dec 16: "hiding the wall number in build mode and view mode is our best bet to beat clutter").
  // Hidden to start on the phone, More shows them; kept on this phone. The sheets always keep them.
  const NUMS_KEY = 'planWallNumbers';
  let wallNums = (() => {
    try {
      return localStorage.getItem(NUMS_KEY) === 'on';
    } catch {
      return true;
    }
  })();
  const setWallNums = (v: boolean) => {
    wallNums = v;
    try {
      localStorage.setItem(NUMS_KEY, v ? 'on' : 'off');
    } catch {
      /* fine without */
    }
    renderPlan();
  };
  // Clearance zones on or off (owner, Dec 18: "we can see if the clearance works or not in the notes below the drawing.
  // still nice to be able to turn on and off though"). Shown to start; kept on this phone.
  const CLEAR_KEY = 'planClearances';
  let clearances = (() => {
    try {
      return localStorage.getItem(CLEAR_KEY) !== 'off';
    } catch {
      return true;
    }
  })();
  const setClearances = (v: boolean) => {
    clearances = v;
    try {
      localStorage.setItem(CLEAR_KEY, v ? 'on' : 'off');
    } catch {
      /* fine without */
    }
    renderPlan();
  };
  let labels = (() => {
    try {
      return localStorage.getItem(LABELS_KEY) !== 'off';
    } catch {
      return true;
    }
  })();

  const walls = (): Wall[] => roomWalls(doc, room.id);
  /**
   * Turn 90° while viewing (owner, Dec 16: "rotate 90 for a bigger plan even when it is on half the page ... I only
   * want it to rotate 90 once. tapping again undoes the rotation"). Only how it's shown: the job, its sheets and Build
   * keep the plan's own turn. Drawn, and taps read, from a copy turned 90°.
   */
  let viewTurn = false;
  const turned = () => viewTurn && !build;
  const viewDoc = (): JobDoc => {
    if (!turned()) return doc;
    const h0 = ((room.startHeading ?? 0) + 90) % 360;
    return {
      ...doc,
      rooms: doc.rooms.map((r) => (r.id === room.id ? { ...r, startHeading: h0 } : r)),
      drawNotes: (doc.drawNotes ?? []).map((n) => (n.anchor.on === 'plan' ? { ...n, anchor: { on: 'plan' as const, x: n.anchor.y === 0 ? 0 : -n.anchor.y, y: n.anchor.x } } : n)),
    };
  };
  const geom = (): RoomGeom => geometry(viewDoc(), room.id);

  /* ----- layout ----- */
  // The views, at the bottom where a thumb reaches (UI pass, Nov 30).
  const tabs = h('nav', { class: 'plan-nav', 'aria-label': 'Plan view' });
  const svgWrap = h('div', { class: 'plan-svg' });
  const hint = h('p', { class: 'note' });
  const checksList = h('ul', { class: 'checks' });
  const roomBody = h('div', { class: 'stack' });
  const closeStatus = h('p', { class: 'note', role: 'status' });
  const itemsBody = h('div', { class: 'stack' });
  const framingCard = h('section', { class: 'card stack' });
  const checksCard = h('section', { class: 'card stack checks-card' }, h('h2', {}, 'Checks'), checksList);
  const itemsHead = h('h2', {}, 'Doors, windows, fixtures');
  const itemsCard = h('section', { class: 'card stack items-card' }, itemsHead, itemsBody);
  /** Under the drawing outside Build (owner, Dec 9, the "Fresh look" mockup): tiles, then Walls / In the room / MEP. */
  const readout = h('section', { class: 'readout', hidden: true, 'aria-label': 'About this room' });
  const READ_TAB_KEY = 'bathroom-tools:readout-tab';
  type ReadTab = 'walls' | 'things' | 'mep';
  let readTab: ReadTab = 'walls';
  try {
    const t = localStorage.getItem(READ_TAB_KEY);
    if (t === 'things' || t === 'mep') readTab = t;
  } catch {
    /* fine without */
  }
  let checksOpen = false;
  /** The room is open (a wall was changed): how far, and ways to close it (Dec 3). */
  const gapCard = h('section', { class: 'card stack gap-card', hidden: true });

  const sizeBtn = h('button', { class: 'icon-btn size-btn', type: 'button' });
  // In Build the row is icons, like the column (Dec 4), so it fits beside the view badge in portrait.
  const dimsBtn = h('button', { type: 'button', class: 'tool-btn' }, h('span', { class: 'tb-icon' }, icon(ICONS.tape)), h('span', { class: 'tb-word' }, 'Dims'));
  // MEP (owner, Dec 4: "instead of 'points' what if we change it to MEP for mechanical, electrical, plumbing"): each
  // trade switched on or off (Dec 24), so the drawing is the mechanical, electrical or plumbing plan, or several.
  // Shared with the wall screens.
  const mep = mepTool(jobId, () => {
    paintCol();
    renderPlan();
  });
  const ptsBtn = mep.row;
  const buildBtn = h('button', { type: 'button', class: 'tool-btn' });
  // Measure (owner, Dec 15): tap two spots on the plan, while viewing (Build is for changing things; its rows are full).
  const measureBtn = h('button', { type: 'button', class: 'tool-btn measure-tool', 'aria-pressed': 'false', 'aria-label': 'Measure: tap two spots' }, h('span', { class: 'tb-icon' }, icon(ICONS.measure)), h('span', { class: 'tb-word' }, 'Measure'));
  const tools = h('div', { class: 'plan-tools' }, buildSaved, ptsBtn, dimsBtn, measureBtn, buildBtn, sizeBtn);
  // Landscape Build: the same tools as a column at the far right, shared with the wall screens (src/screens/buildRail.ts).
  // Each one presses its twin above.
  const ut = undoTools(hist, (redo) => doUndo(redo));
  const colLabels = colBtn(ICONS.label, 'Labels', () => {
    labels = !labels;
    try {
      localStorage.setItem(LABELS_KEY, labels ? 'on' : 'off');
    } catch {
      /* fine without */
    }
    paintCol();
    renderPlan();
  });
  const colPts = mep.col;
  const colDims = colBtn(ICONS.tape, 'Dims', () => dimsBtn.click());
  const colSize = colBtn(ICONS.expand, 'Size', () => sizeBtn.click());
  /** Rotate 90° (owner, Dec 7): turns the plan for every view, the job home and the sheets. */
  function rotatePlan() {
    if (!geom().closed) return;
    closeSheet();
    rotateRoom(doc, room.id);
    planVb = null;
    changed(true);
    toast('Plan turned 90°. Undo turns it back.');
  }
  const colRotate = colBtn(ICONS.rotate, 'Rotate', rotatePlan);
  const rotateRow = h('button', { type: 'button', class: 'tool-btn undo-btn', 'aria-label': 'Rotate the plan 90°', onclick: rotatePlan }, icon(ICONS.rotate)) as HTMLButtonElement;
  colRotate.b.setAttribute('aria-label', 'Rotate the plan 90°');
  const colExit = colBtn(ICONS.eye, 'Exit', () => buildBtn.click());
  colExit.b.classList.add('col-exit');
  // More (owner, Dec 15: "rotate is used rarely"; Measure goes in More): now-and-then tools, in Build.
  const more = moreMenu(() => [
    ...(geom().closed ? [{ label: 'Rotate the plan 90°', run: () => rotatePlan() }] : []),
    { label: labels ? 'Labels: hide them' : 'Labels: show them', run: () => colLabels.b.click() },
    { label: wallNums ? 'Wall numbers: hide them' : 'Wall numbers: show them', run: () => setWallNums(!wallNums) },
    { label: clearances ? 'Clearances: hide them' : 'Clearances: show them', run: () => setClearances(!clearances) },
    { label: measuring ? 'Stop measuring' : 'Measure', current: measuring, run: () => setMeasuring(!measuring) },
  ]);
  // The + at the bottom of the column (owner, Dec 4).
  const sideRail = rail([colExit.b, ut.colUndo.b, ut.colRedo.b, colDims.b, colPts.b, more.col.b, colSize.b], { label: 'Add a door, window, fixture or plumbing point', run: () => openAdd() });
  // Upright Build: the bar along the bottom (owner, Dec 15), by the thumb.
  const bbar = buildBar([ut.barUndo, ut.barRedo, mirrorBtn(dimsBtn, 'Dims'), mep.bar, more.bar], { label: 'Add a door, window, fixture or plumbing point', run: () => openAdd() });
  const railAdd = sideRail.add;
  const sideTools = sideRail.el;
  function doUndo(redo: boolean) {
    if (!(redo ? hist.redo() : hist.undo())) {
      toast(redo ? 'Nothing to redo' : 'Nothing to undo');
      return;
    }
    saver.schedule();
    renderAll();
    // A card stays open on what it shows (owner, Dec 20: Undo from the top row while a card is up); it closes if the
    // thing is gone.
    if (sheetFor) renderSheet();
    toast(redo ? 'Redone' : 'Undone');
  }
  function paintUndo() {
    ut.paint(build);
  }
  /** Nothing is added in Demo (it only marks what comes out, owner Dec 4) or Framing; only in Build. */
  const canAdd = () => build && view !== 'demo' && view !== 'framing';
  const paintCol = () => {
    colDims.b.setAttribute('aria-pressed', String(dims));
    colDims.b.setAttribute('aria-label', dims ? 'Hide dimensions' : 'Show dimensions');
    colLabels.b.setAttribute('aria-pressed', String(labels));
    colLabels.b.setAttribute('aria-label', labels ? 'Hide the labels on the drawing' : 'Show the labels on the drawing');
    colSize.b.replaceChildren(icon(size === 'large' ? ICONS.collapse : ICONS.expand), colSize.word);
    colSize.b.setAttribute('aria-label', sizeBtn.getAttribute('aria-label') ?? 'Size');
    colExit.b.setAttribute('aria-label', 'Leave Build: back to viewing');
    railAdd.hidden = !canAdd();
    addBtn.hidden = !canAdd();
    if (bbar.add) bbar.add.hidden = !canAdd();
    colRotate.b.hidden = !geom().closed;
    rotateRow.hidden = !build || !geom().closed;
    paintUndo();
  };
  const addBtn = h('button', { class: 'add-fab', type: 'button', 'aria-label': 'Add a door, window, fixture or plumbing point', onclick: () => openAdd() });
  addBtn.innerHTML = '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
  tools.insertBefore(ut.rowUndo, ptsBtn);
  tools.insertBefore(rotateRow, ptsBtn);
  /** Build mode hides the view tabs: this badge says which view it's building in (owner, Nov 30). */
  const buildView = h('div', { class: 'build-view', 'aria-live': 'polite' });
  /** Pick the thing, then tap the wall (owner, Dec 7): what's being placed, and the line that asks for the wall. */
  let placing: { type: PlanItemType | 'partition' | 'section'; status: 'existing' | 'new' } | null = null;
  const placeWord = h('b', {});
  const placeBar = h(
    'div',
    { class: 'place-bar', hidden: true, role: 'status' },
    placeWord,
    h('span', { class: 'spacer' }),
    h('button', { class: 'btn small-btn', type: 'button', onclick: () => stopPlacing() }, 'Cancel'),
  );
  /** Measure (owner, Dec 15): what to tap next, then the length. */
  const measureWord = h('b', {});
  const measureBar = h(
    'div',
    { class: 'place-bar measure-bar', hidden: true, role: 'status' },
    measureWord,
    h('span', { class: 'spacer' }),
    h('button', { class: 'btn small-btn', type: 'button', onclick: () => setMeasuring(false) }, 'Done'),
  );
  /** A bulkhead's outline, tapped corner by corner (owner, Dec 17): what to tap next, the last side, Undo, Cancel. */
  // The instructions sit in the drawing's top row while drawing, in place of the view badge and Exit (owner, Dec 19).
  const outlineLen = h('input', { type: 'text', autocomplete: 'off', class: 'ol-len', 'aria-label': 'Last side length', ...keypadAttrs() }) as HTMLInputElement;
  const outlineLenBox = h('label', { class: 'ol-lenbox', hidden: true }, h('span', {}, 'Last side'), outlineLen);
  // Undo and Cancel at the ends of that row, the last side's length in the middle once there is one (owner, Dec 19:
  // "these buttons alone, while needed, use a full row and shrinks the plan").
  // The tool row (owner, Dec 19: the top row in Build is the tool row; Dec 20: one shared part for every Build screen).
  const row = buildRow({
    card: () => planCard,
    build: () => build,
    extra: [outlineLenBox],
    custom: () => {
      if (!outlining) return false;
      paintOutlineBar();
      return true;
    },
  });
  const outlineWord = row.word;
  const showTool = (t: ToolRow | null) => row.show(t);
  const paintTool = () => row.paint();
  const outlineBar = h('div', { class: 'place-bar outline-bar', hidden: true });
  // The view badge and tools in their own strip above the drawing (focus.md step 4, owner Dec 7: "if I rotate, the
  // buttons go on top of the plan"): nothing sits on the drawing, whatever shape the room is.
  const minBtn = h('button', { class: 'min-btn', type: 'button' });
  // Small: MEP and Dims are hidden and off (owner, Dec 10: "the drawing is too small to be of any use with them").
  mep.row.classList.add('min-hide');
  dimsBtn.classList.add('min-hide');
  // Turn 90° while viewing: bottom right of the drawing, so it rides up with the plan as the panel comes up.
  const turnBtn = h('button', { class: 'turn-btn', type: 'button', 'aria-pressed': 'false', 'aria-label': 'Turn the plan 90° to see it bigger (only on screen)' }, icon(ICONS.rotate), h('span', {}, 'Turn')) as HTMLButtonElement;
  turnBtn.addEventListener('click', () => {
    viewTurn = !viewTurn;
    turnBtn.setAttribute('aria-pressed', String(viewTurn));
    turnBtn.setAttribute('aria-label', viewTurn ? 'Turn the plan back' : 'Turn the plan 90° to see it bigger (only on screen)');
    planVb = null;
    renderPlan();
  });
  const planCard = h('section', { class: 'card plan-card has-head' }, h('div', { class: 'plan-head' }, buildView, tools, row.el), svgWrap, addBtn, minBtn, turnBtn);
  // The drawing stays pinned under the top bar while the fields scroll underneath.
  // With the drawing hidden its own buttons are hidden too: this bar brings it back (field bug, Nov 30).
  const showBar = h(
    'button',
    {
      class: 'btn show-drawing',
      type: 'button',
      // A drag down already brought it back (and may have made it bigger): the click after it does nothing.
      onclick: () => {
        if (size === 'hidden') setSize('half');
      },
    },
    'Show the drawing',
  );
  const pinned = h('div', { class: 'pinned' }, showBar, planCard, placeBar, measureBar, outlineBar);
  const setSize = (v: PlanSize) => {
    if (v === size) return layoutPinned();
    size = v;
    savePlanSize(size);
    layoutPinned();
    renderPlan();
  };
  // Minimize (owner, Dec 9: "in reality it would be nice to always have a plan to glance at handy when reviewing
  // the other info"): the plan shrinks to a small strip that stays pinned; tap again for the size it was.
  // Replaces the drag strip, which fought the page's scrolling. Hide stays on the size button.
  let restoreTo: PlanSize = size === 'large' ? 'large' : 'half';
  minBtn.addEventListener('click', () => {
    if (size === 'small') return setSize(restoreTo);
    restoreTo = size === 'large' ? 'large' : 'half';
    setSize('small');
  });
  /** The pull-up sheet: the fields of what was tapped on the drawing, or the add grid. */
  const sheet = h('section', { class: 'edit-sheet', hidden: true, 'aria-label': 'Edit' });
  /** What the sheet shows: an item's id, 'wall:<id>', or 'add'. */
  let sheetFor: string | null = null;
  // Fields, checks and schedules: under the drawing in portrait, beside it in landscape.
  // Landscape Build: the view as a clear header above Checks, between the drawing and the tool column (owner, Dec 4).
  // Tap it to switch views (the tabs at the bottom are hidden in Build).
  /**
   * Viewing, phone upright (owner, Dec 16: "the idea is to be able to see the plan to a degree when reviewing checks
   * and other items"): the plan fills the screen and what's read about it sits in a panel along the bottom, like a
   * map app. Three stops; it starts low ("panel starts low"). Tapping a row only lights the thing up.
   */
  // Build too (owner, Dec 16: "can we apply the same UI for build mode as well? just the sliding card resizer").
  const panelOn = () => !landscape.matches && !walking() && walls().length > 0 && geom().closed;
  const pp = pullPanel({
    side: () => side,
    svgWrap,
    card: planCard,
    bottom: () => (build ? bbar.el : tabs),
    under: () => [placeBar, measureBar, outlineBar],
    on: panelOn,
    relayout: () => layoutPinned(),
  });


  const vh = viewHead<PlanView>((['existing', 'demo', 'framing', 'design'] as PlanView[]).map((v) => ({ key: v, name: VIEW_NAMES[v], icon: VIEW_ICONS[v] })), (v) => setView(v), 'Floor plan');
  const sideHead = vh.head;
  const viewMenu = vh.menu;
  const side = h(
    'div',
    { class: 'plan-side stack' },
    pp.peek,
    sideTools,
    sideHead,
    viewMenu,
    hint,
    gapCard,
    readout,
    checksCard,
    framingCard,
    h('section', { class: 'card stack room-card' }, h('h2', {}, 'Room'), roomBody),
    itemsCard,
  );
  const layout = h('div', { class: 'plan-layout' }, pinned, side);
  const main = h('main', { class: 'plan-main' }, layout);
  // Plan or elevations from the title (owner, Dec 16: "tapping pops up a menu like 'more' and shows Plan and Elevation").
  const goElevation = () => {
    const ws = walls();
    const w = ws.find((x) => x.id === focusWallId) ?? ws[0];
    if (!w) return;
    location.hash = href({ name: 'wall', jobId, wallId: w.id, tab: view === 'design' ? designPart(doc, w) : view });
  };
  const bar = topbar('Floor plan', {
    back: href({ name: 'job', jobId }),
    job: doc.job.name,
    actions: [savedNote],
    onTitle: (a) =>
      popMenu(a, 'Show', [
        { label: 'Plan', current: true, run: () => {} },
        { label: 'Elevations', disabled: !walls().length, run: goElevation },
      ]),
  });
  root.replaceChildren(bar, main, sheet, tabs, bbar.el);


  /** Keep fields that get focus from scrolling up under the pinned drawing. */
  function layoutPinned() {
    requestAnimationFrame(() => fitPlan()); // the card's room, once the layout has settled
    if (build && (size === 'hidden' || size === 'small')) size = 'half'; // build mode always shows the drawing, full size
    document.documentElement.classList.toggle('build-mode', build);
    dimsBtn.setAttribute('aria-pressed', String(dims));
    dimsBtn.setAttribute('aria-label', dims ? 'Hide dimensions' : 'Show dimensions');
    buildBtn.textContent = build ? 'Exit' : 'Build';
    main.classList.toggle('viewing', !build);
    buildBtn.setAttribute('aria-label', build ? 'Exit build mode' : 'Build mode: hide the job bar and tabs for a bigger drawing');
    pinned.dataset.size = size;
    layout.dataset.size = size;
    sizeBtn.replaceChildren(icon(size === 'half' || size === 'small' ? ICONS.expand : size === 'large' ? ICONS.collapse : ICONS.show));
    const next = size === 'half' || size === 'small' ? 'Make the drawing bigger' : size === 'large' ? 'Hide the drawing' : 'Show the drawing';
    minBtn.replaceChildren(icon(size === 'small' ? ICONS.restore : ICONS.minimize));
    minBtn.setAttribute('aria-label', size === 'small' ? 'Make the drawing full size again' : 'Make the drawing small');
    sizeBtn.setAttribute('aria-label', next);
    // In landscape the drawing takes about half, or two thirds, of the width.
    sizeBtn.title = next;
    paintCol();
    const topH = build ? 0 : bar.offsetHeight;
    const root = document.documentElement.style;
    root.setProperty('--topbar-h', `${topH}px`);
    pinned.style.top = `${topH}px`;
    const kp = keypadHeight();
    root.scrollPaddingBottom = kp ? `${kp + 8}px` : '';

    if (landscape.matches) {
      pp.layout(); // sideways: no panel; side by side as before (owner, Dec 17)
      // Side by side: the drawing fills its column; the number pad docks under the fields only.
      svgWrap.style.height = '';
      const sideLeft = Math.round(size === 'hidden' ? 0 : side.getBoundingClientRect().left - 8);
      root.setProperty('--keypad-left', `${sideLeft}px`);
      // Where the right-hand panel starts: sheets open over it, beside the tool column.
      root.setProperty('--side-left', `${Math.round(side.getBoundingClientRect().left)}px`);
      root.scrollPaddingTop = `${topH + 8}px`;
      return;
    }
    root.removeProperty('--keypad-left');
    if (!kp && pp.layout()) return;
    if (!panelOn()) document.documentElement.classList.remove('plan-panel');
    const vv = window.visualViewport;
    const vh = vv ? vv.height : window.innerHeight;
    let h0 = vh * (build ? (size === 'large' ? 0.7 : 0.52) : size === 'large' ? 0.62 : size === 'small' ? 0.17 : 0.42);
    if (kp) {
      // The number pad is up: leave room between the drawing and the pad for the field being edited.
      const tabsH = build ? 0 : 52;
      const fieldRoom = 150;
      h0 = Math.min(h0, window.innerHeight - topH - kp - tabsH - fieldRoom);
    } else if (vh < window.innerHeight * 0.8) {
      // The phone's own keyboard is up (text fields, or no number pad on this device).
      h0 = vh * (size === 'large' ? 0.4 : 0.28);
    }
    svgWrap.style.height = `${Math.round(Math.max(size === 'small' ? 100 : 120, h0))}px`;
    root.scrollPaddingTop = `${topH + pinned.offsetHeight + 8}px`;
  }
  landscape.addEventListener('change', layoutPinned);
  dimsBtn.addEventListener('click', () => {
    dims = !dims;
    saveDims(dims);
    layoutPinned();
    renderPlan();
  });
  measureBtn.addEventListener('click', () => setMeasuring(!measuring));
  /** Measure (owner, Dec 15; Dec 20 the crosshair): the shared one (design rule 13), on the room. */
  const planFs = () => {
    const b = geom().bounds;
    return Math.max(b.maxX - b.minX, b.maxY - b.minY, 48) / 24;
  };
  const mt = measureTool({
    svgWrap,
    row,
    headShows: () => planCard.isConnected && getComputedStyle(planCard.querySelector('.plan-head')!).display !== 'none',
    targets: () => measureTargets(geom(), walls(), doc.items, view),
    axes: () => axes(),
    fs: planFs,
    studs: (a, b) => studToStud(a, b, walls()),
    bar: (text) => {
      measureBar.hidden = text === null;
      if (text !== null) measureWord.textContent = text;
    },
    changed: (on) => {
      if (on && placing) stopPlacing();
      if (on && outlining) stopOutline();
      measureBtn.setAttribute('aria-pressed', String(on));
      paintCol();
      layoutPinned();
      renderPlan();
    },
  });
  let measuring = false;
  function setMeasuring(on: boolean) {
    measuring = on;
    mt.set(on);
  }
  const paintMeasureBar = () => mt.paintWords();
  /* ----- a bulkhead's outline, tapped corner by corner (owner, Dec 17) ----- */
  let outlining: { status: 'existing' | 'new'; pts: Pt[]; redo?: string } | null = null;
  /** Where the corner would go while a finger is down (the crosshair). */
  let aim: { q: Pt; closes: boolean } | null = null;
  /** The finger has moved: the crosshair now rides above it. */
  let aimRaised = false;
  let oDown: { x: number; y: number } | null = null;
  /** The two square directions: along wall 1 and across it. */
  const axes = () => {
    const w0 = geom().walls[0]!;
    return { U: w0.dirU, V: w0.dirV };
  };
  function startOutline(status: 'existing' | 'new', redo?: string) {
    if (!geom().closed) return toast('Close the room first.', 'error');
    closeSheet();
    if (placing) stopPlacing();
    if (measuring) setMeasuring(false);
    outlining = { status, pts: [], redo };
    showTool({ text: '', left: ['Undo', () => undoCorner()], right: ['Cancel', () => stopOutline()] });
    svgWrap.classList.add('outlining');
    if (!build) setBuild(true);
    paintOutlineBar();
    layoutPinned();
    renderPlan();
  }
  function stopOutline() {
    outlining = null;
    outlineBar.hidden = true;
    showTool(null);
    svgWrap.classList.remove('outlining');
    layoutPinned();
    renderPlan();
  }
  function undoCorner() {
    if (!outlining) return;
    if (!outlining.pts.length) return stopOutline();
    outlining.pts.pop();
    paintOutlineBar();
    paintOutline();
  }
  function paintOutlineBar() {
    if (!outlining || row.flashing) return;
    const n = outlining.pts.length;
    outlineWord.classList.remove('msg', 'err');
    outlineWord.textContent = n === 0 ? 'Drag to aim, lift to set' : 'Drag to the next corner';
    // Two corners down: the last side's length takes the words' place.
    outlineLenBox.hidden = n < 2;
    outlineWord.hidden = n >= 2;
    if (n >= 2) {
      const a = outlining.pts[n - 2]!;
      const b = outlining.pts[n - 1]!;
      outlineLen.value = formatInches(Math.hypot(b.x - a.x, b.y - a.y), { mark: false });
    }
  }
  // The last side typed: the last corner moves along that side to the length.
  outlineLen.addEventListener('change', () => {
    if (!outlining || outlining.pts.length < 2) return;
    const v = parseInches(outlineLen.value);
    const n = outlining.pts.length;
    const a = outlining.pts[n - 2]!;
    const b = outlining.pts[n - 1]!;
    const L = Math.hypot(b.x - a.x, b.y - a.y);
    if (v === null || !(v > 0) || L < 1e-6) return paintOutlineBar();
    outlining.pts[n - 1] = { x: a.x + ((b.x - a.x) / L) * v, y: a.y + ((b.y - a.y) / L) * v };
    paintOutlineBar();
    paintOutline();
  });
  /**
   * Where a corner would go for a finger at (x, y) on the screen (owner, Dec 18: "I am also a fan of object placement in
   * elevation mode where the x/y axis appears and shows dimensions"): the crosshair sits above the finger so it isn't
   * covered; it snaps to the room's corners and wall faces and this outline's own corners first, a fixture's edge only
   * when right on it; after the first corner it holds square off the last one.
   */
  function outlineAim(x: number, y: number, above = 0): { q: Pt; closes: boolean } | null {
    const o = outlining;
    const svg = svgWrap.querySelector('svg');
    const m = svg?.getScreenCTM();
    if (!o || !svg || !m) return null;
    const raw = new DOMPoint(x, y - above).matrixTransform(m.inverse());
    const p = { x: raw.x, y: raw.y };
    const tol = MEASURE_SNAP_PX / (m.a || 1);
    const g = geom();
    const all = measureTargets(g, walls(), doc.items.filter((it) => it.id !== o.redo), view);
    const main = { corners: [...g.inner, ...o.pts], faces: all.faces, edges: [], normals: all.normals };
    const fixtures = { corners: all.corners.slice(g.inner.length), faces: [], edges: all.edges, normals: all.normals };
    const snap = (q: Pt) => {
      const s1 = snapPoint(main, q, tol);
      return s1.kind !== 'free' ? s1.p : snapPoint(fixtures, q, tol / 3).p;
    };
    if (!o.pts.length) return { q: snap(p), closes: false };
    const f = o.pts[0]!;
    if (o.pts.length >= 2 && Math.hypot(p.x - f.x, p.y - f.y) <= tol) return { q: f, closes: true };
    const { U, V } = axes();
    const prev = o.pts[o.pts.length - 1]!;
    const { q, axis } = squareFrom(prev, p, U, V);
    const sp = snap(q);
    const d = (sp.x - prev.x) * axis.x + (sp.y - prev.y) * axis.y;
    const next = { x: prev.x + axis.x * d, y: prev.y + axis.y * d };
    return { q: next, closes: o.pts.length >= 2 && Math.hypot(next.x - f.x, next.y - f.y) < 0.5 };
  }
  /** The finger lifted: the corner goes where the crosshair was. */
  function outlinePlace(at: { q: Pt; closes: boolean }) {
    const o = outlining;
    if (!o) return;
    if (at.closes) return finishOutline();
    const prev = o.pts[o.pts.length - 1];
    if (prev && Math.hypot(at.q.x - prev.x, at.q.y - prev.y) < 0.5) return;
    o.pts.push(at.q);
    paintOutlineBar();
    paintOutline();
  }
  function finishOutline() {
    const o = outlining;
    if (!o) return;
    const { U, V } = axes();
    const shape = closeOutline(o.pts, U, V);
    if (!shape) return toast('That doesn’t make a shape yet: keep tapping corners.', 'error');
    const at = outlineOnWall(geom(), shape);
    const w = walls()[at.wall];
    stopOutline();
    if (!w) return;
    let it = o.redo ? doc.items.find((x) => x.id === o.redo) : undefined;
    if (!it) {
      it = newPlanItem('bulkhead', w.id, o.status);
      it.elevation = Math.max(BULKHEAD_MIN, room.ceilingHeight - BULKHEAD_DROP);
      doc.items.push(it);
    }
    it.wallId = w.id;
    it.position = at.position;
    it.width = at.width;
    it.depth = at.depth;
    it.props.shape = at.shape;
    delete it.props.full;
    delete it.props.across;
    if (it.defaults) it.defaults = it.defaults.filter((k) => k !== 'depth');
    lastWallId = w.id;
    changed(true);
    openSheet(it.id);
  }
  /** The outline so far: its sides, a dot at each corner, the first one ringed to close on; the crosshair while aiming. */
  function paintOutline() {
    const svg = svgWrap.querySelector('svg');
    svg?.querySelector('.outline-draw')?.remove();
    svg?.querySelector('.outline-aim')?.remove();
    if (svg && outlining && aim) svg.insertAdjacentHTML('beforeend', aimSvg(aim.q, aim.closes));
    if (!svg || !outlining || !outlining.pts.length) return;
    const b = geom().bounds;
    const fs = Math.max(b.maxX - b.minX, b.maxY - b.minY, 48) / 24;
    const P = outlining.pts;
    let g = P.length > 1 ? `<path d="M${P.map((q) => `${q.x} ${q.y}`).join('L')}"/>` : '';
    P.forEach((q, i) => (g += `<circle class="${i === 0 ? 'first' : ''}" cx="${q.x}" cy="${q.y}" r="${fs * (i === 0 ? 0.45 : 0.28)}"/>`));
    for (let i = 1; i < P.length; i++) {
      const a = P[i - 1]!;
      const c = P[i]!;
      const L = Math.hypot(c.x - a.x, c.y - a.y);
      let ang = (Math.atan2(c.y - a.y, c.x - a.x) * 180) / Math.PI;
      if (ang > 90) ang -= 180;
      if (ang < -90) ang += 180;
      const mx = (a.x + c.x) / 2;
      const my = (a.y + c.y) / 2;
      g += `<text x="${mx}" y="${my - fs * 0.35}" font-size="${fs * 0.75}" text-anchor="middle" transform="rotate(${ang} ${mx} ${my})">${formatInches(L)}</text>`;
    }
    svg.insertAdjacentHTML('beforeend', `<g class="measure outline-draw">${g}</g>`);
  }
  /** The crosshair for a bulkhead's corner (the shared one, design rule 13). */
  const aimSvg = (q: Pt, closes: boolean) => crosshairSvg(measureTargets(geom(), walls(), [], view), q, axes(), planFs(), closes);
  buildBtn.addEventListener('click', () => setBuild(!build));
  onLeaveBuild(() => setBuild(false)); // the phone's swipe back leaves Build (owner, Dec 12)
  /** Build is building; the rest is viewing. Building starts from the whole drawing. */
  function setBuild(on: boolean) {
    build = on;
    // Measuring is for looking; going into Build (or back) starts clean.
    if (measuring) setMeasuring(false);
    if (!on && outlining) {
      outlining = null;
      outlineBar.hidden = true;
      svgWrap.classList.remove('outlining');
    }
    if (!on && placing) {
      placing = null;
      placeBar.hidden = true;
      svgWrap.classList.remove('placing');
    }
    if (!on && sheetFor) closeSheet(); // leaving Build closes the card (owner, Dec 19)
    if (!on) showTool(null);
    planVb = null;
    layoutPinned();
    renderRoom();
    renderItems();
    renderPlan();
    if (sheetFor) renderSheet();
  }
  sizeBtn.addEventListener('click', () => {
    size = size === 'half' || size === 'small' ? 'large' : size === 'large' ? 'hidden' : 'half';
    savePlanSize(size);
    layoutPinned();
  });
  window.addEventListener('resize', layoutPinned);
  // Turning the phone: the add grid's name moves between the tool row and its own head.
  const addTurn = () => {
    if (sheetFor === 'add' && sheet.classList.contains('in-row') !== rowShows()) renderSheet();
    if (measuring) paintMeasureBar();
  };
  window.addEventListener('resize', addTurn);
  window.visualViewport?.addEventListener('resize', layoutPinned);
  const offKeypad = onKeypadChange(() => {
    layoutPinned();
    // Keep the sheet above the number pad while typing in it.
    sheet.style.setProperty('--kb', `${keypadHeight()}px`);
    // Keep the field being typed in visible between the drawing and the pad.
    const a = document.activeElement;
    if (a instanceof HTMLElement && keypadHeight()) a.scrollIntoView({ block: 'nearest' });
  });
  window.addEventListener(
    'hashchange',
    () => {
      offKeypad();
      landscape.removeEventListener('change', layoutPinned);
      document.documentElement.classList.remove('build-mode');
      document.documentElement.style.removeProperty('--keypad-left');
      document.documentElement.style.scrollPaddingBottom = '';
      window.removeEventListener('resize', layoutPinned);
      window.removeEventListener('resize', addTurn);
      window.visualViewport?.removeEventListener('resize', layoutPinned);
      document.documentElement.style.scrollPaddingTop = '';
    },
    { once: true },
  );

  /** Point out the wall or item whose fields you're touching. */
  function trackFocus(e: Event) {
    const t = e.target as Element;
    const wallEl = t.closest('[data-wall]');
    const itemEl = t.closest('[data-item-card]');
    const nextWall = wallEl?.getAttribute('data-wall') ?? (itemEl ? doc.items.find((i) => i.id === itemEl.getAttribute('data-item-card'))?.wallId ?? null : null);
    const nextItem = itemEl?.getAttribute('data-item-card') ?? null;
    if (nextWall === focusWallId && nextItem === focusItemId) return;
    focusWallId = nextWall;
    focusItemId = nextItem;
    renderPlan();
  }
  for (const area of [roomBody, itemsBody]) {
    for (const type of ['focusin', 'pointerdown']) area.addEventListener(type, trackFocus);
  }

  /* ----- rendering ----- */
  function renderTabs() {
    tabs.replaceChildren(
      ...(
        [
          ['existing', 'Existing'],
          ['demo', 'Demo'],
          ['framing', 'Framing'],
          ['design', 'Design'],
        ] as [PlanView, string][]
      ).map(([v, label]) => {
        const b = h(
          'button',
          {
            type: 'button',
            'aria-current': v === view ? 'page' : null,
            onclick: () => setView(v),
          },
          label,
        );
        // Words only (owner, Dec 9: "I actually like the text ... better than the icons").
        return b;
      }),
    );
    // Nothing is added in Demo (it marks what comes out) or Framing.
    paintCol();
    buildView.innerHTML = VIEW_ICONS[view];
    buildView.append(h('span', { class: 'bv-word' }, VIEW_NAMES[view]));
    buildView.setAttribute('aria-label', `Building in the ${VIEW_NAMES[view]} view`);
    vh.paint(view);
  }
  function setView(v: PlanView) {
    view = v;
    closeSheet();
    renderPlan();
    renderTabs();
    renderItems();
  }

  /* ----- the pull-up sheet ----- */
  function openSheet(id: string) {
    // The number pad would cover the sheet: put it away; tap a field to change a number.
    const a = document.activeElement;
    if (a instanceof HTMLInputElement && a.hasAttribute('data-keypad')) a.blur();
    sheetFor = id;
    renderSheet();
  }
  function openAdd() {
    sheetFor = 'add';
    renderSheet();
  }
  /*
   * While a card is up in upright Build the plan fits itself into the room left above it, the whole room in sight, full
   * size again when it closes (owner, Dec 19: "I can't see the full plan when adding or editing objects"). Cards keep
   * their full height (owner, Dec 19: short cards were "too short", and a swipe down at the top brings the iPhone's
   * reach screen down).
   */
  /** The card in the top row and the drawing above it: the shared Build card (Dec 20). */
  const card = buildCard({
    row,
    sheet,
    svgWrap,
    card: planCard,
    build: () => build,
    landscape,
    undo: () => doUndo(false),
    // The touch areas are sized in screen pixels: redraw when the scale moved a lot.
    onFit: () => {
      const scale = svgWrap.querySelector('svg')?.getScreenCTM()?.a ?? 0;
      if (scale > 0 && Math.abs(scale - pxPerInch) / scale > 0.15) renderPlan();
    },
  });
  const fitPlan = () => card.fit();
  const rowShows = () => row.shows();
  function closeSheet() {
    sheetFor = null;
    sheet.hidden = true;
    sheet.replaceChildren();
    document.documentElement.classList.remove('sheet-open', 'sheet-adding');
    card.closed();
  }
  /** Done: close the sheet and fold its card in the list (like its Finish button). */
  function sheetDone() {
    if (sheetFor && sheetFor !== 'add') {
      folded.add(sheetFor.replace(/^wall:/, ''));
      saveFold();
    }
    closeSheet();
    renderRoom();
    renderItems();
    renderPlan();
  }
  /** "Lay out the vanity wall" (setup not done: the questions) or "Open the vanity zone" (owner, Dec 22: the old
   *  vanity layout opened first, and its vanity didn't open the zone until you went to another wall and back). */
  function vanityLayoutLink(it: Item): HTMLElement | null {
    const w = walls().find((x) => x.id === it.wallId);
    if (!w) return null;
    const D = readVanity(doc, w.id);
    const done = D.qdone === '1';
    const n = STEPS.filter((st) => !st.show || st.show(D)).length;
    return h(
      'a',
      { class: `btn ${done ? '' : 'primary '}open-elev vanity-go`, href: href({ name: 'wall', jobId, wallId: w.id, tab: 'zone' }) },
      done ? 'Open the vanity zone' : `Lay out the vanity wall · ${n} questions`,
    );
  }

  function renderSheet() {
    if (!sheetFor) return closeSheet();
    const ws = walls();
    let body: HTMLElement | null = null;
    let title = '';
    let iconSvg = '';
    let layLink: HTMLElement | null = null;
    if (sheetFor === 'add') {
      body = addGrid(ws);
      // Which it adds depends on the view: say so (UX review, Dec 2).
      title = view === 'existing' ? 'Add what’s there now' : 'Add new';
    } else if (sheetFor.startsWith('sec:')) {
      const cut = sectionsOf(doc).find((x) => x.id === sheetFor!.slice(4));
      if (cut) {
        body = sectionCard(cut);
        title = `Section ${cut.name}–${cut.name}`;
        iconSvg = namedIcon('section');
      }
    } else if (sheetFor.startsWith('wall:')) {
      const id = sheetFor.slice(5);
      const i = ws.findIndex((w) => w.id === id);
      if (i >= 0) {
        const w = ws[i]!;
        // The wall's elevation, in the view you're in (Dec 5).
        const open = h('a', { class: 'btn small-btn open-elev', href: href({ name: 'wall', jobId, wallId: w.id, tab: view === 'design' ? designPart(doc, w) : view }) }, `Open the elevation (${VIEW_NAMES[view]})`);
        const part = geom().closed ? findPartition(doc, w.id) : null;
        const onPart = part && (w.id === part.sideL.id || w.id === part.sideR.id || w.id === part.end.id);
        // A partition's own walls lead with its numbers; a back wall keeps them at the bottom (owner, Dec 11).
        body = h(
          'div',
          { class: 'stack' },
          onPart ? partitionEditor(part) : null,
          open,
          wallNameField(w),
          wallRow(w, i === ws.length - 1, geom().closed, true),
          part && !onPart ? partitionEditor(part) : geom().closed && !part ? partitionBox(w) : null,
        );
        title = wallTitle(w);
      }
    } else {
      const it = doc.items.find((x) => x.id === sheetFor);
      if (it && isPoint(it)) {
        body = pointCard(it, ws, true);
        title = pointName(it);
        iconSvg = itemIcon(it);
      } else if (it && isPlanItem(it)) {
        body = openItemCard(it as Item & { type: PlanItemType }, ws, true);
        // A vanity: on to its wall's layout (owner, Dec 13: place a placeholder, then work out the details there).
        layLink = it.type === 'vanity' && it.status !== 'remove' ? vanityLayoutLink(it) : null;
        title = ITEM_NAMES[(it as Item & { type: PlanItemType }).type];
        iconSvg = itemIcon(it);
      }
    }
    if (!body) return closeSheet();
    sheet.hidden = false;
    // The add grid is short and sits at the very bottom, over the view tabs, so the plan stays in sight.
    sheet.classList.toggle('adding', sheetFor === 'add');
    // Upright Build: the card's name and Done go up in the tool row, in place of the view badge and Exit, so the plan
    // shows more, and Build can't be left with a card still up (owner, Dec 19: adding; then editing too, "the done
    // going in place of exit in build mode in the tool row").
    // Viewing: the numbers show, nothing changes; Build to change them.
    const viewing = !build && sheetFor !== 'add';
    sheet.classList.toggle('viewing', viewing);
    document.documentElement.classList.add('sheet-open');
    // Editing (not adding): in landscape Build the tool column steps aside and the sheet runs to the right edge (Dec 3).
    document.documentElement.classList.toggle('sheet-adding', sheetFor === 'add');
    sheet.replaceChildren(
      h('div', { class: 'sheet-grab', 'aria-hidden': 'true' }),
      h(
        'div',
        { class: 'sheet-head' },
        ...(iconSvg ? [Object.assign(h('span', { class: 'sheet-icon', 'aria-hidden': 'true' }), { innerHTML: iconSvg })] : []),
        h('h2', {}, title),
        h('span', { class: 'spacer' }),
        doneButton(() => (sheetFor === 'add' ? closeSheet() : sheetDone())),
      ),
      ...(viewing ? [h('div', { class: 'view-note' }, h('span', {}, 'Viewing. Tap Build to change it.'), h('button', { class: 'btn small-btn', type: 'button', onclick: () => setBuild(true) }, 'Build'))] : []),
      h('div', { class: 'sheet-body' }, body),
    );
    // The status and wall pickers ride in the sheet's header, next to the name, to save a line.
    const pickers = body.querySelectorAll<HTMLSelectElement>(':scope > .card-head > .mini-select');
    if (pickers.length) {
      sheet.querySelector('.sheet-head .spacer')?.after(...pickers);
      body.querySelector(':scope > .card-head')?.remove();
    }
    // A vanity: on to its wall's layout, first in the card (owner, Dec 21: its icon, status and wall go up top like the
    // other things; the link scrolls with the card).
    if (layLink) body.prepend(layLink);
    // Its name, icon, status and wall up in the top row, once the card is built (design rule 13).
    card.sync(sheetFor === 'add' ? (view === 'existing' ? 'Add what’s there now · Existing' : 'Add new · part of the design') : title, () => (sheetFor === 'add' ? closeSheet() : sheetDone()));
    fitPlan();
  }

  /** The add grid: every kind of thing, by its icon, onto the wall last worked on. */
  function addGrid(ws: Wall[]): HTMLElement {
    const ids = new Set(ws.map((w) => w.id));
    const wallId = lastWallId && ids.has(lastWallId) ? lastWallId : ws[0]?.id;
    if (!wallId) return h('p', { class: 'note' }, 'Enter the room first.');
    const status = view === 'existing' ? 'existing' : 'new';
    const which = h(
      'p',
      { class: `add-which ${status}` },
      status === 'existing' ? 'Existing: what’s in the room today. For new work, switch to Design.' : 'New: part of the design. For what’s there today, switch to Existing.',
    );
    const tile = (label: string, svg: string, run: () => void) => {
      const b = h('button', { class: 'add-tile', type: 'button', onclick: run }, label);
      const ic = h('span', { 'aria-hidden': 'true' });
      ic.innerHTML = svg;
      b.prepend(ic);
      return b;
    };
    // Pick the thing, then tap the wall it's on (owner, Dec 7).
    const addItem = (t: PlanItemType) => () => startPlacing(t, status);
    const addPoint = (kind: PointKind) => () => {
      const pt = placePoint(kind, wallId, status);
      // Show the trade of what was just added, so it doesn't land hidden.
      if (!mepShows(mep.show, POINTS[kind].trade)) mep.set(POINTS[kind].trade);
      lastWallId = wallId;
      changed(true);
      openSheet(pt.id);
    };
    const group = (t: string, tiles: HTMLElement[]) => [h('h3', { class: 'add-group' }, t), h('div', { class: 'add-grid' }, tiles)];
    const pointIcon = (k: PointKind) => itemIcon(newPoint(k, wallId, status, 0, 0));
    return h(
      'div',
      { class: 'stack' },
      which,
      ...group(
        'Fixtures',
        (['tub', 'shower', 'toilet', 'vanity'] as PlanItemType[]).map((t) => tile(ITEM_NAMES[t], namedIcon(t), addItem(t))),
      ),
      // A partition (owner, Dec 9: "I think just trying to find the add button and making it go to the right place"):
      // pick it, tap the wall, it lands there (tight to a tub or shower end), its numbers open.
      ...group('Drawings', [tile('Section cut', namedIcon('section'), () => startPlacing('section', status))]),
      ...group('Walls', [tile('Partition', namedIcon('partition'), () => startPlacing('partition', status)), tile('Bulkhead', namedIcon('bulkhead'), addItem('bulkhead')), tile('Bulkhead shape', namedIcon('bulkheadShape'), () => startOutline(status))]),
      ...group(
        'On the wall',
        (['door', 'window', 'mirror', 'medicine-cabinet'] as PlanItemType[]).map((t) => tile(t === 'medicine-cabinet' ? 'Med. cabinet' : ITEM_NAMES[t], namedIcon(t), addItem(t))),
      ),
      h(
        'div',
        { class: 'field' },
        h('span', {}, 'MEP points go on wall'),
        chips(
          'Add to wall',
          ws.map((w) => [w.id, String(w.number)] as [string, string]),
          wallId,
          (v) => {
            lastWallId = v;
            focusWallId = v;
            renderSheet();
            renderPlan();
          },
        ),
      ),
      ...group(
        'Mechanical, electrical, plumbing',
        (['ceilingLight', 'recessed', 'pendant', 'fan', 'light', 'outlet', 'switch', 'register', 'valve', 'head', 'handheld'] as PointKind[]).map((k) => tile(POINTS[k].name.replace('Handheld shower', 'Handheld'), pointIcon(k), addPoint(k))),
      ),
      h('p', { class: 'small muted', style: 'margin:0' }, 'Pick a door, window, fixture, partition or bulkhead, then tap the wall it’s on (a bulkhead shape: tap its corners). Slide it into place on the drawing, or set its numbers.'),
    );
  }

  function renderPlan() {
    // Bulkheads set Full length or To the far wall follow the walls (owner, Dec 17).
    fitBulkheads(doc, room.id);
    mep.paint();
    paintCol();
    turnBtn.hidden = build || walking() || !walls().length || !geometry(doc, room.id).closed;
    const g = geom();
    const ws = walls();
    // Walking the room: plain lines and the turn arrows (owner, Dec 2).
    if (walking()) {
      svgWrap.innerHTML = walkSvg(ws, room.startHeading ?? 0, false);
      return;
    }
    const { checks, zones } = runChecks({ room: g, walls: ws, items: doc.items });
    const F = view === 'framing' && g.closed && !g.problems.length ? framing(g, ws, doc.items) : undefined;
    const hl = focusWallId ? ws.findIndex((w) => w.id === focusWallId) : -1;
    // MEP on: everything else goes light, no fill or clearance shading, so the points read first (owner, Dec 4).
    svgWrap.classList.toggle('mep-on', mep.show !== 'none');
    svgWrap.innerHTML = ws.length
      ? planNotes(viewDoc(), drawPlan({
          room: g,
          walls: ws,
          items: doc.items,
          view,
          zones: clearances ? zones : [],
          activeId: dragId ?? focusItemId,
          framing: F,
          // In Demo the wall colors are the marks; no selection color on top.
          highlightWall: hl >= 0 && view !== 'demo' ? hl : null,
          showDims: dims && size !== 'small', // too small to read: the numbers come back with the size
          labels,
          wallNumbers: wallNums,
          nextWall: !room.drawn,
          // MEP in every view (owner, Dec 4); in Demo, turn a trade on to cap its points.
          points: size === 'small' && !build ? 'none' : mep.show, // too small to use (owner, Dec 10)
          demoFloor: !!room.demoFloor,
          moves: view === 'design' && mep.show !== 'none' ? planChanges(doc).list.filter((c) => mepShows(mep.show, c.trade) && (c.action === 'move' || c.action === 'new')).map((c) => ({ from: c.from, to: c.to, kind: c.action as 'move' | 'new' })) : undefined,
          hitPad: pxPerInch ? TOUCH_PAD_PX / pxPerInch : undefined,
          // Section cuts (owner, Dec 17), on every view but Framing.
          sections: view === 'framing' ? undefined : sectionsOf(doc),
          activeSection: sheetFor?.startsWith('sec:') ? sheetFor.slice(4) : null,
        }))
      : '';
    // A drawn room opened by a change: the gap card (redrawn with the drawing, since a length edit only redraws it).
    gapCard.hidden = !(!g.closed && ws.length >= 3 && !walking());
    if (!gapCard.hidden) paintGap();
    // An open room: a crosshair through the starting corner, the line the walls have to reach (Dec 3).
    if (ws.length >= 2 && !g.closed) {
      const sv = svgWrap.querySelector('svg');
      const vb = (sv?.getAttribute('viewBox') ?? '').split(/\s+/).map(Number);
      if (sv && vb.length === 4) {
        const s0 = g.inner[0] ?? { x: 0, y: 0 };
        sv.insertAdjacentHTML('beforeend', `<g class="plan-guide"><line x1="${vb[0]}" y1="${s0.y}" x2="${vb[0]! + vb[2]!}" y2="${s0.y}"/><line x1="${s0.x}" y1="${vb[1]}" x2="${s0.x}" y2="${vb[1]! + vb[3]!}"/></g>`);
      }
    }
    // Measuring (owner, Dec 20): the drawing black and white, Measure's marks on it.
    mt.redrawn();
    paintOutline();
    // Viewing (not Build): one finger pans, pinch zooms, double tap zooms; the zoom is kept across redraws (owner, Dec 3:
    // "Build is building. the other is for viewing").
    planPz?.destroy();
    planPz = null;
    const svgEl = svgWrap.querySelector('svg');
    if (svgEl && !build) {
      const home = svgEl.getAttribute('viewBox') ?? '';
      if (home !== planHome) {
        planHome = home;
        planVb = null;
      }
      planPz = panZoom(svgEl, { start: planVb, onChange: (v) => (planVb = v), oneFinger: () => !measuring });
    }
    // Size the touch areas in screen pixels: redraw once if the drawing's scale changed a lot.
    const scale = svgWrap.querySelector('svg')?.getScreenCTM()?.a ?? 0;
    if (scale > 0 && Math.abs(scale - pxPerInch) / scale > 0.15) {
      pxPerInch = scale;
      renderPlan();
      return;
    }
    renderFraming(F, g);
    markSelected();
    if (!ws.length) svgWrap.append(h('p', { class: 'empty' }, 'Enter the room below to see the plan.'));
    hint.textContent = HINTS[view];

    checksList.replaceChildren(
      ...(checks.length
        ? checks.map((c) => h('li', {}, h('i', { class: `dot ${c.level}` }), h('span', {}, c.text)))
        : [h('li', {}, h('i', { class: 'dot ok' }), h('span', {}, 'Add fixtures to check clearances.'))]),
    );
    renderCloseStatus(g, ws);
    renderReadout(checks, g);
  }

  /** The readout shows outside Build once the room is closed; Build and an open room keep the old cards. */
  function readoutOn(): boolean {
    return !build && !walking() && walls().length > 0 && geom().closed;
  }
  function renderReadout(checks: Check[], g: RoomGeom) {
    const on = readoutOn();
    main.classList.toggle('readout-on', on);
    readout.hidden = !on;
    const problems = checks.filter((c) => c.level !== 'ok');
    // In the panel the checks are part of what you pull up (owner, Dec 16 mock-up): always there above the walls.
    checksCard.hidden = on && !checksOpen && !problems.length && !panelOn();
    // The panel's top line, in Build as well as viewing.
    const worst0 = problems.some((c) => c.level === 'bad') ? 'bad' : problems.length ? 'warn' : 'ok';
    pp.setLine(
      h('b', { class: problems.length ? `pk-${worst0}` : '' }, !checks.length ? 'No checks yet' : problems.length ? `${problems.length} to look at` : 'Checks ✓'),
      h('span', {}, ` · ${(g.area / 144).toFixed(1)} sq ft · ${formatInches(room.ceilingHeight)} ceiling`),
    );
    if (!on) return;
    const ws = walls();
    const vis = doc.items.filter((it) => ws.some((w) => w.id === it.wallId) && visibleIn(view, it));
    const guesses = vis.reduce((n, it) => n + (it.defaults?.length ? 1 : 0), 0);
    const tile = (label: string, value: string, cls: string, onclick?: () => void) =>
      h(onclick ? 'button' : 'div', { class: `rd-tile ${cls}`, ...(onclick ? { type: 'button', onclick } : {}) }, h('span', { class: 'rd-label' }, label), h('span', { class: 'rd-value' }, value));
    const worst = problems.some((c) => c.level === 'bad') ? 'bad' : problems.length ? 'warn' : 'ok';

    const toggleChecks = () => {
      checksOpen = !checksOpen;
      renderPlan();
      if (checksOpen) checksCard.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    };
    const tiles = h(
      'div',
      { class: 'rd-tiles' },
      tile('Checks', !checks.length ? 'None yet' : problems.length ? `${problems.length} to look at` : `${checks.length} of ${checks.length} ✓`, `rd-${checks.length ? worst : 'none'}`, checks.length ? toggleChecks : undefined),
      tile('Floor', `${(g.area / 144).toFixed(1)} sq ft`, ''),
      guesses
        ? tile('To confirm', `${guesses} default${guesses === 1 ? '' : 's'}`, 'rd-confirm', () => pickTab('things'))
        : tile('Ceiling', formatInches(room.ceilingHeight), ''),
    );
    const studs = ws.every((w) => w.studSize === ws[0]!.studSize) ? (ws[0]!.studSize === '2x6' ? '2×6' : ws[0]!.studSize === '2x4' ? '2×4' : '') : 'mixed studs';
    const openNotes = notesOf(doc).filter((n) => !n.resolved && !n.archived).length;
    const line = [guesses ? `${formatInches(room.ceilingHeight)} ceiling` : '', `${wallRows(doc, room.id, view).length} walls`, studs, openNotes ? `${openNotes} open note${openNotes === 1 ? '' : 's'}` : '']
      .filter(Boolean)
      .join(' · ');
    const tabsEl = h(
      'div',
      { class: 'rd-switch', role: 'tablist', 'aria-label': 'Show' },
      (
        [
          ['walls', 'Walls'],
          ['things', 'In the room'],
          ['mep', 'MEP'],
        ] as [ReadTab, string][]
      ).map(([k, label]) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(readTab === k), onclick: () => pickTab(k) }, label)),
    );
    readout.replaceChildren(tiles, h('p', { class: 'rd-line' }, line), tabsEl, readList());
  }
  function pickTab(k: ReadTab) {
    readTab = k;
    try {
      localStorage.setItem(READ_TAB_KEY, k);
    } catch {
      /* fine without */
    }
    renderPlan();
  }
  /** A row: tap shows it on the plan with its sheet (read only outside Build). */
  function readRow(r: ReadRow): HTMLElement {
    const it = doc.items.find((i) => i.id === r.open);
    const wallId = r.open.startsWith('wall:') ? r.open.slice(5) : it?.wallId ?? null;
    const sel = r.open.startsWith('wall:') ? !focusItemId && focusWallId === wallId : focusItemId === r.open;
    return h(
      'button',
      {
        type: 'button',
        class: `rd-row${sel ? ' sel' : ''}`,
        onclick: () => {
          // The vanity outlet: on its wall's vanity zone.
          if (r.open.startsWith('vanity:')) {
            location.hash = href({ name: 'wall', jobId, wallId: r.open.slice(7), tab: 'zone' });
            return;
          }
          focusWallId = wallId;
          focusItemId = r.open.startsWith('wall:') ? null : r.open;
          openSheet(r.open);
          renderPlan();
        },
      },
      r.tag ? h('span', { class: 'rd-tag' }, r.tag) : null,
      h('span', { class: 'rd-main' }, h('b', {}, r.title, r.defaults ? h('i', { class: 'rd-default' }, 'default') : null), r.sub ? h('span', { class: 'rd-sub' }, r.sub) : null),
      r.end ? h('span', { class: 'rd-end' }, r.end) : null,
    );
  }
  function readList(): HTMLElement {
    if (readTab === 'walls') return h('div', { class: 'rd-list' }, wallRows(doc, room.id, view).map(readRow));
    if (readTab === 'things') {
      const rows = thingRows(doc, room.id, view);
      return rows.length
        ? h('div', { class: 'rd-list' }, rows.map(readRow), h('p', { class: 'rd-foot' }, 'Sizes: along the wall × out from it. Doors: the opening. Windows and mirrors: wide × tall. Toilets: rough-in.'))
        : h('p', { class: 'rd-empty' }, 'Nothing in the room yet. Build, then + to add a door, window or fixture.');
    }
    const groups = mepGroups(doc, room.id, view);
    return groups.length
      ? h('div', { class: 'rd-list' }, groups.flatMap((gr) => [h('div', { class: 'rd-group' }, gr.title), ...gr.rows.map(readRow)]))
      : h('p', { class: 'rd-empty' }, 'No plumbing, electrical or mechanical points yet. In Build, turn on MEP and + to add them.');
  }

  function table(head: string[], rows: string[][]): HTMLElement {
    return h(
      'table',
      { class: 'schedule' },
      h('thead', {}, h('tr', {}, head.map((t) => h('th', {}, t)))),
      h('tbody', {}, rows.map((r) => h('tr', {}, r.map((c) => h('td', {}, c))))),
    );
  }

  function renderFraming(F: ReturnType<typeof framing> | undefined, g: RoomGeom) {
    framingCard.hidden = view !== 'framing';
    if (view !== 'framing') return;
    if (!F) {
      framingCard.replaceChildren(h('h2', {}, 'Framing'), h('p', { class: 'note' }, 'Close the room to see its framing.'));
      return;
    }
    framingCard.replaceChildren(
      h('h2', {}, 'Rough-in locations'),
      F.rough.length ? table(['Item', 'Wall', 'Location'], F.rough.map((r) => [r.item, r.wall, r.location])) : h('p', { class: 'note' }, 'No fixtures yet.'),
      h('h2', {}, 'Blocking'),
      F.blocking.length
        ? table(['Wall', 'From left corner framing', 'For'], F.blocking.map((b) => [String(b.wall + 1), blockingText(F, b, g), b.label]))
        : h('p', { class: 'note' }, 'None.'),
      h('h2', {}, 'Framing takeoff'),
      table(
        ['Item', 'Quantity'],
        [
          ['Studs', `${F.studs} (all walls, before waste)`],
          ['Plates', `${Math.ceil(F.plate / 12)} ft (bottom + single top)`],
          ...F.headers.map((hd) => [`Header, wall ${hd.wall + 1}`, `${formatInches(hd.width + 3)} long for a ${formatInches(hd.width)} ${hd.type} RO`]),
        ],
      ),
      ...(F.angledCorners
        ? [h('p', { class: 'note' }, 'This room has corners that aren’t square. Their plates are laid out to the framing faces; check those corners by hand.')]
        : []),
    );
  }

  function renderCloseStatus(g: RoomGeom, ws: Wall[]) {
    if (ws.length === 0) {
      closeStatus.textContent = '';
      return;
    }
    const missing = ws.find((w) => !(w.length > 0));
    if (ws.length < 3) closeStatus.textContent = 'Keep adding walls until you are back at the starting corner.';
    else if (missing) closeStatus.textContent = `Wall ${missing.number} needs a length.`;
    else if (g.closed) closeStatus.textContent = `The room closes. Floor area ${(g.area / 144).toFixed(1)} sq ft.`;
    else {
      const gap = Math.hypot(g.gap.x, g.gap.y);
      const sq = squareGap(g);
      let t = `The walls miss the starting corner by ${formatInches(gap)}.`;
      if (sq) {
        const parts: string[] = [];
        if (sq.across > 1 / 32) parts.push(`walls running across are off by ${formatInches(sq.across)}`);
        if (sq.upDown > 1 / 32) parts.push(`walls running up and down are off by ${formatInches(sq.upDown)}`);
        t += ` The ${parts.join(', and the ')}. Recheck those, or use the ways to close it above.`;
      }
      closeStatus.textContent = t;
    }
    closeStatus.classList.toggle('bad', ws.length >= 3 && !g.closed && !missing);
  }

  function changed(structural = false) {
    saver.schedule();
    if (structural) renderAll();
    else renderPlan();
  }

  /* ----- room: walls ----- */
  /**
   * Start the room over (owner, Dec 14: "I built a 10'x10' room quickly ... didn't have a way to restart
   * without deleting the project. I wanted to restart with drawing the room by hand"). Out in the open
   * on the Room card, not in a menu; an empty room asks less. Then the room's start shows again:
   * Length and Width, or draw it by hand.
   */
  function startRoomOver() {
    const ids = new Set(walls().map((w) => w.id));
    const on = doc.items.filter((it) => ids.has(it.wallId)).length;
    const ask = on
      ? `Take off every wall and the ${on} thing${on === 1 ? '' : 's'} on them, and start the room over?`
      : 'Take off the walls and start the room over?';
    if (!confirm(ask)) return;
    for (const w of walls()) deleteWall(doc, w.id);
    delete room.startHeading;
    changed(true);
    setTimeout(() => roomBody.scrollIntoView({ block: 'start', behavior: 'smooth' }), 50);
  }

  function startOverButton(): HTMLElement {
    return h('button', { class: 'btn danger', type: 'button', onclick: () => startRoomOver() }, 'Start the room over');
  }

  function quickStart(): HTMLElement {
    let a = 0;
    let b = 0;
    return h(
      'div',
      { class: 'stack' },
      h('p', { class: 'muted', style: 'margin:0' }, 'Length and width for a plain rectangle, or draw it by hand.'),
      h(
        'div',
        { class: 'subcard stack' },
        h('div', { class: 'form-grid' }, lengthField('Length', 0, (v) => (a = v)), lengthField('Width', 0, (v) => (b = v))),
        h(
          'button',
          {
            class: 'btn primary',
            type: 'button',
            onclick: () => {
              if (!(a > 0 && b > 0)) return toast('Enter the length and the width.', 'error');
              if (a < TOO_SHORT || b < TOO_SHORT) return toast("That’s under 2'. Tap ft after the feet: 8 ft 5 1/2.", 'error');
              makeRectangle(doc, room.id, a, b);
              changed(true);
            },
          },
          'Build it',
        ),
      ),
      h(
        'div',
        { class: 'subcard stack' },
        h('button', { class: 'btn', type: 'button', onclick: () => sketch() }, 'More than four walls: draw by hand'),
      ),
    );
  }

  /** An angled corner (rare; drawn rooms are square): its angle, or square it up. No turn words (owner, Dec 3). */
  function turnControls(w: Wall): HTMLElement {
    const mag = Math.abs(w.turn) || 90;
    const dir = w.turn < 0 ? -1 : 1;
    const deg = h('input', { type: 'text', autocomplete: 'off', value: String(mag), 'aria-label': 'Corner angle in degrees', ...keypadAttrs() });
    deg.addEventListener('input', () => {
      const v = Number(deg.value);
      const ok = Number.isFinite(v) && v >= 1 && v <= 135;
      deg.setAttribute('aria-invalid', String(!ok));
      if (ok) {
        w.turn = dir * v;
        changed();
      }
    });
    return h(
      'div',
      { class: 'field' },
      h('span', {}, `Corner at the end of wall ${w.number}`),
      h(
        'div',
        { class: 'row' },
        h('div', { class: 'deg' }, deg, h('span', { class: 'unit' }, '°')),
        h('button', { class: 'btn small-btn', type: 'button', onclick: () => { w.turn = dir * 90; changed(true); } }, 'Make it square'),
      ),
    );
  }

  /**
   * Add a partition (owner, Dec 9): the knee wall between a shower and a tub.
   * The wall splits into five real walls, so each side gets its own elevation
   * and a tub or shower fits wall to wall on either back wall.
   */
  function partitionBox(w: Wall): HTMLElement {
    const box = h('div', { class: 'subcard stack partition-box' });
    const closedView = () =>
      box.replaceChildren(
        h('button', { class: 'btn', type: 'button', onclick: () => openView() }, '+ Add a partition'),
        h('p', { class: 'small muted', style: 'margin:0' }, 'A wall coming off this one, like the one between a shower and a tub.'),
      );
    const openView = () => {
      let from = 0;
      let deep = 0;
      let thick = 4.5;
      const thickIn = h('input', { type: 'text', autocomplete: 'off', value: '4 1/2', 'aria-label': 'Partition thickness', ...keypadAttrs() });
      const thickRead = h('span', { class: 'len-read small muted' }, '');
      const readThick = () => {
        const v = parseInches(thickIn.value);
        thick = v ?? 0;
        thickIn.setAttribute('aria-invalid', String(!(thick > 0)));
        thickRead.textContent = thick > 0 ? formatInches(thick) : 'Not a length';
      };
      thickIn.addEventListener('input', readThick);
      readThick();
      box.replaceChildren(
        h('b', {}, `Partition on wall ${w.number}`),
        h(
          'div',
          { class: 'form-grid' },
          lengthField('From left corner', 0, (v) => (from = v)),
          lengthField('Into the room', 0, (v) => (deep = v)),
          h('label', { class: 'field len-field' }, h('span', {}, 'Thickness'), thickIn, thickRead),
        ),
        h('p', { class: 'small muted', style: 'margin:0' }, 'From the left corner as you face the wall to the near face of the partition. 2×4 with 1/2″ board both sides is 4 1/2″.'),
        h(
          'div',
          { class: 'row' },
          h(
            'button',
            {
              class: 'btn primary',
              type: 'button',
              onclick: () => {
                const r = addPartition(doc, w.id, from, deep, thick);
                if ('error' in r) return toast(r.error, 'error');
                const [a, , , , b] = r.walls;
                toast(`Wall ${w.number} is now walls ${a!.number}–${b!.number}: back wall, partition, back wall.`);
                closeSheet();
                changed(true);
              },
            },
            'Add it',
          ),
          h('button', { class: 'btn', type: 'button', onclick: () => closedView() }, 'Cancel'),
        ),
      );
    };
    closedView();
    return box;
  }

  /** A partition that's in: its numbers (from the left corner, into the room, thickness), Update, or take it out. */
  function partitionEditor(p: Partition): HTMLElement {
    let from = p.fromLeft;
    let deep = p.depth;
    let thick = p.thickness;
    let tall = p.height ?? 0;
    // A pony wall's cap and the glass on top (owner, Dec 27).
    let cap = p.cap;
    let glassOn = !!p.glassTop;
    let glassTop = p.glassTop ?? glassTopStart();
    const capSeg = h('div', { class: 'seg', role: 'group', 'aria-label': 'Cap' });
    const glassSeg = h('div', { class: 'seg', role: 'group', 'aria-label': 'Glass on top' });
    const glassField = lengthField('Glass top AFF', glassTop, (v) => (glassTop = v));
    const paintTop = () => {
      capSeg.replaceChildren(
        ...([[null, 'None'], ['tile', 'Tile'], ['stone', 'Stone']] as const).map(([v, label]) =>
          h('button', { type: 'button', 'aria-pressed': String(cap === v), onclick: () => { cap = v; paintTop(); } }, label),
        ),
      );
      glassSeg.replaceChildren(
        ...([[false, 'None'], [true, 'Fixed glass']] as const).map(([v, label]) =>
          h('button', { type: 'button', 'aria-pressed': String(glassOn === v), onclick: () => { glassOn = v; paintTop(); } }, label),
        ),
      );
      glassField.hidden = !glassOn;
    };
    paintTop();
    const thickIn = h('input', { type: 'text', autocomplete: 'off', value: formatInches(p.thickness, { mark: false }), 'aria-label': 'Partition thickness', ...keypadAttrs() });
    const thickRead = h('span', { class: 'len-read small muted' }, '');
    const readThick = () => {
      const v = parseInches(thickIn.value);
      thick = v ?? 0;
      thickIn.setAttribute('aria-invalid', String(!(thick > 0)));
      thickRead.textContent = thick > 0 ? formatInches(thick) : 'Not a length';
    };
    thickIn.addEventListener('input', readThick);
    readThick();
    const back = `wall ${p.leftBack.number}${p.rightBack.number !== p.leftBack.number ? ` and ${p.rightBack.number}` : ''}`;
    return h(
      'div',
      { class: 'subcard stack partition-box' },
      h('b', {}, `Partition off ${back}`),
      h(
        'div',
        { class: 'form-grid' },
        lengthField('From left corner', p.fromLeft, (v) => (from = v)),
        lengthField('Into the room', p.depth, (v) => (deep = v)),
        h('label', { class: 'field len-field' }, h('span', {}, 'Thickness'), thickIn, thickRead),
        // A pony wall (owner, Dec 24): blank = to the ceiling.
        lengthField('Height (pony wall)', p.height ?? 0, (v) => (tall = v)),
      ),
      h('p', { class: 'small muted', style: 'margin:0' }, 'Height: leave blank for a full-height wall.'),
      h('div', { class: 'stack pony-top' },
        h('span', { class: 'small' }, 'Cap (pony wall)'),
        capSeg,
        // With a shower across it, the glass is the shower's (owner, Dec 27): one enclosure, picked in its card.
        ...(partitionShower(doc, p)
          ? [h('p', { class: 'small muted pony-glass-note', style: 'margin:0' }, 'Glass on top: set in the shower\'s card (Glass → Door + pony glass).')]
          : [h('span', { class: 'small' }, 'Glass on top'), glassSeg, glassField]),
        h('p', { class: 'small muted', style: 'margin:0' }, 'Tile cap ⅜″, flush with the sides. Stone cap ¾″, ½″ past the sides and end. The glass stands on the cap\'s center, the pony\'s whole length; its top starts level with the shower door.'),
      ),
      h('p', { class: 'small muted', style: 'margin:0' }, `From wall ${p.leftBack.number}'s left corner as you face it to the near face of the partition. Things on the back walls stay where they are.`),
      h(
        'div',
        { class: 'row' },
        h(
          'button',
          {
            class: 'btn primary',
            type: 'button',
            onclick: () => {
              const e = setPartition(doc, p, from, deep, thick, tall > 0 ? tall : null, { cap, glassTop: glassOn && !partitionShower(doc, p) ? glassTop : null });
              if (e) return toast(e.error, 'error');
              toast('Partition changed.');
              changed(true);
              renderSheet();
            },
          },
          'Update',
        ),
        h(
          'button',
          {
            class: 'btn danger',
            type: 'button',
            onclick: () => {
              const n = doc.items.filter((it) => [p.sideL.id, p.end.id, p.sideR.id].includes(it.wallId)).length;
              if (!confirm(`Take the partition out?${n ? ` The ${n} thing${n > 1 ? 's' : ''} on it go too.` : ''} Wall ${p.leftBack.number} becomes one wall again.`)) return;
              removePartition(doc, p);
              toast(`Partition out. Wall ${p.leftBack.number} is one wall again.`);
              closeSheet();
              changed(true);
            },
          },
          'Take it out',
        ),
      ),
    );
  }

  /** "Wall 3 · Shower back wall", or just "Wall 3" when nothing names it. */
  const wallTitle = (w: Wall) => (wallName(doc, w) === `Wall ${w.number}` ? `Wall ${w.number}` : `Wall ${w.number} · ${wallName(doc, w)}`);

  /** The wall's name (owner, Dec 9): the app's from what's on it, or type your own; blank goes back to the app's. */
  function wallNameField(w: Wall): HTMLElement {
    const auto = autoWallName(doc, w);
    const input = h('input', { type: 'text', autocomplete: 'off', autocapitalize: 'sentences', enterkeyhint: 'done', value: w.name ?? '', placeholder: auto, 'aria-label': `Wall ${w.number} name` });
    input.addEventListener('input', () => {
      w.name = input.value.trim() || null;
      const head = sheet.querySelector('.sheet-head h2');
      if (head) head.textContent = wallTitle(w);
      saver.schedule();
    });
    input.addEventListener('change', () => renderPlan());
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') input.blur();
    });
    return h('label', { class: 'field wall-name' }, h('span', {}, 'Name'), input, h('small', { class: 'muted' }, `Blank: “${auto}”, from what’s on it.`));
  }

  function wallRow(w: Wall, isLast: boolean, closed: boolean, open = false): HTMLElement {
    if (folded.has(w.id) && !open) {
      // No turn words (owner, Dec 3): the drawing shows which way the walls go. Only an angled corner is named.
      const turn = isLast && closed ? '' : Math.abs(w.turn) === 90 ? '' : ` · ${Math.abs(w.turn)}° corner`;
      return h(
        'div',
        { class: 'wall-row folded', 'data-wall': w.id },
        h('button', { class: 'wall-num', type: 'button', 'aria-label': `Wall ${w.number}: show it and open its fields`, onclick: () => badgeTap(w.id, w.id, true) }, String(w.number)),
        h(
          'button',
          { class: 'fold-head', type: 'button', 'aria-expanded': 'false', onclick: () => unfold(w.id) },
          h('b', {}, `Wall ${w.number}`),
          h('span', {}, `${w.length > 0 ? ftIn(w.length) : 'no length'} · ${w.studSize === '2x6' ? '2×6' : '2×4'}${turn}`),
        ),
      );
    }
    return h(
      'div',
      { class: 'wall-row', 'data-wall': w.id },
      h('button', { class: 'wall-num', type: 'button', 'aria-label': `Wall ${w.number}: show it and fold its fields`, onclick: () => badgeTap(w.id, w.id, true) }, String(w.number)),
      h(
        'div',
        { class: 'wall-fields' },
        h(
          'div',
          { class: 'wall-top' },
          // The tape's number; "To tile" below adds the tile back (owner, Dec 12).
          feetInches(`Wall ${w.number}`, tapeLength(w), (v) => {
            setTape(w, v);
            changed();
          }),
          h(
          'div',
          { class: 'field' },
          h('span', {}, 'Studs'),
          chips<StudSize>(
            `Wall ${w.number} studs`,
            [
              ['2x4', '2×4'],
              ['2x6', '2×6'],
            ],
            w.studSize,
            (v) => {
              w.studSize = v;
              changed(true);
            },
          ),
        ),
        ),
        toTileChoice(w, () => changed(true)),
        // Square corners need no words (owner, Dec 3); an angled one keeps its angle box.
        !(isLast && closed) && Math.abs(w.turn) !== 90 ? turnControls(w) : null,
        h('div', { class: 'row' }, h('button', { class: 'btn small-btn', type: 'button', onclick: () => fold(w.id) }, `Finish wall ${w.number}`)),
      ),
      menuButton(`Wall ${w.number} actions`, [
        {
          // In the view you're in (owner, Dec 5: elevations "linked like the plans are").
          label: `Open wall ${w.number} (${VIEW_NAMES[view]})`,
          run: () => {
            location.hash = href({ name: 'wall', jobId, wallId: w.id, tab: view === 'design' ? designPart(doc, w) : view });
          },
        },
        {
          label: 'Delete this wall',
          danger: true,
          run: () => {
            const n = doc.items.filter((it) => it.wallId === w.id).length;
            if (n && !confirm(`Wall ${w.number} has ${n} item${n > 1 ? 's' : ''} on it. Delete the wall and ${n > 1 ? 'them' : 'it'}?`)) return;
            deleteWall(doc, w.id);
            changed(true);
          },
        },
      ]),
    );
  }

  function renderRoom() {
    const ws = walls();
    const closed = geom().closed;
    if (!ws.length) {
      roomBody.replaceChildren(quickStart());
      return;
    }
    if (walking()) {
      roomBody.replaceChildren(walker());
      return;
    }
    // Readout on: the walls are read above; lengths and studs change in Build (tap a wall). What's left here
    // is what has no other home: the ceiling, adding a wall, turning the plan, starting over.
    if (readoutOn()) {
      roomBody.replaceChildren(
        h(
          'div',
          { class: 'row' },
          h('button', { class: 'btn', type: 'button', onclick: () => focusNewWall(insertWall(doc, room.id)) }, 'Add wall'),
          h('button', { class: 'btn', type: 'button', 'aria-label': 'Rotate the plan 90°', onclick: () => rotatePlan() }, icon(ICONS.rotate), ' Rotate 90°'),
          startOverButton(),
        ),
        h(
          'div',
          { class: 'form-grid' },
          inchInput('Ceiling height', room.ceilingHeight, (v) => {
            room.ceilingHeight = v;
            saver.schedule();
          }),
        ),
      );
      return;
    }
    roomBody.replaceChildren(
      h('p', { class: 'small muted', style: 'margin:0' }, 'The walls in the order they were drawn, from the starting corner. Tap one to change its length or studs.'),
      h('div', { class: 'wall-list' }, ws.map((w, i) => wallRow(w, i === ws.length - 1, closed))),
      closeStatus,
      h(
        'div',
        { class: 'row' },
        h(
          'button',
          {
            class: 'btn',
            type: 'button',
            onclick: () => {
              focusNewWall(insertWall(doc, room.id));
            },
          },
          'Add wall',
        ),
        closed ? h('button', { class: 'btn', type: 'button', 'aria-label': 'Rotate the plan 90°', onclick: () => rotatePlan() }, icon(ICONS.rotate), ' Rotate 90°') : null,
        // "Fill in last two walls" is gone (owner, Dec 3: it guessed; the gap card closes it by one wall, or redraw).
        null,
        startOverButton(),
      ),
      h(
        'div',
        { class: 'form-grid' },
        inchInput('Ceiling height', room.ceilingHeight, (v) => {
          room.ceilingHeight = v;
          saver.schedule();
        }),
      ),
    );
  }

  /* ----- design: what changes in the plumbing and electrical ----- */
  function changesCard(): HTMLElement {
    const { list, counts } = planChanges(doc);
    const group = (t: string, a: ChangeAction[], cls: string) => {
      const xs = list.filter((c) => a.includes(c.action));
      return xs.length ? [h('h4', { style: 'margin:6px 0 0' }, t), h('ul', { class: 'checks' }, xs.map((c) => h('li', {}, h('i', { class: `dot ${cls}` }), h('span', {}, c.text))))] : [];
    };
    return h(
      'div',
      { class: 'subcard stack' },
      h(
        'div',
        { class: 'row' },
        h('h3', {}, 'Plumbing and electrical changes'),
        h('span', { class: 'spacer' }),
        list.length
          ? h(
              'button',
              {
                class: 'btn small-btn',
                type: 'button',
                onclick: async () => {
                  try {
                    await navigator.clipboard.writeText(changesText(doc));
                    toast('Changes copied');
                  } catch {
                    toast('Could not copy on this device.', 'error');
                  }
                },
              },
              'Copy',
            )
          : null,
      ),
      list.length
        ? h('p', { class: 'small muted', style: 'margin:0' }, `New fixtures tied to the existing plumbing: ${counts.move} to move, ${counts.new} new, ${counts.reuse} no change (within ${NO_CHANGE}″). Distances are from the plan; adjust on site.`)
        : h('p', { class: 'small muted', style: 'margin:0' }, 'Add the new fixtures (or use “Move it in the design” on an existing one) and this lists what moves, what’s new and what’s reused.'),
      ...group('Move', ['move'], 'warn'),
      ...group('New', ['new'], 'ans'),
      ...group('Check', ['check'], 'bad'),
      ...group('Cap', ['cap', 'unused'], 'warn'),
      ...group('No change', ['reuse'], 'ok'),
    );
  }

  /* ----- demo ----- */
  /** Mark something coming out (or staying). Plumbing points come out as a cap. */
  function toggleDemo(it: Item) {
    if (it.status === 'new') return;
    it.status = it.status === 'remove' ? 'existing' : 'remove';
    const name = isPoint(it) ? pointName(it) : itemName(it);
    toast(it.status === 'remove' ? (isPoint(it) ? `${name}: cap it` : `${name}: comes out`) : `${name}: stays`);
    changed(true);
  }
  const WALL_DEMO: [string, string][] = [
    ['', 'Stays'],
    ['gut', 'Gut to studs'],
    ['remove', 'Wall comes out'],
  ];
  function cycleWallDemo(w: Wall) {
    w.demo = !w.demo ? 'gut' : w.demo === 'gut' ? 'remove' : null;
    toast(`Wall ${w.number}: ${WALL_DEMO.find(([k]) => k === (w.demo ?? ''))![1].toLowerCase()}`);
    changed(true);
  }

  function demoCards(ws: Wall[]): HTMLElement[] {
    const ids = new Set(ws.map((w) => w.id));
    const existing = doc.items.filter((it) => ids.has(it.wallId) && it.status !== 'new' && (isPlanItem(it) || isPoint(it)));
    const d = demoList(doc);
    const row = (label: string, ctl: HTMLElement) => h('div', { class: 'field' }, h('span', {}, label), ctl);
    const list = (t: string, xs: string[]) => (xs.length ? [h('h3', {}, t), h('ul', { class: 'how' }, xs.map((x) => h('li', {}, x)))] : []);
    return [
      h(
        'div',
        { class: 'subcard stack' },
        h('h3', {}, 'Room'),
        h(
          'div',
          { class: 'form-grid' },
          row(
            'Floor',
            chips('Floor', [['stays', 'Stays'], ['up', 'Comes up']] as [string, string][], room.demoFloor ? 'up' : 'stays', (v) => {
              room.demoFloor = v === 'up';
              changed(true);
            }),
          ),
          row(
            'Ceiling',
            chips('Ceiling', [['stays', 'Stays'], ['down', 'Comes down']] as [string, string][], room.demoCeiling ? 'down' : 'stays', (v) => {
              room.demoCeiling = v === 'down';
              changed(true);
            }),
          ),
        ),
      ),
      h(
        'div',
        { class: 'subcard stack' },
        h('h3', {}, 'Walls'),
        h(
          'div',
          { class: 'form-grid' },
          ws.map((w) =>
            row(
              `Wall ${w.number} (${ftIn(w.length)})`,
              chips(`Wall ${w.number} demo`, WALL_DEMO, w.demo ?? '', (v) => {
                w.demo = (v || null) as Wall['demo'];
                changed(true);
              }),
            ),
          ),
        ),
      ),
      h(
        'div',
        { class: 'subcard stack' },
        h('h3', {}, 'Fixtures and points'),
        existing.length
          ? h(
              'div',
              { class: 'form-grid' },
              existing.map((it) =>
                h(
                  'div',
                  { class: 'field', 'data-item-card': it.id },
                  h('span', {}, `${isPoint(it) ? pointName(it) : itemName(it)} · wall ${ws.find((w) => w.id === it.wallId)?.number ?? '?'}`),
                  chips(
                    `${isPoint(it) ? pointName(it) : itemName(it)} demo`,
                    (isPoint(it) ? [['existing', 'Stays'], ['remove', 'Cap']] : [['existing', 'Stays'], ['remove', 'Comes out']]) as [string, string][],
                    it.status,
                    (v) => {
                      it.status = v as Item['status'];
                      changed(true);
                    },
                  ),
                ),
              ),
            )
          : h('p', { class: 'small muted', style: 'margin:0' }, 'No existing fixtures yet: add them in the Existing view.'),
      ),
      h(
        'div',
        { class: 'subcard stack' },
        h(
          'div',
          { class: 'row' },
          h('h3', {}, 'Demolition list'),
          h('span', { class: 'spacer' }),
          h(
            'button',
            {
              class: 'btn small-btn',
              type: 'button',
              onclick: async () => {
                try {
                  await navigator.clipboard.writeText(demoText(doc));
                  toast('Demolition list copied');
                } catch {
                  toast('Could not copy on this device.', 'error');
                }
              },
            },
            'Copy',
          ),
        ),
        d.empty ? h('p', { class: 'small muted', style: 'margin:0' }, 'Nothing marked yet. Tap what comes out on the drawing.') : null,
        ...list('Comes out', d.items),
        ...list('Walls', d.walls),
        ...list('Floor and ceiling', d.room),
        ...list('Cap', d.caps),
        ...list('Stays for the new work to tie into', d.stays),
      ),
    ];
  }

  /* ----- plumbing and electrical points ----- */
  function pointCard(pt: Item, ws: Wall[], open = false): HTMLElement {
    const info = pointInfo(pt);
    const floor = info.place !== 'wall';
    if (folded.has(pt.id) && !open) {
      const wall = `wall ${ws.find((w) => w.id === pt.wallId)?.number ?? '?'}`;
      return foldedCard(pt, info.name, `${wall} · ${formatInches(pt.position)} from left · ${floor ? formatInches(pt.depth) + ' out' : formatInches(pt.elevation ?? 0) + ' AFF'}`);
    }
    return h(
      'div',
      { class: 'subcard stack point-card', 'data-item-card': pt.id },
      h(
        'div',
        { class: 'row' },
        iconBadge(pt, info.name),
        h('h4', { style: 'margin:0' }, info.name),
        h('span', { class: 'spacer' }),
        chips(`${info.name} status`, POINT_STATUS, pt.status, (v) => {
          pt.status = v;
          changed(true);
        }),
      ),
      h(
        'div',
        { class: 'field' },
        h('span', {}, 'Wall'),
        chips(
          `${info.name} wall`,
          ws.map((w) => [w.id, String(w.number)] as [string, string]),
          pt.wallId,
          (v) => {
            pt.wallId = v;
            // Past the end of the new wall: put it in the middle.
            const len = walls().find((w) => w.id === v)?.length ?? 0;
            if (pt.position > len) pt.position = Math.round((len / 2) * 16) / 16;
            changed(true);
          },
        ),
      ),
      info.place === 'wall'
        ? h(
            'div',
            { class: 'row', style: 'gap:6px;flex-wrap:wrap' },
            h(
              'button',
              {
                class: 'btn small-btn',
                type: 'button',
                onclick: () => {
                  const len = walls().find((w) => w.id === pt.wallId)?.length ?? 0;
                  pt.position = Math.round((len / 2) * 16) / 16;
                  syncBoxes(pt);
                  changed(true);
                },
              },
              'Center on wall',
            ),
          )
        : null,
      h(
        'div',
        { class: 'form-grid' },
        inchInput(
          'Center from left corner',
          pt.position,
          (v) => {
            pt.position = v;
            changed();
          },
          { 'data-item': pt.id, 'data-field': 'position' },
        ),
        inchInput(floor ? (pt.props.kind === 'flange' ? 'Center from the wall (rough-in)' : 'Center out from the wall') : 'Height AFF', floor ? pt.depth : (pt.elevation ?? 0), (v) => {
          if (floor) pt.depth = v;
          else pt.elevation = v;
          changed();
        }, floor ? { 'data-item': pt.id, 'data-field': 'out' } : {}),
      ),
      // Switch legs (owner, Dec 11): what this switch turns on, drawn as curved lines on the electrical plan.
      ...(kindOf(pt) === 'switch' ? [turnsOnField(pt, ws)] : []),
      ...(isSwitched(pt) ? switchedByLine(pt, ws) : []),
      // Simple or detailed (owner, Dec 9).
      pointDetailBox(pt, () => changed()),
      h(
        'div',
        { class: 'row' },
        h('button', { class: 'btn small-btn', type: 'button', onclick: () => fold(pt.id) }, 'Done'),
        h('span', { class: 'spacer' }),
        h(
          'button',
          {
            class: 'btn small-btn danger',
            type: 'button',
            onclick: () => {
              if (!confirm(`Delete this ${info.name.toLowerCase()}?`)) return;
              doc.items = doc.items.filter((x) => x !== pt);
              changed(true);
            },
          },
          'Delete',
        ),
      ),
    );
  }

  /** The lights, light boxes and fans on the plan, named so two of a kind tell apart ("Recessed light 2 · wall 3"). */
  function switchedNames(ws: Wall[]): [Item, string][] {
    const ids = new Set(ws.map((w) => w.id));
    const list = doc.items.filter((i) => isSwitched(i) && ids.has(i.wallId) && !(view === 'design' && i.status === 'remove') && !(view === 'existing' && i.status === 'new'));
    const count = new Map<string, number>();
    for (const i of list) count.set(kindOf(i), (count.get(kindOf(i)) ?? 0) + 1);
    const seen = new Map<string, number>();
    return list.map((i) => {
      const n = (seen.get(kindOf(i)) ?? 0) + 1;
      seen.set(kindOf(i), n);
      const name = pointName(i) + ((count.get(kindOf(i)) ?? 0) > 1 ? ` ${n}` : '');
      // A ceiling light isn't on a wall as you'd say it; a light box or fan is named by its wall.
      return [i, pointInfo(i).place === 'ceiling' ? name : `${name} · wall ${ws.find((w) => w.id === i.wallId)?.number ?? '?'}`];
    });
  }

  function turnsOnField(sw: Item, ws: Wall[]): HTMLElement {
    const list = switchedNames(ws);
    const on = new Set(controlsOf(sw));
    return h(
      'div',
      { class: 'field' },
      h('span', {}, 'Turns on'),
      list.length
        ? h(
            'div',
            { class: 'chips wrap', role: 'group', 'aria-label': 'Turns on' },
            list.map(([it, name]) =>
              h(
                'button',
                {
                  class: 'chip',
                  type: 'button',
                  'aria-pressed': on.has(it.id) ? 'true' : 'false',
                  onclick: () => {
                    toggleControl(sw, it.id);
                    changed(true);
                  },
                },
                name,
              ),
            ),
          )
        : h('p', { class: 'small muted', style: 'margin:0' }, 'Add a ceiling light, light box or fan with the + on the drawing, then pick it here.'),
    );
  }

  function switchedByLine(it: Item, ws: Wall[]): HTMLElement[] {
    const sws = switchesFor(doc, it);
    if (!sws.length) return [h('p', { class: 'small muted', style: 'margin:0' }, 'No switch yet: open a switch and pick this under Turns on.')];
    return [h('p', { class: 'small', style: 'margin:0' }, 'Switched from ' + sws.map((x) => `the switch on wall ${ws.find((w) => w.id === x.wallId)?.number ?? '?'}`).join(' and '))];
  }

  /** Points that belong with no fixture on the plan: added on their own (light box, outlets…), or left when a fixture was deleted. */
  function otherPointsCard(ws: Wall[], fixtureIds: Set<string>): HTMLElement {
    const ids = new Set(ws.map((w) => w.id));
    const list = doc.items.filter((i) => isPoint(i) && ids.has(i.wallId) && !(typeof i.props.of === 'string' && fixtureIds.has(i.props.of)) && !(view === 'design' && i.status === 'remove'));
    return h(
      'div',
      { class: 'subcard stack' },
      h('h3', {}, 'Other plumbing and electrical'),
      list.length ? list.map((pt) => pointCard(pt, ws)) : h('p', { class: 'small muted', style: 'margin:0' }, 'Light boxes, outlets, switches, a valve or shower head on their own: add them with the + on the drawing.'),
    );
  }

  /** The room's middle, along and out from this wall (null when the room isn't closed). */
  function roomMiddle(wallId: string): { wallId: string; u: number; v: number } | null {
    const g = geom();
    const k = walls().findIndex((w) => w.id === wallId);
    const wg = g.walls[k];
    if (!g.closed || !wg || g.inner.length < 3) return null;
    // Center of the floor's area; the box's middle when that falls outside (an L-shaped room).
    let ax = 0, ay = 0, a2 = 0;
    for (let i = 0; i < g.inner.length; i++) {
      const p = g.inner[i]!, q = g.inner[(i + 1) % g.inner.length]!;
      const c = p.x * q.y - q.x * p.y;
      a2 += c;
      ax += (p.x + q.x) * c;
      ay += (p.y + q.y) * c;
    }
    let c: Pt = Math.abs(a2) > 1e-6 ? { x: ax / (3 * a2), y: ay / (3 * a2) } : { x: (g.bounds.minX + g.bounds.maxX) / 2, y: (g.bounds.minY + g.bounds.maxY) / 2 };
    if (!pointInPolygon(c, g.inner)) c = { x: (g.bounds.minX + g.bounds.maxX) / 2, y: (g.bounds.minY + g.bounds.maxY) / 2 };
    // On the wall picked when the middle is in front of it, else the nearest wall it is in front of.
    const ws = walls();
    const order = [k, ...g.walls.map((_, i) => i).filter((i) => i !== k)];
    let best: { wallId: string; u: number; v: number } | null = null;
    for (const i of order) {
      const w = g.walls[i]!;
      const l = toLocal(w, c);
      if (l.y <= 0 || l.x < 0 || l.x > w.length || !ws[i]) continue;
      if (i === k) return { wallId: ws[i]!.id, u: l.x, v: l.y };
      if (!best || l.y < best.v) best = { wallId: ws[i]!.id, u: l.x, v: l.y };
    }
    return best;
  }

  /** The spot nearest this one that's 12″ or more from other ceiling points: a second light doesn't land on the first. */
  function clearSpot(at: { wallId: string; u: number; v: number } | null): { wallId: string; u: number; v: number } | null {
    if (!at) return null;
    const g = geom();
    const ws = walls();
    const wg = g.walls[ws.findIndex((w) => w.id === at.wallId)];
    if (!wg) return at;
    const taken = doc.items
      .filter((i) => isPoint(i) && pointInfo(i).place === 'ceiling')
      .map((i) => {
        const w = g.walls[ws.findIndex((x) => x.id === i.wallId)];
        return w ? toPlan(w, i.position, i.depth) : null;
      })
      .filter((x): x is Pt => !!x);
    const steps = [0, 24, -24, 48, -48, 72, -72];
    const tries = steps.flatMap((du) => steps.map((dv) => [du, dv] as const)).sort((a, b) => Math.hypot(a[0], a[1]) - Math.hypot(b[0], b[1]));
    for (const [du, dv] of tries) {
      const u = at.u + du;
      const v = at.v + dv;
      if (u < 6 || u > wg.length - 6 || v < 6) continue;
      const p = toPlan(wg, u, v);
      if (!pointInPolygon(p, g.inner)) continue;
      if (taken.every((q) => Math.hypot(q.x - p.x, q.y - p.y) >= 12)) return { wallId: at.wallId, u, v };
    }
    return at;
  }

  /** Put a plumbing or electrical point on a wall, at its middle and its usual height. */
  function placePoint(kind: PointKind, wallId: string, status: 'existing' | 'new'): Item {
    const wall = walls().find((w) => w.id === wallId)!;
    // A handheld goes 6″ off the shower head's line, so its hose and mount clear the handle.
    const head = doc.items.find((i) => isPoint(i) && i.wallId === wallId && i.props.kind === 'head' && i.status !== 'remove');
    const at = kind === 'handheld' && head ? head.position + HANDHELD_OFFSET : wall.length / 2;
    const height = { light: startOf('wallLight'), outlet: startOf('outlet'), switch: startOf('switch'), valve: TYPICAL.showerValve, head: TYPICAL.head, handheld: 60, register: 6, fan: 36 }[kind as 'light'] ?? 36;
    // An overhead light starts in the middle of the room (Dec 11); slide it or set its numbers.
    const mid = POINTS[kind].place === 'ceiling' && kind !== 'fan' ? clearSpot(roomMiddle(wallId)) : null;
    const pt = mid ? newPoint(kind, mid.wallId, status, mid.u, mid.v) : newPoint(kind, wallId, status, at, height);
    doc.items.push(pt);
    // A light or fan goes on the room's switch when there's just one (Dec 11); change it in the switch's sheet.
    if (SWITCHED.includes(kind)) autoSwitch(doc, pt);
    focusItemId = pt.id;
    return pt;
  }

  /* ----- items ----- */
  function itemCard(it: Item & { type: PlanItemType }, ws: Wall[]): HTMLElement {
    if (folded.has(it.id)) return foldedCard(it, ITEM_NAMES[it.type], itemSummary(it, ws));
    return openItemCard(it, ws);
  }

  /** One line for a folded card: its name and what's been entered. Tap to open it again. */
  function foldedCard(it: Item, name: string, summary: string): HTMLElement {
    const status = it.status === 'existing' ? '' : it.type === 'point' && it.status === 'remove' ? ' · cap' : ` · ${it.status}`;
    return h(
      'div',
      { class: 'subcard folded', 'data-item-card': it.id },
      iconBadge(it, name),
      h('button', { class: 'fold-head', type: 'button', 'aria-expanded': 'false', onclick: () => unfold(it.id) }, h('b', {}, name), h('span', {}, summary + status)),
    );
  }

  function itemSummary(it: Item & { type: PlanItemType }, ws: Wall[]): string {
    const wall = `wall ${ws.find((w) => w.id === it.wallId)?.number ?? '?'}`;
    const f = (v: number) => formatInches(v);
    const pts = isFixture(it) ? pointsOf(doc, it).length : 0;
    const plumbing = pts ? ` · ${pts} plumbing point${pts === 1 ? '' : 's'}` : '';
    switch (it.type) {
      case 'toilet':
        return `${wall} · centerline ${f(toiletCenter(it))} · ${f(roughIn(it))} rough-in${plumbing}`;
      case 'door':
        return `${wall} · ${f(doorSize(it))} at ${f(it.position)}`;
      case 'mirror':
      case 'medicine-cabinet':
        return `${wall} · centerline ${f(it.position + it.width / 2)} · ${f(it.width)} × ${f(it.height ?? 0)} · bottom ${f(it.elevation ?? 0)} AFF`;
      default:
        return `${wall} · ${f(it.width)} at ${f(it.position)}${plumbing}`;
    }
  }

  /* ----- compact edit card (owner, Nov 30: "most inputs will be 2-4 digits. and a lot of times fixtures will be
     tight against a wall. either left or right") ----- */

  /** A small inch box for a 2-4 digit number; 0 shows as 0. Typing in it keeps the item's other boxes in step. */
  function numBox(it: Item, key: string, label: string, get: () => number, set: (v: number) => void): HTMLElement {
    const input = h('input', { type: 'text', autocomplete: 'off', value: formatInches(get(), { mark: false }), 'data-item': it.id, 'data-field': key, 'aria-label': label, ...keypadAttrs({ nudge: true }) });
    input.addEventListener('input', () => {
      const v = input.value.trim() === '' ? 0 : parseInches(input.value);
      input.setAttribute('aria-invalid', String(v === null || v < 0));
      if (v === null || v < 0) return;
      set(v);
      syncBoxes(it, input);
      changed();
    });
    return h('label', { class: 'field num-box' }, h('span', {}, label), input);
  }

  /** The number boxes an item shows, by key, so one edit can update the others (From left ↔ From right). */
  const boxGetters = new Map<string, Map<string, () => number>>();
  function syncBoxes(it: Item, except?: HTMLInputElement) {
    const gets = boxGetters.get(it.id);
    if (!gets) return;
    for (const input of document.querySelectorAll<HTMLInputElement>(`input[data-item="${it.id}"]`)) {
      if (input === except) continue;
      const g = gets.get(input.dataset.field ?? '');
      if (g) input.value = formatInches(g(), { mark: false });
    }
    paintSnaps(it);
  }

  const wallLen = (it: Item) => walls().find((w) => w.id === it.wallId)?.length ?? 0;
  /** Where along the wall an item is measured: its left edge, or its centerline (toilet, mirror, medicine cabinet). */
  const byCenter = (it: Item) => NUMBER_FIELDS[it.type as PlanItemType]?.[0]?.key === 'center';
  /** Snaps: tight to the left wall, centered, tight to the right wall. A toilet's centerline goes 15″ off the side wall. */
  const TOILET_SIDE = 15;
  function snapTo(it: Item, where: 'left' | 'center' | 'right') {
    const L = wallLen(it);
    if (it.type === 'toilet') {
      const c = where === 'left' ? TOILET_SIDE : where === 'right' ? L - TOILET_SIDE : L / 2;
      it.position = c - it.width / 2;
    } else it.position = where === 'left' ? 0 : where === 'right' ? L - it.width : (L - it.width) / 2;
    if (it.type === 'bulkhead') delete it.props.full;
    it.position = Math.round(it.position * 16) / 16;
    syncBoxes(it);
    changed();
  }
  function snapNow(it: Item): 'left' | 'center' | 'right' | 'fit' | null {
    const L = wallLen(it);
    const near = (a: number, b: number) => Math.abs(a - b) < 1 / 32;
    if ((FIT_RANGE[it.type] || it.props.full) && near(it.position, 0) && near(it.width, L)) return 'fit';
    if (it.type === 'toilet') {
      const c = it.position + it.width / 2;
      return near(c, TOILET_SIDE) ? 'left' : near(c, L - TOILET_SIDE) ? 'right' : near(c, L / 2) ? 'center' : null;
    }
    return near(it.position, 0) ? 'left' : near(it.position + it.width, L) ? 'right' : near(it.position, (L - it.width) / 2) ? 'center' : null;
  }
  function paintSnaps(it: Item) {
    const now = snapNow(it);
    for (const b of document.querySelectorAll<HTMLButtonElement>(`[data-snap-for="${it.id}"] button[data-snap]`)) b.setAttribute('aria-pressed', String(b.dataset.snap === now));
  }

  function openItemCard(it: Item & { type: PlanItemType }, ws: Wall[], inSheet = false): HTMLElement {
    const name = ITEM_NAMES[it.type];
    const gets = new Map<string, () => number>();
    boxGetters.set(it.id, gets);
    const boxes: HTMLElement[] = [];
    const add = (key: string, label: string, get: () => number, set: (v: number) => void) => {
      gets.set(key, get);
      boxes.push(numBox(it, key, label, get, set));
    };
    NUMBER_FIELDS[it.type].forEach((f, i) => {
      // An outline's shape is its corners: no one length or depth to type.
      if (shapeOf(it) && (f.key === 'width' || f.key === 'depth')) return;
      const short = f.label.replace(/^(Jamb|Opening) from left corner$/, 'From left').replace(/^From left corner$/, 'From left').replace(/^Centerline from left corner$/, '℄ from left').replace(/^Rough-in from wall$/, 'Rough-in').replace(/^Length along the wall$/, 'Length').replace(/^Out from the wall$/, 'Out');
      add(f.key, short, () => f.get(it), (v) => f.set(it, v));
      // Right after the left measurement: the same from the right corner (owner: measure from either end).
      if (i === 0) {
        if (byCenter(it)) add('fromRight', '℄ from right', () => wallLen(it) - (it.position + it.width / 2), (v) => (it.position = wallLen(it) - v - it.width / 2));
        else add('fromRight', 'From right', () => wallLen(it) - (it.position + it.width), (v) => (it.position = wallLen(it) - v - it.width));
      }
    });
    const snapRow =
      it.type === 'door' || it.type === 'window' || shapeOf(it)
        ? null
        : h(
            'div',
            { class: 'snap-row', 'data-snap-for': it.id, role: 'group', 'aria-label': `${name}: snap` },
            h('button', { type: 'button', 'data-snap': 'left', onclick: () => snapTo(it, 'left') }, it.type === 'toilet' ? `⇤ ${TOILET_SIDE}″ from left` : '⇤ Left wall'),
            h('button', { type: 'button', 'data-snap': 'center', onclick: () => snapTo(it, 'center') }, 'Center'),
            h('button', { type: 'button', 'data-snap': 'right', onclick: () => snapTo(it, 'right') }, it.type === 'toilet' ? `${TOILET_SIDE}″ from right ⇥` : 'Right wall ⇥'),
            // Tub and shower: corner to corner, the length set to the wall's (owner, Dec 8).
            FIT_RANGE[it.type]
              ? h('button', { type: 'button', 'data-snap': 'fit', onclick: () => { fitWallToWall(doc, room.id, it); syncBoxes(it); changed(true); } }, '⇤ Wall to wall ⇥')
              : null,
          );
    // A shower's curb (owner, Dec 25: "the curb then becomes the width of the opening like a threshold"): where it
    // starts along the front and how long; fit to the opening a pony wall leaves, or back to the full width.
    const run = it.type === 'shower' ? curbRun(it) : null;
    const curbRow = run
      ? h(
          'div',
          { class: 'stack curb-box', style: 'gap:6px' },
          h(
            'div',
            { class: 'num-grid' },
            (gets.set('curbAt', () => curbRun(it)!.a - it.position), numBox(it, 'curbAt', 'Curb from shower left', () => curbRun(it)!.a - it.position, (v) => (it.props.curbAt = v))),
            (gets.set('curbW', () => { const r = curbRun(it)!; return r.b - r.a; }), numBox(it, 'curbW', 'Curb length', () => { const r = curbRun(it)!; return r.b - r.a; }, (v) => (it.props.curbW = v))),
          ),
          h(
            'div',
            { class: 'snap-row two', role: 'group', 'aria-label': `${name}: curb` },
            h('button', { type: 'button', onclick: () => {
              if (!fitCurb(doc, it)) return toast('No pony wall across the front of this shower.', 'error');
              syncBoxes(it);
              changed(true);
              toast('Curb fit to the opening.');
            } }, 'Fit curb to the opening'),
            h('button', { type: 'button', onclick: () => { fullCurb(it); syncBoxes(it); changed(true); } }, 'Curb full width'),
          ),
        )
      : null;
    // The shower's glass, one enclosure picked from pictures (owner, Dec 27: "I just want this to be something anyone
    // can figure out"): the app places the pieces from the room; the door side and one glass top under it.
    let glassMore: HTMLElement | null = null;
    let glassRow: HTMLElement | null = null;
    if (it.type === 'shower') {
      const g = showerSetup(it);
      const pick = (v: ShowerGlass) => {
        it.props.glass = v;
        // Glass on the pony: the door goes in the opening it leaves.
        if (v === 'pony') {
          const r = curbRun(it);
          if (r && r.a <= it.position + 0.01 && r.b >= it.position + it.width - 0.01) fitCurb(doc, it);
        }
        changed(true);
        renderSheet();
      };
      const pics = h(
        'div',
        { class: 'glass-pics', role: 'radiogroup', 'aria-label': `${name}: glass` },
        SHOWER_GLASS.map(([v, label]) => {
          const b = h('button', { type: 'button', role: 'radio', 'aria-checked': String(g.glass === v), 'data-glass': v, onclick: () => pick(v) });
          b.innerHTML = `${glassPic(v)}<span>${label}</span>`;
          return b;
        }),
      );
      const doorKinds = g.glass === 'door' || g.glass === 'hinged' || g.glass === 'pony' || g.glass === 'panel';
      const noPony = g.glass === 'pony' && !curbOpening(doc, it);
      glassRow = h(
        'div',
        { class: 'stack glass-box', style: 'gap:6px' },
        h('span', { class: 'small' }, 'Glass'),
        pics,
        noPony ? h('p', { class: 'small muted', style: 'margin:0' }, 'No pony wall across the front of this shower yet: add a partition along the front and give it a height.') : null,
        doorKinds
          ? h(
              'div',
              { class: 'field' },
              h('span', {}, g.glass === 'panel' ? 'Opening on the' : 'Door on the'),
              chips(`${name}: door side`, [['left', 'Left'], ['right', 'Right']], g.right ? 'right' : 'left', (v) => {
                it.props.doorSide = v;
                changed(true);
                renderSheet();
              }),
            )
          : null,
        g.glass !== 'none'
          ? h('div', { class: 'num-grid' }, (gets.set('glassTop', () => showerSetup(it).top), numBox(it, 'glassTop', 'Glass top AFF', () => showerSetup(it).top, (v) => (it.props.glassTop = v))))
          : null,
      );
      if (g.glass === 'hinged' || g.glass === 'pony' || g.glass === 'panel') {
        const label = g.glass === 'panel' ? 'Opening width' : 'Door width';
        const get = () => (showerSetup(it).glass === 'panel' ? showerSetup(it).open : showerSetup(it).door);
        gets.set('doorW', get);
        glassMore = h('div', { class: 'num-grid' }, numBox(it, 'doorW', label, get, (v) => (it.props.doorW = v)));
      }
    }
    // The vanity picked from pictures (owner, Dec 30): what it is and the sink; the picture decides what the vanity
    // zone asks. Its top AFF here too (a floating vanity is set by its top; the space under it shown).
    const vanityRow = it.type === 'vanity' ? vanityPicsRow(it, gets) : null;
    // Out to the far wall: a beam bulkhead across the room (owner, Dec 17: "the option to fill wall to wall in either direction").
    // An outline: draw it again, or back to a rectangle along its wall.
    const outlineRow =
      it.type === 'bulkhead'
        ? h(
            'div',
            { class: 'snap-row two', role: 'group', 'aria-label': `${name}: shape` },
            h('button', { type: 'button', onclick: () => startOutline(it.status === 'new' ? 'new' : 'existing', it.id) }, shapeOf(it) ? 'Redraw its outline' : 'Draw its outline'),
            shapeOf(it)
              ? h(
                  'button',
                  {
                    type: 'button',
                    onclick: () => {
                      delete it.props.shape;
                      it.props.full = true;
                      it.depth = BULKHEAD_OUT;
                      fitBulkheads(doc, room.id);
                      changed(true);
                      openSheet(it.id);
                    },
                  },
                  'Make it a rectangle',
                )
              : null,
          )
        : null;
    const farRow =
      it.type === 'bulkhead' && !shapeOf(it)
        ? h(
            'div',
            { class: 'snap-row two', 'data-snap-for': it.id, role: 'group', 'aria-label': `${name}: wall to wall` },
            // The wall's full length, kept that way when the wall changes (owner, Dec 17).
            h('button', { type: 'button', 'data-snap': 'fit', onclick: () => { it.props.full = true; fitBulkheads(doc, room.id); syncBoxes(it); changed(true); } }, '⇤ Full length ⇥'),
            h(
              'button',
              {
                type: 'button',
                'aria-pressed': String(!!it.props.across),
                onclick: () => {
                  // Off again: back to how far out it was before.
                  if (it.props.across) {
                    delete it.props.across;
                    it.depth = typeof it.props.outWas === 'number' ? (it.props.outWas as number) : BULKHEAD_OUT;
                  } else {
                    it.props.outWas = it.depth;
                    it.props.across = true;
                  }
                  fitBulkheads(doc, room.id);
                  syncBoxes(it);
                  changed(true);
                },
              },
              'Out to the far wall ⇥',
            ),
          )
        : null;
    const choiceFields = CHOICE_FIELDS[it.type].filter((f) => !f.shown || f.shown(it)).map((f) =>
      h(
        'div',
        { class: 'field' },
        h('span', {}, f.label),
        chips(f.label, f.options, f.get(it), (v) => {
          f.set(it, v);
          changed(true);
        }),
      ),
    );
    const select = (label: string, options: [string, string][], value: string, pick: (v: string) => void) => {
      const sel = h('select', { class: 'mini-select', 'aria-label': label }, options.map(([v, t]) => h('option', { value: v, selected: v === value }, t)));
      sel.addEventListener('change', () => pick(sel.value));
      return sel;
    };
    // Stays open while the card redraws after a pick (a shower's Glass shows or hides its door side).
    const more = h(
      'details',
      { class: 'more', open: moreOpen.has(it.id) ? true : null, ontoggle: (e: Event) => ((e.currentTarget as HTMLDetailsElement).open ? moreOpen.add(it.id) : moreOpen.delete(it.id)) },
      h('summary', {}, 'More'),
      h(
        'div',
        { class: 'stack' },
        choiceFields.length ? h('div', { class: 'form-grid' }, choiceFields) : null,
        glassMore,
        h(
          'div',
          { class: 'row', style: 'flex-wrap:wrap;gap:6px' },
          it.type === 'vanity'
            ? h('a', { class: 'btn small-btn', href: href({ name: 'wall', jobId, wallId: it.wallId, tab: 'zone' }) }, 'Vanity zone')
            : (it.type === 'tub' || it.type === 'shower') && tileBuilderOn()
              ? h('a', { class: 'btn small-btn', href: href({ name: 'wall', jobId, wallId: it.wallId, tab: 'tile' }) }, 'Tile')
              : null,
          it.status === 'existing'
            ? h(
                'button',
                {
                  class: 'btn small-btn',
                  type: 'button',
                  onclick: () => {
                    const copy: Item = { ...structuredClone(it), id: newId(), status: 'new' };
                    it.status = 'remove';
                    doc.items.push(copy);
                    view = 'design';
                    renderTabs();
                    changed(true);
                  },
                },
                'Move it in the design',
              )
            : null,
          h(
            'button',
            {
              class: 'btn small-btn danger',
              type: 'button',
              onclick: () => {
                const pts = pointsOf(doc, it);
                if (!confirm(`Delete this ${name.toLowerCase()}${pts.length ? ' and its plumbing points' : ''}? (To show it coming out, set it to Remove instead.)`)) return;
                doc.items = doc.items.filter((x) => x !== it && !pts.includes(x));
                if (sheetFor === it.id) closeSheet();
                changed(true);
              },
            },
            'Delete',
          ),
        ),
      ),
    );
    const card = h(
      'div',
      { class: 'subcard stack compact-card', 'data-item-card': it.id },
      h(
        'div',
        { class: 'row card-head' },
        iconBadge(it, name),
        h('h3', {}, name),
        h('span', { class: 'spacer' }),
        select(`${name} status`, STATUS_OPTIONS, it.status, (v) => {
          it.status = v as Item['status'];
          changed(true);
        }),
        select(
          `${name} wall`,
          ws.map((w) => [w.id, `Wall ${w.number}`] as [string, string]),
          it.wallId,
          (v) => {
            it.wallId = v;
            lastWallId = v;
            changed(true);
          },
        ),
      ),
      snapRow,
      farRow,
      outlineRow,
      h('div', { class: 'num-grid' }, boxes),
      curbRow,
      glassRow,
      vanityRow,
      it.type === 'bulkhead' ? bulkheadNote(it) : null,
      valveWallField(it),
      isFixture(it) ? fixturePoints(it, ws) : null,
      h('div', { class: 'row', style: 'gap:6px;align-items:flex-start' }, inSheet ? null : h('button', { class: 'btn small-btn', type: 'button', onclick: () => fold(it.id) }, `Finish ${name.toLowerCase()}`), more),
    );
    setTimeout(() => paintSnaps(it), 0);
    return card;
  }

  /** The vanity's pictures (what it is, the sink) and its top AFF, kept with its wall's vanity layout. */
  function vanityPicsRow(it: Item, gets: Map<string, () => number>): HTMLElement | null {
    if (vanityItemOf(doc, it.wallId) !== it) return null;
    let D: VanityD;
    try {
      D = readVanity(doc, it.wallId);
    } catch {
      return null;
    }
    const save = (f: (D: VanityD) => void) => {
      const D1 = readVanity(doc, it.wallId);
      f(D1);
      writeVanity(doc, it.wallId, D1);
      changed(true);
      renderSheet();
    };
    const kind = vanityKind(D);
    const kindF = FIELDS.kind as PicsField;
    const sinkF = FIELDS.sink as PicsField;
    const under = h('div', { class: 'readonly' }, formatInches(floatBottom(D)));
    const topGet = () => it.height ?? (parseInches(D.sink === 'ped' ? (D.prim ?? '') : (D.ctr ?? '')) ?? 34);
    gets.set('vanityTop', topGet);
    return h(
      'div',
      { class: 'stack glass-box vanity-box', style: 'gap:6px' },
      h('span', { class: 'small' }, 'What is it?'),
      vanityPics(kindF, kind, (k) => save((D1) => setVanityKind(D1, k as VanityKind))),
      D.sink !== 'ped' ? h('span', { class: 'small' }, 'Sink') : null,
      D.sink !== 'ped' ? vanityPics(sinkF, D.sink ?? 'under', (k) => save((D1) => (D1.sink = k))) : null,
      h(
        'div',
        { class: 'num-grid' },
        numBox(it, 'vanityTop', D.sink === 'ped' ? 'Rim AFF' : 'Top AFF', topGet, (v) => {
          // Through the vanity layout, so its faucet and splash follow the top.
          it.height = v;
          const D1 = readVanity(doc, it.wallId);
          writeVanity(doc, it.wallId, D1);
          under.textContent = formatInches(floatBottom(D1));
        }),
        kind === 'float' ? h('div', { class: 'field', 'data-note': 'funder' }, h('span', {}, 'Open under it'), under) : null,
      ),
      hungKind(kind) ? h('p', { class: 'small muted', style: 'margin:0' }, 'Blocking shown is the minimum. Follow the manufacturer’s mounting instructions.') : null,
    );
  }

  /** Under a bulkhead's numbers: how far it drops from the ceiling. */
  function bulkheadNote(it: Item): HTMLElement {
    const c = room.ceilingHeight;
    const drop = c - (it.elevation ?? 0);
    return h('p', { class: 'small muted', style: 'margin:0' }, drop > 0 ? `Ceiling ${formatInches(c)}: drops ${formatInches(drop)}.` : `Ceiling ${formatInches(c)}: the bottom is at or above it.`);
  }

  /** One line per plumbing point inside a fixture's card: its ring, name, and where it is. Tap the ring for all of it. */
  function pointRow(p: Item): HTMLElement {
    const info = pointInfo(p);
    const floor = info.place !== 'wall';
    const gets = new Map<string, () => number>([
      ['position', () => p.position],
      ['h', () => (floor ? p.depth : (p.elevation ?? 0))],
    ]);
    boxGetters.set(p.id, gets);
    const ring = h('button', { class: 'point-ring', type: 'button', 'aria-label': `${info.name}: open it`, onclick: () => openSheet(p.id) });
    ring.innerHTML = itemIcon(p);
    return h(
      'div',
      { class: 'point-row', 'data-item-card': p.id },
      ring,
      h('span', { class: 'point-name' }, info.name + (p.status === 'remove' ? ' (cap)' : '')),
      numBox(p, 'position', 'From left', () => p.position, (v) => (p.position = v)),
      numBox(p, 'h', floor ? 'Out' : 'AFF', () => (floor ? p.depth : (p.elevation ?? 0)), (v) => (floor ? (p.depth = v) : (p.elevation = v))),
    );
  }

  /** Tub or shower: the wall the valve and head go on (owner, Dec 11), centered on the fixture there. */
  function valveWallField(it: Item): HTMLElement | null {
    if (it.type !== 'tub' && it.type !== 'shower') return null;
    const spots = valveSpots(doc, it);
    const now = valveSpotOf(doc, it);
    if (!now && !pointsOf(doc, it).some((p) => kindOf(p) === 'valve')) return null;
    const ws = walls();
    return h(
      'div',
      { class: 'field' },
      h('span', {}, 'Valve and head on'),
      chips(
        `${ITEM_NAMES[it.type as PlanItemType]}: valve wall`,
        spots.map((sp) => [sp.key, `${sp.label} (wall ${ws.find((w) => w.id === sp.wallId)?.number ?? '?'})`] as [string, string]),
        now ?? '',
        (k) => {
          const sp = spots.find((x) => x.key === k);
          if (!sp) return;
          moveValve(doc, it, sp);
          changed(true);
        },
      ),
      spots.length < 2 ? h('small', { class: 'muted' }, 'An end wall shows here when the fixture runs into it at a corner.') : null,
    );
  }

  /** A fixture's plumbing points, under its card. */
  function fixturePoints(it: Item, _ws: Wall[]): HTMLElement {
    const pts = pointsOf(doc, it);
    return h(
      'details',
      { class: 'points', open: pts.some((p) => p.id === focusItemId) ? true : null },
      h('summary', {}, `Plumbing points${pts.length ? ` (${pts.length})` : ''}`),
      h(
        'div',
        { class: 'stack' },
        pts.length
          ? pts.map((p) => pointRow(p))
          : h('p', { class: 'small muted', style: 'margin:0' }, 'None yet. They start where Key Dimensions puts them; measure and correct each one.'),
        h(
          'button',
          {
            class: 'btn small-btn',
            type: 'button',
            onclick: () => {
              // Moved the fixture after its points were placed: start them over where it is now.
              if (pts.length && !confirm('Put this fixture’s plumbing points back where the fixture is now? Measurements entered for them are replaced.')) return;
              doc.items = doc.items.filter((x) => !pts.includes(x));
              doc.items.push(...defaultPoints(doc, it, it.status === 'new' ? 'new' : 'existing'));
              changed(true);
            },
          },
          pts.length ? 'Put them back on the fixture' : 'Place its plumbing points',
        ),
      ),
    );
  }

  /**
   * Plumbing points go in after the fixtures are where they belong (owner, Nov 29: "they should be placed
   * after fixtures are set as a 'place plumbing points' feature all at once"): one tap adds them for every
   * fixture that has none yet, where each fixture now sits.
   */
  function placePointsRow(list: Item[]): HTMLElement | null {
    const fixtures = list.filter((it) => isFixture(it) && (view === 'existing' ? it.status !== 'new' : it.status !== 'remove'));
    const without = fixtures.filter((it) => !pointsOf(doc, it).length);
    if (!fixtures.length) return null;
    return h(
      'div',
      { class: 'row', style: 'flex-wrap:wrap;gap:6px' },
      without.length
        ? h(
            'button',
            {
              class: 'btn small-btn',
              type: 'button',
              onclick: () => {
                for (const it of without) doc.items.push(...defaultPoints(doc, it, it.status === 'new' ? 'new' : 'existing'));
                // They're plumbing: show the plumbing plan so they can be seen and slid into place.
                if (!mepShows(mep.show, 'plumbing')) mep.set('plumbing');
                toast(`Plumbing points placed for ${without.length} fixture${without.length === 1 ? '' : 's'}: measure and correct each one.`);
                changed(true);
              },
            },
            'Place plumbing points',
          )
        : null,
      h(
        'span',
        { class: 'small muted', style: 'flex:1 1 200px' },
        without.length ? 'Set the fixtures where they are first, then place their flange, drains, supplies and valve all at once.' : 'Every fixture has its plumbing points.',
      ),
    );
  }

  /** One thing added from "What's in the room now?" (here or the job home): its first open spot, its sheet open. */
  function addFirst(t: PlanItemType, _ws: Wall[], status: 'existing' | 'new') {
    startPlacing(t, status);
  }

  /** Picked a thing: Build on, the walls light up, "Tub: tap the wall it's on". */
  function startPlacing(t: PlanItemType | 'partition' | 'section', status: 'existing' | 'new') {
    closeSheet();
    placing = { type: t, status };
    // In the tool row at the top (owner, Dec 19), with Cancel; nothing under the drawing.
    showTool({ text: t === 'partition' ? 'Partition: tap the wall it comes off' : t === 'section' ? 'Section: tap a wall where the cut starts' : `${ITEM_NAMES[t]}: tap the wall it’s on`, right: ['Cancel', () => stopPlacing()] });
    svgWrap.classList.add('placing');
    if (!build) setBuild(true);
    else {
      layoutPinned();
      renderPlan();
    }
  }
  function stopPlacing() {
    placing = null;
    placeBar.hidden = true;
    showTool(null);
    svgWrap.classList.remove('placing');
    layoutPinned();
    renderPlan();
  }
  /** The wall was tapped: it goes there, where it was tapped, and opens ready to change. */
  function finishPlacing(wallIndex: number, u: number) {
    const p = placing;
    const w = walls()[wallIndex];
    stopPlacing();
    if (!p || !w) return;
    if (p.type === 'partition') return finishPartition(w, u);
    if (p.type === 'section') return finishSection(w, u);
    const it = newPlanItem(p.type, w.id, p.status);
    doc.items.push(it);
    if (it.type === 'vanity') freshVanityWall(doc, w, it);
    // A bulkhead's bottom starts a foot under this room's ceiling (marked a default until it's measured).
    if (it.type === 'bulkhead') it.elevation = Math.max(BULKHEAD_MIN, room.ceilingHeight - BULKHEAD_DROP);
    placeAt(doc, room.id, it, w.id, u);
    lastWallId = w.id;
    changed(true);
    openSheet(it.id);
  }

  /** A section cut (owner, Dec 17): set off the tapped wall where it was tapped, across the room; its sheet opens. */
  function finishSection(w: Wall, u: number) {
    if (!geom().closed) return toast('Close the room first.', 'error');
    const cut = addSection(doc, w.id, Math.min(Math.max(u, 1), w.length - 1));
    changed(true);
    openSheet(`sec:${cut.id}`);
  }

  /** A section cut's sheet: where it is, which way it looks, open it, take it out. */
  function sectionCard(cut: SectionCut): HTMLElement {
    const ws = walls();
    const w = ws.find((x) => x.id === cut.wallId);
    const c = cutLine(geom(), ws, cut);
    // The one for the view you're in: as found in Existing and Demo, as designed in Design.
    const code = jobSheets(doc).find((x) => x.sectionId === `${cut.id}:${view === 'design' ? 'design' : 'existing'}`)?.code;
    const at = h('input', { type: 'text', autocomplete: 'off', value: inchText(cut.at), 'aria-label': 'From left corner', ...keypadAttrs({ nudge: true }) }) as HTMLInputElement;
    at.addEventListener('change', () => {
      const v = parseInches(at.value);
      if (v !== null && w && v > 0 && v < w.length) {
        cut.at = Math.round(v * 16) / 16;
        changed();
      } else at.value = inchText(cut.at);
    });
    const toward = c ? (cut.look === 'left' ? 'its left corner' : 'its right corner') : '';
    return h(
      'div',
      { class: 'stack' },
      code ? h('a', { class: 'btn small-btn open-elev', href: href({ name: 'drawings', jobId, sheet: code }) }, `Open the section (${code})`) : h('p', { class: 'small muted', style: 'margin:0' }, 'It doesn’t reach across the room yet.'),
      h('p', { class: 'small muted', style: 'margin:0' }, w && c ? `Off wall ${w.number}, straight across to wall ${c.far + 1}, ${formatInches(c.length)}. Looking along wall ${w.number} toward ${toward}.` : ''),
      h('div', { class: 'num-grid' }, h('label', { class: 'field' }, h('span', {}, 'From left corner'), at)),
      h(
        'div',
        { class: 'row', style: 'flex-wrap:wrap;gap:6px' },
        h('button', { class: 'btn small-btn', type: 'button', onclick: () => { cut.look = cut.look === 'left' ? 'right' : 'left'; changed(true); } }, 'Look the other way ⇄'),
        h(
          'button',
          {
            class: 'btn small-btn danger',
            type: 'button',
            onclick: () => {
              if (!confirm(`Take out section ${cut.name}?`)) return;
              doc.sections = sectionsOf(doc).filter((x) => x !== cut);
              closeSheet();
              changed(true);
            },
          },
          'Delete',
        ),
      ),
    );
  }

  /**
   * A partition picked in the + grid, the wall tapped: it goes there (tight to a tub or shower end within 12″), as deep
   * as that tub or shower (else 30″), and its sheet opens on the numbers.
   */
  function finishPartition(w: Wall, u: number) {
    if (!geom().closed) return toast('Close the room first.', 'error');
    if (findPartition(doc, w.id)) return toast(`Wall ${w.number} is already part of a partition. Change it in its sheet.`, 'error');
    const from = partitionSpot(doc, w, u);
    const by = doc.items.find((it) => it.wallId === w.id && (it.type === 'tub' || it.type === 'shower') && it.status !== 'remove' && (Math.abs(it.position + it.width - from) < 0.01 || Math.abs(it.position - from - 4.5) < 0.01));
    const r = addPartition(doc, w.id, from, by && by.depth > 0 ? by.depth : 30, 4.5);
    if ('error' in r) return toast(r.error, 'error');
    lastWallId = r.walls[1]!.id;
    changed(true);
    openSheet(`wall:${r.walls[1]!.id}`);
  }

  /** Nothing placed yet: big buttons for what's in the room, the door first (owner, Dec 2: "a prompt for 'any windows?' or 'any doors'"). */
  function whatsInTheRoom(ws: Wall[]): HTMLElement {
    if (!geom().closed) return h('p', { class: 'note' }, 'Close the room first, then add what’s in it.');
    const status = view === 'existing' ? 'existing' : 'new';
    const tile = (t: PlanItemType) => {
      const b = h(
        'button',
        {
          class: 'add-tile',
          type: 'button',
          onclick: () => addFirst(t, ws, status),
        },
        ITEM_NAMES[t],
      );
      b.prepend(Object.assign(h('span', { 'aria-hidden': 'true' }), { innerHTML: namedIcon(t) }));
      return b;
    };
    return h(
      'div',
      { class: 'subcard stack whats-in' },
      h('h3', {}, view === 'existing' ? 'What’s in the room now?' : 'What’s going in?'),
      h('p', { class: 'small muted', style: 'margin:0' }, 'Start with the door. Each one goes in the first open spot; slide it into place or set its numbers. More with the + on the drawing.'),
      h('div', { class: 'add-grid' }, (['door', 'window', 'tub', 'shower', 'toilet', 'vanity'] as PlanItemType[]).map(tile)),
    );
  }

  function renderItems() {
    const ws = walls();
    if (!ws.length) {
      itemsBody.replaceChildren(h('p', { class: 'note' }, 'Enter the room first.'));
      return;
    }
    itemsCard.hidden = false;
    itemsHead.textContent = 'Doors, windows, fixtures';
    if (view === 'demo') {
      if (readoutOn()) itemsHead.textContent = 'Demolition';
      itemsBody.replaceChildren(...demoCards(ws));
      return;
    }
    const changesEl = view === 'design' ? changesCard() : null;
    // Readout on: things are read above and changed in Build. Only the view's own card stays (Design: the
    // changes), and the "what's in the room" buttons while the room has no door or fixture yet.
    if (readoutOn()) {
      const ids0 = new Set(ws.map((w) => w.id));
      const have = doc.items.filter((it) => ids0.has(it.wallId) && isPlanItem(it) && visibleIn(view, it));
      const start = !have.some((it) => it.type === 'door') || !have.some((it) => isFixture(it)) ? whatsInTheRoom(ws) : null;
      itemsHead.textContent = view === 'design' ? 'Changes' : 'Add to the room';
      const parts = [changesEl, view === 'design' ? null : start].filter((x): x is HTMLElement => !!x);
      itemsCard.hidden = !parts.length;
      itemsBody.replaceChildren(...parts);
      return;
    }
    const ids = new Set(ws.map((w) => w.id));
    const all = doc.items.filter((it) => ids.has(it.wallId) && isPlanItem(it)) as (Item & { type: PlanItemType })[];
    // Design: what comes out is hidden here too (it's in the Existing and Demo views).
    const list = view === 'design' ? all.filter((it) => it.status !== 'remove') : all;
    const hiddenOut = all.length - list.length;
    itemsBody.replaceChildren(
      h('p', { class: 'small muted', style: 'margin:0' }, 'Add doors, windows, fixtures and plumbing with the + on the drawing.'),
      ...(changesEl ? [changesEl] : []),
      ...(placePointsRow(list) ? [placePointsRow(list)!] : []),
      // The "what's in the room" buttons stay until there's a door and a fixture.
      ...(!list.some((it) => it.type === 'door') || !list.some((it) => isFixture(it)) ? [whatsInTheRoom(ws)] : []),
      ...list.map((it) => itemCard(it, ws)),
      ...(hiddenOut
        ? [h('p', { class: 'small muted', style: 'margin:0' }, `${hiddenOut} item${hiddenOut === 1 ? '' : 's'} coming out (marked in Demo) ${hiddenOut === 1 ? 'is' : 'are'} hidden here. Their plumbing points that stay still show, for the new work to tie into.`)]
        : []),
      otherPointsCard(ws, new Set(all.map((i) => i.id))),
    );
  }

  /** After adding a wall: show it, and put the cursor in its length. */
  function focusNewWall(w: Wall) {
    focusWallId = w.id;
    focusItemId = null;
    changed(true);
    const input = roomBody.querySelector<HTMLInputElement>(`[data-wall="${w.id}"] input`);
    input?.focus();
    input?.scrollIntoView({ block: 'nearest' });
  }

  function renderAll() {
    // An empty job starts on the room, nothing else (UX review, Dec 2: "see something real pretty much immediately").
    const ws0 = walls();
    main.classList.toggle('room-empty', !ws0.length);
    main.classList.toggle('walking', walking());
    // The room just closed: fold the walls to one line each, so what's in the room comes next.
    const nowClosed = ws0.length >= 3 && geom().closed;
    if (nowClosed && !room.drawn) {
      room.drawn = true;
      saver.schedule();
    }
    if (nowClosed && !wasClosed) {
      ws0.forEach((w) => folded.add(w.id));
      saveFold();
    }
    wasClosed = nowClosed;
    renderTabs();
    renderRoom();
    renderItems();
    if (sheetFor && sheetFor !== 'add') renderSheet();
    renderPlan();
    layoutPinned();
  }

  /** Type every wall in a list instead of walking the room on the drawing. */
  let typeWalls = false;
  function walking(): boolean {
    const ws = walls();
    if (!ws.length || typeWalls || room.drawn) return false;
    try {
      return !geom().closed;
    } catch {
      return true;
    }
  }
  /** Tap an arrow on the drawing: the room turns that way, and the next wall starts. Or it closes. */
  function walkTurn(which: 'left' | 'right' | 'close') {
    const ws = walls();
    const last = ws[ws.length - 1];
    if (!last || !(last.length > 0)) return;
    const c = closing(ws, 1 / 16, room.startHeading ?? 0);
    if (which === 'close' && c) {
      last.turn = c.side === 'right' ? 90 : -90;
      const w = insertWall(doc, room.id);
      w.length = c.length;
      w.turn = c.back;
      focusWallId = null;
      changed(true);
      toast(`The room closes: ${(geom().area / 144).toFixed(1)} sq ft.`);
      return;
    }
    if (which === 'close') return;
    last.turn = which === 'right' ? 90 : -90;
    focusNewWall(insertWall(doc, room.id));
  }
  svgWrap.addEventListener('click', (e) => {
    const t = (e.target as Element).closest('[data-turn]');
    if (t && walking()) walkTurn(t.getAttribute('data-turn') as 'left' | 'right' | 'close');
  });

  /** Draw the room full screen (owner, Dec 2). */
  function sketch() {
    openRoomSketch({ doc, room, changed: () => saver.schedule(), done: () => changed(true) });
  }

  /** A room started on the drawing screen and not closed yet: keep drawing it there (no turn words, owner Dec 3). */
  function walker(): HTMLElement {
    const ws = walls();
    return h(
      'div',
      { class: 'stack walker' },
      h('p', { class: 'muted', style: 'margin:0' }, `${ws.length} wall${ws.length === 1 ? '' : 's'} so far; the room isn’t closed yet.`),
      h('button', { class: 'btn primary', type: 'button', onclick: () => sketch() }, 'Keep drawing the room'),
      h(
        'div',
        { class: 'row' },
        h('span', { class: 'spacer' }),
        h('button', {
          class: 'btn small-btn danger',
          type: 'button',
          onclick: () => startRoomOver(),
        }, 'Start over'),
      ),
    );
  }

  function paintGap() {
    const g = geom();
    const ws = walls();
    const gap = Math.hypot(g.gap.x, g.gap.y);
    const fixes = gapFixes(g, ws);
    const across = fixes.filter((f) => f.axis === 'across');
    const upDown = fixes.filter((f) => f.axis === 'up and down');
    const fixBtn = (f: GapFix) =>
      h('button', {
        class: 'btn small-btn',
        type: 'button',
        onclick: () => {
          const w = ws.find((x) => x.id === f.wallId);
          if (!w) return;
          w.length = f.to;
          changed(true);
        },
      }, `Wall ${f.number}: ${formatInches(f.from)} → ${formatInches(f.to)}`);
    const group = (label: string, list: GapFix[]) => (list.length ? h('div', { class: 'stack gap-group' }, h('span', { class: 'small muted' }, label), h('div', { class: 'row gap-fixes' }, list.map(fixBtn))) : null);
    const redraw = (k: number) =>
      h('button', {
        class: 'btn small-btn',
        type: 'button',
        disabled: ws.length - k < 1,
        onclick: () => {
          const gone = ws.slice(-k);
          const things = doc.items.filter((i) => gone.some((w) => w.id === i.wallId)).length;
          if (!confirm(`Take off wall${k > 1 ? 's' : ''} ${gone.map((w) => w.number).join(', ')}${things ? ` and the ${things} thing${things === 1 ? '' : 's'} on ${k > 1 ? 'them' : 'it'}` : ''}, then draw ${k > 1 ? 'them' : 'it'} again?`)) return;
          gone.forEach((w) => deleteWall(doc, w.id));
          saver.schedule();
          sketch();
        },
      }, `Last ${k}`);
    gapCard.replaceChildren(
      h('h2', {}, `The room is open by ${formatInches(Math.round(gap * 16) / 16)}`),
      h('p', { class: 'small muted', style: 'margin:0' }, 'A change left the walls short of the starting corner (the crosshair on the drawing). Close it by changing one wall, or redraw the last walls.'),
      ...[group('Close it across:', across), group('Close it up and down:', upDown)].filter((x): x is HTMLDivElement => !!x),
      h('div', { class: 'stack gap-group' }, h('span', { class: 'small muted' }, 'Or take off and redraw:'), h('div', { class: 'row gap-fixes' }, redraw(1), redraw(2), redraw(3))),
    );
  }

  let wasClosed = (() => {
    try {
      return walls().length >= 3 && geom().closed;
    } catch {
      return false;
    }
  })();

  /* ----- tap an item to edit it, or slide it along its wall ----- */
  // A touch that moves less than this many screen pixels is a tap, not a drag.
  const TAP_SLOP = 8;
  let grab = 0;
  let start: { x: number; y: number } | null = null;
  let moved = false;
  const local = (e: PointerEvent, wallIndex: number) => {
    const svg = svgWrap.querySelector('svg');
    const m = svg?.getScreenCTM();
    if (!svg || !m) return null;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    return toLocal(geom().walls[wallIndex]!, { x: p.x, y: p.y });
  };
  const itemWall = (it: Item) => walls().findIndex((w) => w.id === it.wallId);

  /** Outline the card or wall row of what's selected, so the fields show what's being edited. */
  function markSelected() {
    for (const el of itemsBody.querySelectorAll<HTMLElement>('[data-item-card]')) {
      el.classList.toggle('selected', el.dataset.itemCard === focusItemId);
    }
    for (const el of roomBody.querySelectorAll<HTMLElement>('[data-wall]')) {
      el.classList.toggle('selected', !focusItemId && el.dataset.wall === focusWallId);
    }
  }

  /** A wall tapped in the drawing (no dragging walls). */
  let wallTap: { id: string; x: number; y: number } | null = null;
  /** The floor tapped in the Demo view: comes up, or stays. */
  let floorTap: { x: number; y: number } | null = null;

  /** Two or more things about as near a tap: asked when the finger lifts. */
  let chooseTap: { alts: Picked[]; x: number; y: number } | null = null;
  /** A section cut tapped. */
  let secTap: { id: string; x: number; y: number } | null = null;
  /** A tap while placing: the wall under the finger, or the nearest one. */
  let placeTap: { wall: number; u: number; x: number; y: number } | null = null;
  svgWrap.addEventListener('pointerdown', (e) => {
    if (outlining) {
      // Aim: the crosshair follows the finger (above it) until it lifts.
      oDown = { x: e.clientX, y: e.clientY };
      wallTap = floorTap = null;
      placeTap = null;
      // Under the finger to start: a quick tap sets the corner where it touched (owner, Dec 19: "I tried tapping in the
      // top corner and it registered outside of the drawing"). Once it drags, the crosshair rides above the finger.
      aimRaised = false;
      aim = outlineAim(e.clientX, e.clientY);
      svgWrap.setPointerCapture(e.pointerId);
      e.preventDefault();
      paintOutline();
      return;
    }
    if (mt.down(e)) {
      wallTap = floorTap = null;
      return;
    }
    if (placing) {
      const svg = svgWrap.querySelector('svg');
      const m = svg?.getScreenCTM();
      placeTap = null;
      if (!svg || !m) return;
      const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
      const wEl = (e.target as Element).closest('[data-wall-index]');
      const wi = wEl ? Number(wEl.getAttribute('data-wall-index')) : nearestWall(geom(), { x: pt.x, y: pt.y });
      const gw = geom().walls[wi];
      if (!gw) return;
      placeTap = { wall: wi, u: toLocal(gw, { x: pt.x, y: pt.y }).x, x: e.clientX, y: e.clientY };
      return;
    }
    // What the finger meant (owner, Dec 18: "the snaps and taps tend to hit the wrong object"): the thing nearest the
    // middle of the fingertip, not whatever's drawn on top; two about as near, and a tap asks which one.
    const svgEl = svgWrap.querySelector('svg');
    const ctm = svgEl?.getScreenCTM();
    let hit: ReturnType<typeof pick> = { best: null, close: [] };
    if (svgEl && ctm) {
      const q = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse());
      const bb = geom().bounds;
      hit = pick(
        {
          room: geom(),
          walls: walls(),
          items: doc.items,
          view,
          pointsOk: mep.show === 'none' ? null : (x) => mepShows(mep.show, pointInfo(x).trade),
          sections: view === 'framing' ? [] : sectionsOf(doc),
          fs: Math.max(bb.maxX - bb.minX, bb.maxY - bb.minY, 48) / 24,
        },
        { x: q.x, y: q.y },
        PICK_PX / (ctm.a || 1),
      );
    }
    chooseTap = hit.close.length ? { alts: hit.close, x: e.clientX, y: e.clientY } : null;
    // A section cut: its sheet.
    secTap = hit.best?.kind === 'section' ? { id: hit.best.id, x: e.clientX, y: e.clientY } : null;
    if (secTap) {
      wallTap = floorTap = null;
      return;
    }
    const best = hit.best;
    const it = best?.kind === 'item' ? doc.items.find((x) => x.id === best.id) : undefined;
    const el = it ? svgWrap.querySelector(`[data-id="${CSS.escape(it.id)}"]`) : null;
    // MEP on (owner, Dec 4): only that trade's points can be tapped or moved; fixtures, doors, windows and walls are
    // just there to see.
    if (mep.show !== 'none' && !it) {
      wallTap = null;
      return;
    }
    if (!it) {
      // A wall's number circle, out past the dimensions, still opens that wall.
      const tagEl = !best ? (e.target as Element).closest('[data-wall-index]') : null;
      const w = best?.kind === 'wall' ? walls()[best.index] : tagEl ? walls()[Number(tagEl.getAttribute('data-wall-index'))] : undefined;
      wallTap = w ? { id: w.id, x: e.clientX, y: e.clientY } : null;
      // Demo (owner, Dec 14: "the option to demo the floor doesn't seem to be working"): the floor is tapped too.
      floorTap = !w && view === 'demo' && (e.target as Element).matches('polygon.floor') ? { x: e.clientX, y: e.clientY } : null;
      return;
    }
    const p = local(e, itemWall(it));
    if (!p) return;
    if (!build) {
      // Viewing: a tap shows it; a drag moves the drawing, not the item.
      dragId = it.id;
      start = { x: e.clientX, y: e.clientY };
      moved = false;
      return;
    }
    dragId = it.id;
    focusItemId = it.id;
    focusWallId = it.wallId;
    grab = p.x - it.position;
    start = { x: e.clientX, y: e.clientY };
    moved = false;
    svgWrap.setPointerCapture(e.pointerId);
    e.preventDefault();
    // Don't redraw under the finger (that confuses the tap that follows); just tint the item.
    el?.classList.add('on');
  });
  svgWrap.addEventListener('pointermove', (e) => {
    if (outlining && oDown) {
      if (!aimRaised && Math.hypot(e.clientX - oDown.x, e.clientY - oDown.y) >= TAP_SLOP) aimRaised = true;
      aim = outlineAim(e.clientX, e.clientY, aimRaised ? AIM_ABOVE_PX : 0);
      paintOutline();
      return;
    }
    if (mt.move(e)) return;
    if (!dragId || !start || !build) return;
    // Demo marks what comes out; nothing moves.
    if (view === 'demo') return;
    if (!moved && Math.hypot(e.clientX - start.x, e.clientY - start.y) < TAP_SLOP) return;
    moved = true;
    const it = doc.items.find((x) => x.id === dragId);
    if (!it) return;
    const k = itemWall(it);
    // A ceiling point (exhaust fan, lights) goes anywhere in the room, aimed like the crosshair: it rides above the
    // finger, with lines to the walls and the distances (owner, Dec 20: "especially helpful for things like the
    // exhaust fan").
    if (isPoint(it) && pointInfo(it).place === 'ceiling') {
      const m = svgWrap.querySelector('svg')?.getScreenCTM();
      const wg = geom().walls[k];
      if (!m || !wg) return;
      const raw = new DOMPoint(e.clientX, e.clientY - AIM_ABOVE_PX).matrixTransform(m.inverse());
      const loc = toLocal(wg, { x: raw.x, y: raw.y });
      it.position = Math.min(Math.max(Math.round(loc.x * 4) / 4, 0), wg.length);
      it.depth = Math.max(0, Math.round(loc.y * 4) / 4);
      for (const [f, v] of [['position', it.position], ['out', it.depth]] as const)
        for (const input of document.querySelectorAll<HTMLInputElement>(`input[data-item="${it.id}"][data-field="${f}"]`)) input.value = inchText(v);
      renderPlan();
      paintCeilingDims(it);
      return;
    }
    const p = local(e, k);
    if (!p) return;
    const len = geom().walls[k]!.length;
    let pos = Math.round((p.x - grab) * 4) / 4;
    pos = Math.min(Math.max(pos, 0), Math.max(0, len - it.width));
    if (pos === it.position) return;
    it.position = pos;
    // Keep the matching input in step.
    const field = NUMBER_FIELDS[it.type as PlanItemType]?.[0];
    for (const input of document.querySelectorAll<HTMLInputElement>(`input[data-item="${it.id}"][data-field="${field?.key ?? 'position'}"]`)) input.value = inchText(field ? field.get(it) : it.position);
    syncBoxes(it); // From right and the snap buttons too
    renderPlan();
    paintDragDims(it);
  });
  /*
   * Dragging something along its wall in Build (owner, Dec 20: "moving a fixture with the dimensions showing in real
   * time like when we draw the bulkhead"): dashed lines from it to each corner of its wall with the distances, and the
   * same numbers in the top row. A toilet and a point measure to their centerline, as their cards do.
   */
  let dragTool: ToolRow | null = null;
  let toolBeforeDrag: ToolRow | null = null;
  function dragDims(it: Item): { name: string; left: number; right: number; a: number; b: number; len: number; k: number; center: boolean } | null {
    const k = itemWall(it);
    const wg = geom().walls[k];
    if (!wg) return null;
    const len = wg.length;
    const center = it.type === 'toilet' || isPoint(it);
    const a = center ? it.position + (isPoint(it) ? 0 : it.width / 2) : it.position;
    const b = center ? a : it.position + it.width;
    const name = isPoint(it) ? pointName(it) : ITEM_NAMES[it.type as PlanItemType] ?? 'It';
    return { name, left: a, right: len - b, a, b, len, k, center };
  }
  function paintDragDims(it: Item) {
    const svg = svgWrap.querySelector('svg');
    svg?.querySelector('.drag-dims')?.remove();
    const d = dragDims(it);
    if (!svg || !d) return;
    const wg = geom().walls[d.k]!;
    const bb = geom().bounds;
    const fs = Math.max(bb.maxX - bb.minX, bb.maxY - bb.minY, 48) / 24;
    // Along the wall, a little out from it: through the middle of a fixture, just past a point.
    const v = isPoint(it) ? fs * 1.2 : Math.min(it.depth || 12, 30) / 2;
    let g = '';
    const run = (u0: number, u1: number, val: number) => {
      if (u1 - u0 < 0.25) return;
      const p0 = toPlan(wg, u0, v);
      const p1 = toPlan(wg, u1, v);
      g += `<path class="aim-line" d="M${p0.x} ${p0.y}L${p1.x} ${p1.y}"/>`;
      const t0 = toPlan(wg, u0, v - fs * 0.35);
      const t1 = toPlan(wg, u0, v + fs * 0.35);
      const e0 = toPlan(wg, u1, v - fs * 0.35);
      const e1 = toPlan(wg, u1, v + fs * 0.35);
      g += `<path class="aim-tick" d="M${t0.x} ${t0.y}L${t1.x} ${t1.y}M${e0.x} ${e0.y}L${e1.x} ${e1.y}"/>`;
      const m = toPlan(wg, (u0 + u1) / 2, v);
      let ang = (Math.atan2(p1.y - p0.y, p1.x - p0.x) * 180) / Math.PI;
      if (ang > 90) ang -= 180;
      if (ang < -90) ang += 180;
      g += `<text class="aim-t" x="${m.x}" y="${m.y - fs * 0.35}" font-size="${fs * 0.75}" text-anchor="middle" transform="rotate(${ang} ${m.x} ${m.y})">${formatInches(val)}</text>`;
    };
    run(0, d.a, d.left);
    run(d.b, d.len, d.right);
    svg.insertAdjacentHTML('beforeend', `<g class="measure drag-dims">${g}</g>`);
    // The top row: what's moving and where it is.
    const text = `${d.name}: ${d.center ? '℄ ' : ''}${formatInches(d.left)} from left · ${formatInches(d.right)} from right`;
    if (!dragTool || row.tool !== dragTool) {
      toolBeforeDrag = row.tool === dragTool ? null : row.tool;
      dragTool = { text };
      showTool(dragTool);
    } else {
      dragTool.text = text;
      paintTool();
    }
  }
  /** A ceiling point being dragged: the crosshair on it and, up top, how far off the two nearest walls. */
  function paintCeilingDims(it: Item) {
    const svg = svgWrap.querySelector('svg');
    svg?.querySelector('.drag-dims')?.remove();
    const k = itemWall(it);
    const wg = geom().walls[k];
    if (!svg || !wg) return;
    const q = toPlan(wg, it.position, it.depth);
    const t = measureTargets(geom(), walls(), [], view);
    svg.insertAdjacentHTML('beforeend', crosshairSvg(t, q, axes(), planFs(), false, 'outline-aim drag-dims'));
    const { U, V } = axes();
    const ws = walls();
    const near = (dir: Pt) => {
      const a = toFaceWall(t, q, dir);
      const b = toFaceWall(t, q, { x: -dir.x, y: -dir.y });
      return !a ? b : !b ? a : a.d <= b.d ? a : b;
    };
    const parts = [near(U), near(V)]
      .filter((x): x is { d: number; wall?: number } => !!x)
      .map((x) => `${formatInches(x.d)} off wall ${x.wall !== undefined ? ws[x.wall]?.number ?? x.wall + 1 : '?'}`);
    const text = `${pointName(it)}: ${parts.join(' · ')}`;
    if (!dragTool || row.tool !== dragTool) {
      toolBeforeDrag = row.tool;
      dragTool = { text };
      showTool(dragTool);
    } else {
      dragTool.text = text;
      paintTool();
    }
  }
  /** The drag is over: its numbers go, the top row goes back to what it showed. */
  function endDragDims() {
    svgWrap.querySelector('svg')?.querySelector('.drag-dims')?.remove();
    if (dragTool && row.tool === dragTool) showTool(toolBeforeDrag);
    dragTool = null;
    toolBeforeDrag = null;
  }
  let swallowUntil = 0;
  const endDrag = (e: PointerEvent) => {
    if (!dragId) return;
    const it = doc.items.find((x) => x.id === dragId);
    const wasTap = !moved && e.type === 'pointerup' && (build || (!!start && Math.hypot(e.clientX - start.x, e.clientY - start.y) < TAP_SLOP));
    dragId = null;
    endDragDims();
    start = null;
    if (!wasTap) {
      if (moved) saver.schedule();
      renderPlan();
      return;
    }
    // A tap: show the item's card, name first. Redraw after the browser's own click has gone by.
    swallowUntil = Date.now() + 400;
    if (askWhich()) return;
    if (it && view === 'demo') {
      // Marking what comes out is a change: Build first.
      if (build) toggleDemo(it);
      else toast('Tap Build to mark what comes out.');
    } else if (it) openSheet(it.id);
    setTimeout(() => renderPlan(), 0);
  };
  svgWrap.addEventListener('pointerup', (e) => {
    if (secTap) {
      const t = secTap;
      secTap = null;
      if (Math.hypot(e.clientX - t.x, e.clientY - t.y) >= TAP_SLOP) return;
      swallowUntil = Date.now() + 400;
      if (askWhich()) return;
      openSheet(`sec:${t.id}`);
      setTimeout(() => renderPlan(), 0);
      return;
    }
    if (outlining) {
      const d = oDown;
      oDown = null;
      const at = aim ?? outlineAim(e.clientX, e.clientY, aimRaised ? AIM_ABOVE_PX : 0);
      aim = null;
      if (!d || !at) return paintOutline();
      swallowUntil = Date.now() + 400;
      outlinePlace(at);
      paintOutline();
      return;
    }
    if (mt.on) {
      mt.up(e);
      swallowUntil = Date.now() + 400;
      return;
    }
    if (placeTap) {
      const t = placeTap;
      placeTap = null;
      // A drag (pan) isn't a pick.
      if (Math.hypot(e.clientX - t.x, e.clientY - t.y) >= TAP_SLOP) return;
      swallowUntil = Date.now() + 400;
      setTimeout(() => finishPlacing(t.wall, t.u), 0);
      return;
    }
    if (floorTap) {
      const f = floorTap;
      floorTap = null;
      if (Math.hypot(e.clientX - f.x, e.clientY - f.y) >= TAP_SLOP) return;
      swallowUntil = Date.now() + 400;
      if (!build) {
        toast('Tap Build to mark what comes out.');
        return;
      }
      room.demoFloor = !room.demoFloor;
      toast(room.demoFloor ? 'Floor comes up to the subfloor' : 'Floor stays');
      changed(true);
      setTimeout(() => renderPlan(), 0);
      return;
    }
    if (!wallTap) return;
    const t = wallTap;
    wallTap = null;
    if (Math.hypot(e.clientX - t.x, e.clientY - t.y) >= TAP_SLOP) return;
    swallowUntil = Date.now() + 400;
    if (askWhich()) return;
    tapWall(t.id);
  });
  /** A wall tapped: its sheet; in Demo (Build), gut / comes out. */
  function tapWall(id: string) {
    focusWallId = id;
    focusItemId = null;
    const t = { id };
    if (view === 'demo') {
      const w = walls().find((x) => x.id === t.id);
      if (w && build) cycleWallDemo(w);
      else if (w) toast('Tap Build to mark what comes out.');
      setTimeout(() => renderPlan(), 0);
      return;
    }
    openSheet('wall:' + t.id);
    setTimeout(() => renderPlan(), 0);
  }
  /** Two things about as near the finger: a small menu there to pick which (Dec 18). True if it asked. */
  function askWhich(): boolean {
    const c = chooseTap;
    chooseTap = null;
    if (!c) return false;
    const anchor = h('div', { style: `position:fixed;left:${c.x - 1}px;top:${c.y - 1}px;width:2px;height:2px;pointer-events:none` });
    document.body.append(anchor);
    popMenu(
      anchor,
      'Which one?',
      c.alts.map((a) => ({
        label: a.name,
        run: () => {
          if (a.kind === 'section') openSheet(`sec:${a.id}`);
          else if (a.kind === 'wall') {
            const w = walls()[a.index];
            if (w) tapWall(w.id);
          } else {
            const it = doc.items.find((x) => x.id === a.id);
            if (!it) return;
            if (view === 'demo') {
              if (build) toggleDemo(it);
              else toast('Tap Build to mark what comes out.');
            } else openSheet(it.id);
          }
          setTimeout(() => renderPlan(), 0);
        },
      })),
    );
    setTimeout(() => anchor.remove(), 0);
    return true;
  }
  // The browser's click after a tap on the drawing must not land on a button that scrolled under the finger.
  const onClick = (e: MouseEvent) => {
    if (Date.now() >= swallowUntil) return;
    if (!svgWrap.contains(e.target as Node)) {
      e.preventDefault();
      e.stopPropagation();
    }
  };
  document.addEventListener('click', onClick, true);
  window.addEventListener('hashchange', () => document.removeEventListener('click', onClick, true), { once: true });
  // Messages in the tool row while building (Dec 19); off again when the screen changes.
  row.takeMessages();
  svgWrap.addEventListener('pointerup', endDrag);
  svgWrap.addEventListener('pointercancel', endDrag);
  svgWrap.addEventListener('pointercancel', (e) => {
    if (mt.cancel(e)) return;
    if (!aim && !oDown) return;
    aim = null;
    oDown = null;
    paintOutline();
  });

  renderAll();
  hist.reset();
  // Sent from New job or the job home (owner, Dec 7): draw the room by hand, or place a thing in Build.
  const ho = takeHandoff(jobId);
  if (ho?.sketch) sketch();
  else if (ho?.add && geom().closed && walls().length) {
    startPlacing(ho.add, view === 'existing' ? 'existing' : 'new');
  }
}
