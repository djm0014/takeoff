/**
 * The wall screen's Existing view (owner, Dec 5, 2026: "match the style of the
 * design view ... I should have the ability to build in the existing view as
 * well so that placing existing outlets and wall items are easy"). The wall as
 * found, drawn and worked the same way as Design: MEP, Dims, Build, Size; tap
 * anything for its numbers (read only until Build); + in Build adds what's
 * there. The floor plan sets where things sit along a wall and how wide;
 * this view sets heights (sill, head, top, AFF) and the things on the wall.
 * Everything is saved on the same items the floor plan uses, so each number is
 * entered once.
 */
import { onLeaveBuild } from '../lib/buildHistory';
import { smallHeight, wallMinButton, wallSmall } from './wallMin';
import { accept, acceptAll, defaultCount, markDefaults, type DefaultKey } from '../data/defaults';
import type { Item } from '../data/model';
import { h, icon, ICONS, toast, doneButton } from '../lib/dom';
import { buildCard, buildRow, type ToolRow } from './buildRow';
import { formatInches, parseInches } from '../lib/inches';
import { keypadAttrs, keypadHeight, onKeypadChange } from '../lib/keypad';
import { panZoom, type PanZoom, type ViewBox } from '../lib/panzoom';
import { noteSaves, undoStack } from '../lib/undo';
import { planChanges } from '../plan/changes';
import { drawVanityZone, vanityZone } from '../plan/vanityZone';
import { EXISTING, doorHead, drawExisting, designOn, elevFrame, existingBox, existingOn, windowHead, windowSill } from '../plan/elevation';
import { elevationTargets, elevationWords } from '../plan/measure';
import { measureTool } from './measureTool';
import { addVanity, readVanity, vanityItemOf, writeVanity } from '../vanity/bind';
import { objIcon, objOfExtra, objSheetBody, objTitle, settingsBody, setupBody, setupSteps } from '../vanity/objSheet';
import { schedule, solve, type Fix, type VanityResult } from '../vanity/solve';
import { vDragTo, vDragWay, vGrip, vGuide, vReadout, type VKey } from '../vanity/drag';
import { zoneChecks } from '../vanity/zoneChecks';
import { vanityExtras } from '../vanity/extras';
import type { VanityZone } from '../plan/vanityZone';
import type { ObjKey } from '../vanity/objects';
import type { VanityD } from '../vanity/settings';
import { partialTile } from '../tile/group';
import { TILE_LOOKS, newTileTop, tileLook } from '../plan/wetTile';
import { tileBuilderOn } from '../settings/tileBuilder';
import { itemIcon, namedIcon, VIEW_ICONS } from '../plan/icons';
import { drawWallFraming } from '../plan/wallFraming';
import { dragGuide, dragReadout, dragTo, dragWay, grip, lockAxis, type DragWay, type Grip } from '../plan/wallDrag';
import { DOOR_JAMBS, doorSize, itemName, newPlanItem, roughIn, toiletCenter } from '../plan/items';
import { defaultPoints, endSpan, HANDHELD_OFFSET, isPoint, kindOf, newPoint, pointInfo, POINTS, TYPICAL, mepTrades, VALVE_SET, type PointKind } from '../plan/points';
import { drawValveZone, VALVE_NAMES, valveZone, type ValveZone } from '../plan/valveZone';
import { startOf } from '../settings/myNumbers';
import { tileDemoLines, tileOut, tileTop } from '../plan/wetTile';
import { pointDetailBox } from './pointDetails';
import { href } from '../router';
import { ACCESSORIES, ACCESSORY_KINDS, accessoryKind, aff, centerX, isAccessory, isDevice, newAccessory, setCenterX, wallItemRows, wallItemsOn } from '../vanity/wallItems';
import { mirrorLine, pullPanel } from './pullPanel';
import { buildBar, colBtn, mepShows, mepTool, mirrorBtn, moreMenu, openSwitches, rail, undoTools } from './buildRail';
import { fitOn, setFit, startView } from './wallFit';
import { boxHead, CHECK, defaultChip } from './defaultMark';
import type { WallCtx } from './wallScreen';

const LOCK = 'M7 11V8a5 5 0 0 1 10 0v3M5 11h14v10H5z';
const fmtN = (v: number) => formatInches(v, { mark: false });
const f = (v: number) => formatInches(Math.round(v * 16) / 16);
const landscape = matchMedia('(orientation: landscape) and (min-width: 600px)');
/** Things that stand on the floor: they go in (and come out) on the floor plan. */
const FIXTURES = ['vanity', 'toilet', 'tub', 'shower'];

const nameOf = (it: Item): string => (isPoint(it) ? pointInfo(it).name : isAccessory(it) ? ACCESSORIES[accessoryKind(it)].name : itemName(it));

/** Its place along the wall and its height, in words, for the list under the drawing. */
function placeOf(it: Item): [string, string] {
  if (isPoint(it)) {
    const info = pointInfo(it);
    return [`℄ ${f(it.position)}`, info.place === 'wall' ? `${f(it.elevation ?? 0)} AFF` : `${f(it.depth)} out`];
  }
  if (isAccessory(it)) return [`℄ ${f(centerX(it))}`, `${f(aff(it))} AFF`];
  switch (it.type) {
    case 'door':
      return [`${f(it.position)} to ${f(it.position + it.width)}`, `head ${f(doorHead(it))}`];
    case 'window':
      return [`${f(it.position)} to ${f(it.position + it.width)}`, `${f(windowSill(it))} to ${f(windowHead(it))}`];
    case 'vanity':
      return [`${f(it.position)} to ${f(it.position + it.width)}`, `top ${f(it.height ?? EXISTING.vanityTop)}`];
    case 'toilet':
      return [`℄ ${f(toiletCenter(it))}`, `${f(roughIn(it))} rough-in`];
    case 'tub':
      return [`${f(it.position)} to ${f(it.position + it.width)}`, `rim ${f(it.height ?? EXISTING.tubRim)}`];
    case 'mirror':
    case 'medicine-cabinet':
      return [`℄ ${f(it.position + it.width / 2)}`, `${f(it.elevation ?? 40)} to ${f((it.elevation ?? 40) + (it.height ?? 30))}`];
    default:
      return [`${f(it.position)} to ${f(it.position + it.width)}`, ''];
  }
}

/** The three wall views built on this frame; Design is the vanity's (design rules 1 and 2). */
export type WallView = 'existing' | 'demo' | 'framing' | 'design';
const VIEW_WORD: Record<WallView, string> = { existing: 'Existing', demo: 'Demo', framing: 'Framing', design: 'Design' };
const WALL_DEMO: [string, string][] = [
  ['', 'Stays'],
  ['gut', 'Gut to the studs'],
  ['remove', 'Wall comes out'],
];

/**
 * Existing, Demo and Framing share one frame (design rules 1, 2 and 6, Dec 5): the same card, tool row, drawing
 * spot and size, status line and cards. Demo marks what comes out (Build); Framing is for looking (Build and Dims
 * greyed out, not dropped).
 */
export function renderExistingTab(c: WallCtx, view: WallView = 'existing', o: { zone?: boolean | 'valve' } = {}): void {
  const { doc, wall, number, jobId, bar, saver } = c;
  const isDemo = view === 'demo';
  const isFraming = view === 'framing';
  /** Design on a wall with no vanity or tile layout (owner, Dec 7): what stays shows, read only; + adds new things. */
  const isDesign = view === 'design';
  /** An existing thing seen in Design: it stays as it is; it's changed in Existing. */
  const keeps = (it: Item) => isDesign && it.status !== 'new';
  /** Design on a wall tiled part way (a tub's end wall, Dec 7): the tile run, drawn on the whole wall. */
  const tileRun = isDesign ? partialTile(doc, wall) : null;
  /**
   * The vanity zone detail (owner, Dec 22; docs/details-plan.md step 3): Design over the stretch around the vanity, in
   * Build's layout from the start, as big as the screen allows. Locked to start: taps show numbers, Dims, Lines and MEP
   * work; Edit unlocks building there (the + , drags, cards with fields), no separate Build to go into.
   */
  /** Which detail: the vanity zone, or the shower valve wall (Dec 24, details-plan step 6). Both are zone mode. */
  const zoneKind: 'vanity' | 'valve' | null = !o.zone || !isDesign ? null : o.zone === 'valve' ? (valveZone(doc, wall) ? 'valve' : null) : vanityZone(doc, wall) ? 'vanity' : null;
  const zoneMode = !!zoneKind;
  const vz = zoneKind === 'vanity';
  const valveMode = zoneKind === 'valve';
  const main = c.body;
  const room = doc.rooms.find((r) => r.id === wall.roomId) ?? doc.rooms[0]!;
  const L = wall.length;
  /** Where something added goes along the wall: the middle of the wall, or of the vanity zone. */
  const zoneMid = () => {
    if (valveMode) {
      const z = valveZone(doc, wall);
      return z ? (z.set.find((p) => kindOf(p) === 'valve')?.position ?? (z.from + z.to) / 2) : L / 2;
    }
    const z = vz ? vanityZone(doc, wall) : null;
    return z ? (z.a + z.b) / 2 : L / 2;
  };
  // Build is building; the rest is viewing (Dec 3), the same as Design and the floor plan.
  let build = false;
  let pz: PanZoom | null = null;
  let vb: ViewBox | null = null;
  /** What the sheet shows: an item's id, or the add grid. */
  let sheetKey: string | null = null;

  const svgWrap = h('div', { class: 'plan-svg ex-plan' });
  const hist = undoStack(doc, { onChange: () => ut.paint(build) });
  noteSaves(saver, hist);
  const undoRun = (redo: boolean) => {
    if (!(redo ? hist.redo() : hist.undo())) {
      toast(redo ? 'Nothing to redo' : 'Nothing to undo');
      return;
    }
    saver.schedule();
    refresh();
    // The card stays open on what it shows (design rule 13); it closes if the thing is gone.
    if (sheetKey) renderSheet();
    toast(redo ? 'Redone' : 'Undone');
  };
  const ut = undoTools(hist, (redo) => undoRun(redo));

  // Size: the drawing bigger or back, as Design's.
  let size: 'half' | 'large' = 'half';
  // Landscape: Size zooms to the wall instead (owner, Dec 6; wallFit.ts).
  const sizeBtn = h('button', { class: 'icon-btn size-btn', type: 'button', onclick: () => (landscape.matches ? toggleFit() : setSize(size === 'half' ? 'large' : 'half')) });
  function toggleFit() {
    setFit(!fitOn());
    vb = null;
    paintSize();
    refresh();
  }
  const onTurn = () => {
    vb = null;
    paintSize();
    refresh();
  };
  const colSize = colBtn(ICONS.expand, 'Size', () => sizeBtn.click());
  const buildBtn = h('button', { type: 'button', class: 'tool-btn' });
  const colExit = colBtn(ICONS.eye, 'Exit', () => buildBtn.click());
  colExit.b.classList.add('col-exit');
  // Nothing in More on the wall views yet: greyed, so the bar matches the plan's.
  // More: Measure (owner, Dec 20), as the floor plan's.
  const more = moreMenu(() => [{ label: mt.on ? 'Stop measuring' : 'Measure', current: mt.on, run: () => mt.set(!mt.on) }]);
  function setSize(v: 'half' | 'large') {
    size = v;
    paintSize();
    layoutPinned();
  }
  // MEP: the floor plan's button, set the same for the job.
  const mep = mepTool(jobId, () => {
    vb = null;
    refresh();
    if (sheetKey) renderSheet();
  }, 'elevation');
  // Dims (owner, Dec 24: "dims should behave the same way" as MEP): three switches in a row that widens out of the
  // button. Dims: the heights up the left and the strings along the floor, off to start on the walls, on in the zone.
  // Level lines: dashed across to the heights (on to start). Plumb lines: dashed up from the floor string, to pinpoint
  // where something is with both on ("we can test it"). The lines need Dims; switching one on turns Dims on too.
  const pref = (key: string, start: boolean) => {
    try {
      const v = localStorage.getItem(key);
      return v === null ? start : v === 'on';
    } catch {
      return start;
    }
  };
  const keep = (key: string, v: boolean) => {
    try {
      localStorage.setItem(key, v ? 'on' : 'off');
    } catch {
      /* fine without */
    }
  };
  const DIMS_KEY = zoneMode ? 'zoneDims' : `elevDims:${jobId}`;
  const LINES_KEY = zoneMode ? 'zoneLines' : 'elevLines';
  const PLUMB_KEY = zoneMode ? 'zonePlumb' : 'elevPlumb';
  let dims = pref(DIMS_KEY, zoneMode);
  let lines = pref(LINES_KEY, true);
  let plumbLines = pref(PLUMB_KEY, false);
  const setDims = (v: boolean) => {
    dims = v;
    keep(DIMS_KEY, dims);
    vb = null;
    paintDims();
    refresh();
  };
  const dimSwitches = (anchor: HTMLElement) =>
    openSwitches(anchor, 'Dimensions', [
      { label: 'Dims', on: () => dims, toggle: () => setDims(!dims) },
      {
        label: 'Level lines',
        on: () => lines,
        faint: () => !dims,
        toggle: () => {
          lines = !lines;
          keep(LINES_KEY, lines);
          if (lines && !dims) setDims(true);
          else refresh();
        },
      },
      {
        label: 'Plumb lines',
        on: () => plumbLines,
        faint: () => !dims,
        toggle: () => {
          plumbLines = !plumbLines;
          keep(PLUMB_KEY, plumbLines);
          if (plumbLines && !dims) setDims(true);
          else refresh();
        },
      },
    ]);
  const dimsBtn = h('button', { type: 'button', class: 'tool-btn', 'aria-haspopup': 'true', onclick: () => dimSwitches(dimsBtn) }, h('span', { class: 'tb-icon' }, icon(ICONS.tape)), h('span', { class: 'tb-word' }, 'Dims'));
  const colDims = colBtn(ICONS.tape, 'Dims', () => dimSwitches(colDims.b));
  // Back to the whole wall, from the zone (its Build layout has no top bar).
  const wallBtn = h('a', { class: 'tool-btn zone-back zone-keep', href: href({ name: 'wall', jobId, wallId: wall.id, tab: 'design' }), 'aria-label': 'Back to the whole wall' }, icon(ICONS.back), h('span', {}, 'Wall'));
  function paintDims() {
    for (const b of [dimsBtn, colDims.b]) {
      b.setAttribute('aria-pressed', String(dims));
      b.setAttribute('aria-label', `Dimensions ${dims ? 'on' : 'off'}. Tap to switch Dims and lines on or off`);
    }
  }
  const buildBadge = h('div', { class: 'build-view', 'aria-hidden': 'true' });
  buildBadge.innerHTML = VIEW_ICONS[view];
  buildBadge.append(h('span', { class: 'bv-word' }, valveMode ? 'Valve wall' : zoneMode ? 'Vanity zone' : VIEW_WORD[view]));
  // Minimize, as the floor plan's (owner, Dec 10); while small, no MEP or Dims.
  const small = () => !build && !zoneMode && !landscape.matches && wallSmall();
  const minB = wallMinButton(() => {
    vb = null;
    layoutPinned();
    refresh();
  });
  mep.row.classList.add('min-hide');
  dimsBtn.classList.add('min-hide');
  // Measure on the wall (owner, Dec 20: "yes let's do 1 and 2"), after Dims as on the floor plan.
  const measureBtn = h('button', { type: 'button', class: 'tool-btn measure-tool min-hide', 'aria-pressed': 'false', 'aria-label': 'Measure: touch two spots', onclick: () => mt.set(!mt.on) }, h('span', { class: 'tb-icon' }, icon(ICONS.measure)), h('span', { class: 'tb-word' }, 'Measure'));
  const tools = h('div', { class: 'plan-tools' }, ut.rowUndo, mep.row, dimsBtn, measureBtn, zoneMode ? wallBtn : null, buildBtn, sizeBtn);
  const addFab = h('button', { class: 'add-fab', type: 'button', 'aria-label': 'Add what is on this wall', onclick: () => openSheet('add') }, icon(ICONS.plus));
  const colWall = zoneMode ? colBtn(ICONS.back, 'Wall', () => wallBtn.click()).b : null;
  const sideRail = rail([...(colWall ? [colWall] : []), colExit.b, ut.colUndo.b, ut.colRedo.b, colDims.b, mep.col.b, more.col.b, colSize.b], { label: 'Add what is on this wall', run: () => openSheet('add') });
  // Upright Build: the bar along the bottom (owner, Dec 15). Demo has no + (marks are taps), as the column.
  const bbar = buildBar([ut.barUndo, ut.barRedo, mirrorBtn(dimsBtn, 'Dims', dimSwitches), mep.bar, more.bar].filter((b): b is HTMLButtonElement => !!b), { label: 'Add what is on this wall', run: () => openSheet('add') });
  /** The numbers while dragging (owner, Dec 6): read them as it moves; nothing else on the drawing changes. */
  const dragRead = h('div', { class: 'drag-read', hidden: true, 'aria-live': 'polite' });
  /*
   * The shared Build (design rule 13, owner Dec 20): the top row, the card in it, the numbers while dragging, messages.
   */
  const row = buildRow({ card: () => cardEl, build: () => build });
  let dragTool: ToolRow | null = null;
  let beforeDrag: ToolRow | null = null;
  /** The numbers while dragging: in the top row (sideways, the small readout over the drawing). */
  const dragText = (t: string) => {
    if (!row.shows()) {
      dragRead.textContent = t;
      dragRead.hidden = !t;
      return;
    }
    if (!dragTool || row.tool !== dragTool) {
      beforeDrag = row.tool;
      dragTool = { text: t };
      row.show(dragTool);
    } else {
      dragTool.text = t;
      row.paint();
    }
  };
  const dragDone = () => {
    dragRead.hidden = true;
    if (dragTool && row.tool === dragTool) row.show(beforeDrag);
    dragTool = null;
    beforeDrag = null;
  };
  // The view's name and the tools in a strip above the drawing, as the floor plan's; the tool row takes it in Build.
  const cardEl = h('section', { class: 'card plan-card vanity-card ex-card has-head' }, h('div', { class: 'plan-head' }, buildBadge, tools, row.el), svgWrap, dragRead, addFab, minB.el);
  const pinned = h('div', { class: 'pinned' }, cardEl);
  const sheet = h('section', { class: 'edit-sheet vanity-sheet', hidden: true, 'aria-label': 'Edit' });
  const card = buildCard({ row, sheet, svgWrap, card: cardEl, build: () => build, landscape, undo: () => undoRun(false) });
  /** The wall's height in the drawing (its frame is at least 60″ tall). */
  const wallH = () => Math.max(room.ceilingHeight, 60);
  /** Measure, the shared one (design rule 13): the wall's floor, ceiling and ends, and the outline of each thing on it. */
  const mt = measureTool({
    svgWrap,
    row,
    headShows: () => getComputedStyle(cardEl.querySelector('.plan-head')!).display !== 'none',
    targets: () =>
      elevationTargets(
        L,
        wallH(),
        (isDesign ? designOn(doc, wall) : existingOn(doc, wall)).filter((i) => !(isPoint(i) && pointInfo(i).place === 'ceiling')).map((i) => existingBox(i)),
      ),
    axes: () => ({ U: { x: 1, y: 0 }, V: { x: 0, y: 1 } }),
    fs: () => elevFrame(L, wallH()).fs,
    aimWords: (q) => elevationWords(L, wallH(), q, (n) => formatInches(n)),
    bar: (text) => {
      if (drag) return;
      dragRead.textContent = text ?? '';
      dragRead.hidden = text === null;
    },
    changed: (on) => {
      measureBtn.setAttribute('aria-pressed', String(on));
      refresh();
      layoutPinned();
    },
  });
  // Framing is for looking: its tools are greyed out, not dropped, so nothing shifts (design rule 2).
  if (isFraming) for (const b of [mep.row, mep.col.b, dimsBtn, colDims.b, buildBtn]) (b as HTMLButtonElement).disabled = true;
  /** Short help under the drawing (design rule 6: no hints above it). */
  const help = h('p', { class: 'small muted build-hide view-help', style: 'margin:0' });

  // Under the drawing, one line (as Design's checks): the changes the design makes here. Tap it for the list.
  /** Numbers still at their defaults on this wall (owner, Dec 5): the status line leads with them. */
  let nDefaults = 0;
  const changesCard = h('section', { class: 'card stack checks-card build-hide' });
  const statusLine = h('button', { type: 'button', class: 'check-line build-hide', onclick: () => showCard(lineTo ?? (nDefaults ? listCard : changesCard)) });
  /** Where the line under the drawing leads, when not the usual card. */
  let lineTo: HTMLElement | null = null;
  const listCard = h('section', { class: 'card stack build-hide' });
  // The panel along the bottom, as the floor plan's (owner, Dec 17: "can we apply this configuration to elevation view
  // and build?"). Its top line is the status line under the drawing.
  const pp = pullPanel({
    side: () => side,
    svgWrap,
    card: pinned.firstElementChild as HTMLElement,
    bottom: () => (build ? bbar.el : document.querySelector<HTMLElement>('nav.plan-nav')),
    on: () => !landscape.matches,
    relayout: () => layoutPinned(),
  });
  const side = h('div', { class: 'plan-side stack' }, pp.peek, sideRail.el, c.viewHead.head, c.viewHead.menu, statusLine, help, listCard, changesCard);
  mirrorLine(pp, statusLine);
  const layout = h('div', { class: 'plan-layout vanity-layout' }, pinned, side);

  function showCard(card: HTMLElement) {
    const pin = pinned.getBoundingClientRect();
    if (card.getBoundingClientRect().left < pin.right - 40) window.scrollBy({ top: card.getBoundingClientRect().top - pin.bottom - 8, behavior: 'smooth' });
    else card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
  function fitBadge() {
    requestAnimationFrame(() => {
      buildBadge.classList.remove('tight');
      const first = [...tools.children].find((e) => (e as HTMLElement).offsetParent) as HTMLElement | undefined;
      if (first && buildBadge.offsetParent && buildBadge.getBoundingClientRect().right > first.getBoundingClientRect().left - 4) buildBadge.classList.add('tight');
    });
  }
  function paintSize() {
    pinned.dataset.size = size;
    layout.dataset.size = size;
    const fit = landscape.matches && fitOn();
    const big = landscape.matches ? fit : size === 'large';
    const next = landscape.matches ? (fit ? 'Show the whole drawing' : 'Zoom to the wall') : size === 'half' ? 'Make the drawing bigger' : 'Make the drawing smaller';
    sizeBtn.replaceChildren(icon(big ? ICONS.collapse : ICONS.expand));
    sizeBtn.setAttribute('aria-label', next);
    sizeBtn.setAttribute('aria-pressed', String(fit));
    colSize.b.replaceChildren(icon(big ? ICONS.collapse : ICONS.expand), colSize.word);
    colSize.b.setAttribute('aria-label', next);
    colSize.b.setAttribute('aria-pressed', String(fit));
    colExit.b.setAttribute('aria-label', 'Leave Build: back to viewing');
  }
  function paintBuild() {
    // Going in or out of Build starts Measure clean, as on the floor plan.
    if (mt.on) mt.set(false);
    // The zone is always in Build's layout; locked until Edit (owner, Dec 22).
    document.documentElement.classList.toggle('build-mode', build || zoneMode);
    document.documentElement.classList.toggle('detail-locked', zoneMode && !build);
    // Demo and Framing have no + (Dec 4: Demo "is only to mark items for removal").
    addFab.hidden = !build || (view !== 'existing' && !isDesign);
    sideRail.add.hidden = !build || (view !== 'existing' && !isDesign);
    if (bbar.add) bbar.add.hidden = !build || (view !== 'existing' && !isDesign);
    ut.paint(build);
    // Locked on the zone: no Undo or Redo until Edit.
    for (const b of [ut.barUndo, ut.barRedo, ut.colUndo.b, ut.colRedo.b]) b.style.display = zoneMode && !build ? 'none' : '';
    if (zoneMode) {
      // Edit (owner, Dec 22: "make the button say edit"): the lock open while building.
      buildBtn.replaceChildren(icon(build ? ICONS.unlock : ICONS.lock), h('span', {}, 'Edit'));
      buildBtn.setAttribute('aria-pressed', String(build));
      buildBtn.classList.add('zone-keep');
      colExit.b.replaceChildren(icon(build ? ICONS.unlock : ICONS.lock), colExit.word);
      colExit.word.textContent = 'Edit';
    } else buildBtn.textContent = build ? 'Exit' : 'Build';
    buildBtn.setAttribute('aria-label', zoneMode ? (build ? 'Editing: tap to lock' : 'Edit: unlock to build here') : build ? 'Exit build mode' : isDemo ? 'Build: mark what comes out' : isFraming ? 'Build: nothing to build in Framing' : 'Build: place what is on this wall and set heights');
    vb = null;
    refresh();
    // Leaving Build closes the card (design rule 13).
    if (!build) closeSheet();
    else if (sheetKey) renderSheet();
    fitBadge();
    layoutPinned();
  }
  buildBtn.addEventListener('click', () => {
    build = !build;
    paintBuild();
  });
  onLeaveBuild(() => { build = false; paintBuild(); }); // the phone's swipe back leaves Build (owner, Dec 12)

  const itemById = (id: string) => doc.items.find((i) => i.id === id) ?? null;

  /**
   * What the zone outlines (owner, Dec 22: "just the selected object's outline"): the card's thing, the vanity
   * builder's pieces by their drawn ids (the sconces as a pair).
   */
  function zoneActive(): string | string[] | null {
    if (!sheetKey || sheetKey === 'add' || sheetKey === 'setup' || sheetKey === 'vsettings') return null;
    if (!sheetKey.startsWith('vo:')) return sheetKey;
    const key = sheetKey.slice(3);
    if (key === 'vanity') return vanityItemOf(doc, wall.id)?.id ?? null;
    if (key === 'outlet') return `vanity-outlet:${wall.id}`;
    if (key === 'wallout') return `vanity-outlet:${wall.id}:wo`;
    const pre = key === 'mirror' ? ['vx-mirror', 'vx-medicine-cabinet'] : key === 'light' ? ['vx-vanity-light'] : key === 'sconce' ? ['vx-sconce'] : key === 'cab' ? ['vx-storage-cabinet'] : [];
    return vanityExtras(doc, wall).map((x) => x.id).filter((id) => pre.some((p) => id.startsWith(p)));
  }
  /** The vanity setup question showing, and which of All vanity settings' sections are open. */
  let setupAt = 0;
  const settingsOpen = new Map<number, boolean>();
  /** The vanity's settings, read fresh for a card. */
  const zoneD = () => readVanity(doc, wall.id);
  /**
   * Save a card's vanity settings. Saving writes the vanity's and toilet's spot back to the floor plan, so it takes
   * where they are now first: a drag or a typed spot since the card opened stays.
   */
  const PLACE_KEYS = ['vpos', 'voff', 'vside', 'vref', 'vw', 'vd', 'pw', 'pd', 'ohs', 'ohf', 'wcx', 'wcri'];
  const zoneChanged = (D: VanityD) => (structural: boolean) => {
    const now = readVanity(doc, wall.id);
    for (const k of PLACE_KEYS) {
      if (now[k] === undefined) delete D[k];
      else D[k] = now[k]!;
    }
    writeVanity(doc, wall.id, D);
    saver.schedule();
    refresh();
    if (structural) renderSheet();
  };
  /** Things the floor plan owns that were unlocked here (owner, Dec 6): they drag side to side and show their place and width. */
  const unlocked = new Set<string>();
  /** What MEP lets you touch: with a trade on, only its points; off, everything drawn (as taps). */
  const touchable = (it: Item) => mep.show === 'none' || (isPoint(it) && mepShows(mep.show, pointInfo(it).trade));

  // Drag in Build (owner, Dec 6): touch and slide. Caught before the drawing's own pinch and pan, on the wrapper, so
  // the drawing can redraw under the moving finger without losing it. Nothing redraws on touch-down.
  const SLOP = 8;
  let drag: { it: Item; way: DragWay; from: Grip; p0: DOMPoint; x: number; y: number; id: number; moved: boolean; vk?: VKey; D?: VanityD; R?: VanityResult } | null = null;
  /** The zone's frame, held while dragging so the drawing doesn't jump under the finger; it refits on lift. */
  let heldZone: VanityZone | null = null;
  let heldValve: ValveZone | null = null;
  /** The vanity builder's thing a zone extra stands for, as it drags (`vanity/drag.ts`). */
  const vKeyOf = (id: string): VKey | null =>
    id.startsWith('vx-mirror') || id.startsWith('vx-medicine-cabinet') ? 'mirror' : id.startsWith('vx-vanity-light') ? 'light' : id.startsWith('vx-sconce') ? 'sconce' : id.startsWith('vx-storage-cabinet') ? 'cab'
      : id.startsWith('vanity-outlet:') ? (id.endsWith(':wo') ? 'wallout' : id.endsWith(':bid') ? 'bidet' : 'outlet') : null;
  /** The floor plan's first open check on the vanity or toilet, while one moves (owner, Dec 22). */
  const planWord = () => {
    if (!vz) return '';
    const D0 = readVanity(doc, wall.id);
    const first = zoneChecks(doc, wall, D0, solve(D0)).find(([lv]) => lv === 'bad' || lv === 'warn');
    return first ? ` · ${first[1]}` : '';
  };
  /** A tap on an item while dragging was possible: the click that follows may land on the wrapper. */
  let tapId: string | null = null;
  /** The click a drag's lift can fire is not a tap. */
  let swallowUntil = 0;
  const toWall = (e: PointerEvent) => {
    const m = svgWrap.querySelector('svg')?.getScreenCTM();
    return m ? new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse()) : null;
  };
  svgWrap.addEventListener(
    'pointerdown',
    (e) => {
      if (!build || isDemo || isFraming || drag || mt.on) return;
      const g = (e.target as Element).closest('[data-id]');
      const gid = g?.getAttribute('data-id') ?? '';
      // The zone's mirror, light, sconces and built-in cabinet: the vanity builder's drag (linked ones Unlink first).
      const vk0 = vz ? vKeyOf(gid) : null;
      const vk = vk0 && (mep.show === 'none' || gid.startsWith('vanity-outlet:')) ? vk0 : null;
      if (vk) {
        const D0 = readVanity(doc, wall.id);
        const R0 = solve(D0);
        const way = vDragWay(D0, R0, vk, true);
        const p0 = way && toWall(e);
        if (!way || !p0) return;
        e.stopPropagation();
        e.preventDefault();
        svgWrap.setPointerCapture(e.pointerId);
        heldZone = vanityZone(doc, wall);
        drag = { it: vanityItemOf(doc, wall.id)!, way, from: vGrip(D0, R0, vk), p0, x: e.clientX, y: e.clientY, id: e.pointerId, moved: false, vk, D: D0, R: R0 };
        return;
      }
      const it = g && itemById(gid);
      if (!it || !touchable(it) || keeps(it)) return;
      // In the zone the vanity and toilet slide side to side without unlocking (owner, Dec 22: "the locked to the plan
      // utility isn't much help"); Undo is there.
      const way = dragWay(it, unlocked.has(it.id) || zoneMode);
      const p0 = way && toWall(e);
      if (!way || !p0) return;
      e.stopPropagation();
      e.preventDefault();
      svgWrap.setPointerCapture(e.pointerId);
      if (vz) heldZone = vanityZone(doc, wall);
      if (valveMode) heldValve = valveZone(doc, wall);
      drag = { it, way, from: grip(it), p0, x: e.clientX, y: e.clientY, id: e.pointerId, moved: false };
    },
    { capture: true },
  );
  svgWrap.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < SLOP) return;
    const p = toWall(e);
    if (!p) return;
    if (!drag.moved) {
      // The first move picks one direction for the whole drag (owner, Dec 6): no drift the other way.
      drag.moved = true;
      drag.way = lockAxis(drag.way, e.clientX - drag.x, e.clientY - drag.y);
    }
    // Dragged the way it doesn't go: it stays put for this drag.
    if (!drag.way) return;
    if (drag.vk && drag.D && drag.R) {
      // SVG y runs down; AFF runs up.
      const ch = vDragTo(drag.D, drag.R, drag.vk, drag.from, p.x - drag.p0.x, drag.p0.y - p.y, drag.way);
      if (ch) writeVanity(doc, wall.id, drag.D);
      drag.R = solve(drag.D);
      dragText(vReadout(drag.D, drag.R, drag.vk, drag.way));
      if (!ch && svgWrap.querySelector('.drag-guide')) return;
      refresh();
      return;
    }
    // SVG y runs down; AFF runs up.
    const changed = dragTo(drag.it, drag.from, p.x - drag.p0.x, drag.p0.y - p.y, L, room.ceilingHeight, drag.way);
    dragText(dragReadout(drag.it, drag.way) + planWord());
    if (!changed && svgWrap.querySelector('.drag-guide')) return;
    refresh();
    for (const input of sheet.querySelectorAll<HTMLInputElement>('input[data-sync]')) input.dispatchEvent(new Event('sync'));
  });
  const endDrag = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag;
    drag = null;
    heldZone = null;
    heldValve = null;
    dragDone();
    if (d.vk && !d.moved) {
      if (e.type === 'pointerup') tapId = null;
      return;
    }
    if (d.moved) {
      saver.schedule();
      refresh(); // the guide line goes
      tapId = null;
      swallowUntil = Date.now() + 400;
      return;
    }
    if (e.type === 'pointerup') tapId = d.it.id;
  };
  svgWrap.addEventListener('pointerup', endDrag);
  svgWrap.addEventListener('pointercancel', endDrag);
  // Measure: a finger aims the crosshair; lift to set the spot.
  svgWrap.addEventListener('pointerdown', (e) => void mt.down(e));
  svgWrap.addEventListener('pointermove', (e) => void mt.move(e));
  svgWrap.addEventListener('pointerup', (e) => {
    if (mt.up(e)) swallowUntil = Date.now() + 400;
  });
  svgWrap.addEventListener('pointercancel', (e) => void mt.cancel(e));

  // A tap (click), never pointerdown: nothing redraws under a finger. With a trade on, only its points answer (as Design).
  svgWrap.addEventListener('click', (e) => {
    const g = (e.target as Element).closest('[data-id]');
    const tapped = tapId;
    tapId = null;
    if (Date.now() < swallowUntil || mt.on) return;
    const it = (g && itemById(g.getAttribute('data-id') ?? '')) || (tapped ? itemById(tapped) : null);
    if (isFraming) return;
    // The vanity and the vanity builder's things on it, in the design: the vanity zone detail (Dec 22,
    // docs/details-plan.md step 2).
    const gid = g?.getAttribute('data-id') ?? tapped ?? '';
    // In the zone, the vanity and its own things open their sheet right here (owner, Dec 22: "unlock viewer > edit >
    // lock"); locked, read only with Edit in it.
    const vo = vz ? objOfExtra(gid, it) : null;
    if (vo) {
      openSheet(`vo:${vo}`);
      return;
    }
    if (!zoneMode && isDesign && (gid.startsWith('vanity-outlet:') || (mep.show === 'none' && (gid.startsWith('vx-') || (it?.type === 'vanity' && it.status !== 'remove'))))) {
      location.hash = href({ name: 'wall', jobId, wallId: wall.id, tab: 'zone' });
      return;
    }
    // The valve, head, handheld or spout, or its tub or shower, on the wall with the valve: the valve wall detail
    // (Dec 24, details-plan step 6: "opened by tapping the valve or the tub/shower on the wall"). While viewing; in
    // Build they open their own cards.
    if (!zoneMode && isDesign && !build) {
      const vzn = valveZone(doc, wall);
      if (vzn && it && (it.id === vzn.fixture.id || vzn.set.some((p) => p.id === it.id))) {
        location.hash = href({ name: 'wall', jobId, wallId: wall.id, tab: 'valve' });
        return;
      }
    }
    // The valve trim at its usual spots, before its points are placed: the valve wall too.
    if (!zoneMode && isDesign && !build && (e.target as Element).closest('[data-valve]') && valveZone(doc, wall)) {
      location.hash = href({ name: 'wall', jobId, wallId: wall.id, tab: 'valve' });
      return;
    }
    // The tile run on a part-tiled wall, or the tile around a tub or shower in the design: its layout.
    const tileEl = !it && isDesign ? (e.target as Element).closest('[data-tile]') : null;
    if (tileEl) {
      // The placeholder tile's sheet (how high, which look); the tile builder only when it's switched on (Dec 18).
      const fx = tileEl.getAttribute('data-fixture');
      if (fx && itemById(fx)) openSheet(`tile:${fx}`);
      else if (tileBuilderOn()) location.hash = href({ name: 'wall', jobId, wallId: wall.id, tab: 'tile' });
      return;
    }
    // The tile around a tub or shower (owner, Dec 11): Demo marks it coming out; Existing opens its fixture.
    const wet = !it ? (e.target as Element).closest('[data-wet]') : null;
    if (wet) {
      const fx = itemById(wet.getAttribute('data-wet') ?? '');
      if (!fx) return;
      if (isDemo) {
        if (!build) return toast('Tap Build to mark the tile');
        fx.props.exTileOut = !tileOut(fx);
        toast(fx.props.exTileOut ? 'Tile out, gut to the studs behind it' : 'Tile stays');
        saver.schedule();
        refresh();
        return;
      }
      openSheet(fx.id);
      return;
    }
    if (isDemo && build && !it && (e.target as Element).closest('.face, .side')) {
      // Tap the wall itself: stays, gut to the studs, comes out.
      const i = WALL_DEMO.findIndex(([k]) => k === (wall.demo ?? ''));
      const [k, label] = WALL_DEMO[(i + 1) % WALL_DEMO.length]!;
      wall.demo = (k || null) as typeof wall.demo;
      toast(`Wall ${number}: ${label.toLowerCase()}`);
      saver.schedule();
      refresh();
      return;
    }
    if (!it) return;
    if (mep.show !== 'none' && !(isPoint(it) && mepShows(mep.show, pointInfo(it).trade))) return;
    if (isDemo && build) {
      // Demo marks (Build): comes out, or capped for a point; tap again to keep it.
      if (it.status === 'new') return;
      it.status = it.status === 'remove' ? 'existing' : 'remove';
      toast(it.status === 'remove' ? (isPoint(it) ? `${nameOf(it)}: cap it` : `${nameOf(it)}: comes out`) : `${nameOf(it)}: stays`);
      saver.schedule();
      refresh();
      return;
    }
    openSheet(it.id);
  });

  function openSheet(key: string) {
    const ae = document.activeElement;
    if (ae instanceof HTMLInputElement && ae.hasAttribute('data-keypad')) ae.blur();
    sheetKey = key;
    renderSheet();
    sheet.hidden = false;
    sheet.scrollTop = 0;
    refresh();
    card.fit(); // now that it shows: the drawing fits above it
  }
  function closeSheet() {
    if (!sheetKey) return;
    sheetKey = null;
    sheet.hidden = true;
    sheet.replaceChildren();
    document.documentElement.classList.remove('sheet-open', 'sheet-adding');
    card.closed();
    refresh();
  }
  function sheetShell(title: string, iconSvg: string, body: HTMLElement) {
    const adding = sheetKey === 'add';
    sheet.classList.toggle('adding', adding);
    document.documentElement.classList.add('sheet-open');
    document.documentElement.classList.toggle('sheet-adding', adding);
    const shown = sheetKey && !adding ? itemById(sheetKey) : null;
    // In Design, what was there stays as is: its numbers show, read only, with the way to Existing to change them.
    const kept = !!shown && keeps(shown);
    // The vanity's setup questions answer whether locked or not.
    const viewing = (!build || kept) && !adding && sheetKey !== 'setup';
    sheet.classList.toggle('viewing', viewing);
    sheet.replaceChildren(
      h('div', { class: 'sheet-grab', 'aria-hidden': 'true' }),
      h(
        'div',
        { class: 'sheet-head' },
        iconSvg ? Object.assign(h('span', { class: 'sheet-icon', 'aria-hidden': 'true' }), { innerHTML: iconSvg }) : null,
        h('h2', {}, title),
        h('span', { class: 'spacer' }),
        doneButton(() => closeSheet()),
      ),
      ...(viewing
        ? [
            h(
              'div',
              { class: 'view-note' },
              h('span', {}, kept ? 'Existing: it stays as it is. Change it in Existing.' : zoneMode ? 'Locked. Tap Edit to change it.' : 'Viewing. Tap Build to change it.'),
              kept
                ? h('a', { class: 'btn small-btn', href: href({ name: 'wall', jobId, wallId: wall.id, tab: 'existing' }) }, 'Existing')
                : h('button', { class: 'btn small-btn', type: 'button', onclick: () => { build = true; paintBuild(); } }, zoneMode ? 'Edit' : 'Build'),
            ),
          ]
        : []),
      h('div', { class: 'sheet-body' }, body),
    );
    // In upright Build: its name, Undo and Done in the top row; one height; the drawing above it.
    card.sync(adding ? (isDesign ? 'Add to this wall' : 'Add what’s there now · Existing') : title, () => closeSheet());
  }
  function renderSheet() {
    if (!sheetKey) return;
    if (sheetKey === 'add') return sheetShell(isDesign ? 'Add to this wall' : 'Add what’s there', '', addGrid());
    if (sheetKey.startsWith('tile:')) {
      const fx = itemById(sheetKey.slice(5));
      return fx ? sheetShell('Tile', '', tileSheet(fx)) : closeSheet();
    }
    if (sheetKey === 'setup') {
      // The vanity's setup questions (step 3b), here instead of the vanity builder; each answer shows on the wall.
      const D = readVanity(doc, wall.id);
      const changed = (structural: boolean) => {
        writeVanity(doc, wall.id, D);
        saver.schedule();
        refresh();
        if (structural) renderSheet();
      };
      const go = (to: 'back' | 'next' | 'done') => {
        if (to === 'back') setupAt = Math.max(0, setupAt - 1);
        else if (to === 'next') setupAt = Math.min(setupSteps(D) - 1, setupAt + 1);
        else D.qdone = '1';
        writeVanity(doc, wall.id, D);
        saver.schedule();
        if (to === 'done') {
          toast('Vanity set up. Tap anything to change it.');
          return closeSheet();
        }
        refresh();
        renderSheet();
      };
      return sheetShell('Vanity setup', namedIcon('vanity'), setupBody({ jobId, wallId: wall.id, D, changed }, setupAt, go));
    }
    if (sheetKey === 'vsettings') {
      const D = zoneD();
      return sheetShell('All vanity settings', namedIcon('vanity'), settingsBody({ jobId, wallId: wall.id, D, changed: zoneChanged(D) }, settingsOpen));
    }
    if (sheetKey.startsWith('vo:')) {
      // The vanity's own things (step 3b): the vanity builder's fields, saved to the vanity wall's settings.
      const key = sheetKey.slice(3) as ObjKey;
      const D = zoneD();
      const R = solve(D);
      const body = objSheetBody({ jobId, wallId: wall.id, D, changed: zoneChanged(D), R, wallItems: wallItemsOn(doc, wall.id), build }, key);
      // The vanity's spot and width, typed here (owner, Dec 22): the floor plan's vanity, so the plan moves too.
      const v = key === 'vanity' ? vanityItemOf(doc, wall.id) : null;
      if (v) {
        sheetItem = v;
        const keep = (x: number) => Math.min(Math.max(0, x), Math.max(0, L - v.width));
        body.prepend(
          h('div', { class: 'form-grid' },
            numBox('From left', 'place', () => v.position, (x) => (v.position = keep(x))),
            numBox('From right', 'place', () => L - v.position - v.width, (x) => (v.position = keep(L - x - v.width))),
            numBox('Width', null, () => v.width, (x) => (v.width = Math.max(12, x))),
            h('div', { class: 'field' }, h('span', {}, 'Depth'), h('div', { class: 'readonly' }, f(v.depth)), h('small', { class: 'muted' }, h('a', { href: href({ name: 'plan', jobId }) }, 'On the floor plan'))),
          ),
        );
      }
      return sheetShell(objTitle(key, D), namedIcon(objIcon(key)), body);
    }
    const it = itemById(sheetKey);
    if (!it) return closeSheet();
    itemSheet(it);
  }

  /**
   * The placeholder tile around a tub or shower (owner, Dec 18: "we just need a placeholder. but something useable to
   * illustrate that tile will be going on that wall"): how high it goes and the look, kept on the tub or shower so all
   * its walls follow. The tile builder, when it's switched on, from here.
   */
  function tileSheet(fx: Item): HTMLElement {
    const ceiling = room.ceilingHeight;
    const top = newTileTop(fx, ceiling);
    const high = h('input', { type: 'text', autocomplete: 'off', value: fmtN(top), 'aria-label': 'Tile to, AFF', ...keypadAttrs({ nudge: true }) }) as HTMLInputElement;
    high.addEventListener('change', () => {
      const v = parseInches(high.value);
      if (v === null || v <= 0) return void (high.value = fmtN(newTileTop(fx, ceiling)));
      if (v >= ceiling) delete fx.props.newTileTop;
      else fx.props.newTileTop = Math.round(v * 16) / 16;
      saver.schedule();
      refresh();
      renderSheet();
    });
    const toCeiling = h(
      'button',
      { class: 'btn small-btn', type: 'button', 'aria-pressed': String(typeof fx.props.newTileTop !== 'number'), onclick: () => { delete fx.props.newTileTop; saver.schedule(); refresh(); renderSheet(); } },
      'To the ceiling',
    );
    const looks = h(
      'div',
      { class: 'snap-row two', role: 'group', 'aria-label': 'Tile look' },
      ...TILE_LOOKS.map((l) =>
        h('button', { type: 'button', 'aria-pressed': String(tileLook(fx).key === l.key), onclick: () => { fx.props.newTileLook = l.key; saver.schedule(); refresh(); renderSheet(); } }, l.label),
      ),
    );
    return h(
      'div',
      { class: 'stack' },
      h('p', { class: 'small muted', style: 'margin:0' }, `Around the ${fx.type === 'tub' ? 'tub' : 'shower'}, on every wall it touches. To show the tile going on; the layout comes later.`),
      h('div', { class: 'num-grid' }, h('div', { class: 'field num-box' }, h('span', {}, 'Tile to, AFF'), high)),
      toCeiling,
      h('h3', { class: 'add-group' }, 'Look'),
      looks,
      tileBuilderOn() ? h('a', { class: 'btn small-btn', href: href({ name: 'wall', jobId, wallId: fx.wallId, tab: 'tile' }) }, 'Tile builder (preview)') : null,
      // The valve wall detail, from the tile around the tub or shower (Dec 24): the tile takes the tap over the fixture.
      valveZone(doc, wall)?.fixture.id === fx.id ? h('a', { class: 'btn small-btn', href: href({ name: 'wall', jobId, wallId: wall.id, tab: 'valve' }) }, 'Valve wall detail') : null,
    );
  }

  /** The item the sheet is open on: its defaults show in the boxes. */
  let sheetItem: Item | null = null;
  /** An inch box writing straight to the item. A box still at its default shows "default ✓"; typing accepts it. */
  function numBox(label: string, key: DefaultKey | null, get: () => number, set: (v: number) => void): HTMLElement {
    const it = sheetItem;
    const chip = it && key ? defaultChip(it, key, () => {
      saver.schedule();
      refresh();
      renderSheet();
    }) : null;
    const input = h('input', { type: 'text', autocomplete: 'off', value: fmtN(get()), 'aria-label': label, ...keypadAttrs({ nudge: true }) });
    input.addEventListener('input', () => {
      const v = input.value.trim() === '' ? 0 : parseInches(input.value);
      input.setAttribute('aria-invalid', String(v === null || v < 0));
      if (v === null || v < 0) return;
      set(Math.round(v * 16) / 16);
      // Typing a number accepts it (owner, Dec 5).
      if (it && key && accept(it, key)) chip?.remove();
      for (const other of sheet.querySelectorAll<HTMLInputElement>('input[data-sync]')) if (other !== input) other.dispatchEvent(new Event('sync'));
      saver.schedule();
      refresh();
    });
    input.dataset.sync = '1';
    input.addEventListener('sync', () => (input.value = fmtN(get())));
    return h('div', { class: 'field num-box' }, boxHead(label, chip), input);
  }
  /** Width and place along the wall live on the floor plan (owner, Dec 5): shown locked. Unlock (Dec 6) to change them here too. */
  function fromPlan(text: string): HTMLElement {
    const it = sheetItem;
    const unlock = it && build && !isDemo
      ? h('button', {
          class: 'btn small-btn',
          type: 'button',
          onclick: () => {
            unlocked.add(it.id);
            toast('Unlocked: changes here move it on the floor plan too');
            renderSheet();
          },
        }, 'Unlock')
      : null;
    return h(
      'div',
      { class: 'lock-box' },
      h('div', { class: 'row' }, icon(LOCK), h('b', {}, text), h('span', { class: 'spacer' }), unlock, h('a', { class: 'btn small-btn', href: href({ name: 'plan', jobId, view: 'existing' }) }, 'Floor plan')),
      // Placed mid-wall from here: its place is a default until checked (or set on the floor plan).
      sheetItem ? defaultChip(sheetItem, 'place', () => {
        saver.schedule();
        refresh();
        renderSheet();
      }) : null,
    );
  }
  /** Unlocked here (Dec 6): its place and width as boxes, and a note that the floor plan changes too. */
  function unlockedBoxes(it: Item, boxes: HTMLElement[]): HTMLElement {
    const keep = (v: number) => Math.min(Math.max(0, v), Math.max(0, L - it.width));
    if (it.type === 'toilet') boxes.push(numBox('℄ from left', 'place', () => toiletCenter(it), (v) => (it.position = keep(v - it.width / 2))));
    else if (it.type === 'door') {
      boxes.push(
        numBox('Jamb from left', 'place', () => it.position, (v) => (it.position = keep(v))),
        numBox('Door size', null, () => doorSize(it), (v) => {
          it.props.size = v;
          it.width = v + DOOR_JAMBS;
        }),
      );
    } else {
      boxes.push(
        numBox('From left', 'place', () => it.position, (v) => (it.position = keep(v))),
        numBox(it.type === 'tub' ? 'Length' : 'Width', null, () => it.width, (v) => (it.width = v)),
      );
    }
    return h(
      'div',
      { class: 'lock-box unlocked' },
      h(
        'div',
        { class: 'row' },
        h('b', {}, 'Unlocked: changes here move it on the floor plan too.'),
        h('span', { class: 'spacer' }),
        h('button', {
          class: 'btn small-btn',
          type: 'button',
          onclick: () => {
            unlocked.delete(it.id);
            renderSheet();
          },
        }, 'Lock'),
      ),
      h('span', { class: 'small muted' }, 'Drag it side to side on the drawing, or type the numbers.'),
    );
  }
  function itemSheet(it: Item) {
    sheetItem = it;
    const boxes: HTMLElement[] = [];
    let plan: HTMLElement | null = null;
    let kinds: HTMLElement | null = null;
    let snap = false;
    if (isPoint(it)) {
      const info = pointInfo(it);
      boxes.push(numBox('℄ from left', 'place', () => it.position, (v) => (it.position = v)));
      if (info.place === 'wall') boxes.push(numBox('Height AFF', 'height', () => it.elevation ?? 0, (v) => (it.elevation = v)));
      else boxes.push(numBox('Out from the wall', 'out', () => it.depth, (v) => (it.depth = v)));
      snap = info.place === 'wall';
      // Centered on its tub or shower (owner, Dec 24: "we need a way to center the valve between the curb and wall"):
      // on an end wall, halfway between the back wall and the inside of the curb; on its own wall, between its ends.
      // What's in line with it (head, handheld, spout) moves with it.
      if (build && VALVE_SET.includes(kindOf(it))) {
        const fx = doc.items.find((x) => x.id === it.props.of) ?? valveZone(doc, wall)?.fixture;
        const end = fx && fx.wallId !== wall.id ? (['left', 'right'] as const).map((sd) => endSpan(doc, fx, sd)).find((e) => e?.wallId === wall.id) : null;
        const at = fx ? (fx.wallId === wall.id ? fx.position + fx.width / 2 : end?.at) : undefined;
        if (fx && at !== undefined) {
          const word =
            fx.wallId === wall.id
              ? `Center on the ${fx.type} (${f(at)})`
              : fx.type === 'shower' && fx.props.curb !== 'curbless'
                ? `Center between the curb and the wall (${f(at)})`
                : `Center on the ${fx.type}'s depth (${f(at)})`;
          kinds = h('button', {
            class: 'btn small-btn',
            type: 'button',
            onclick: () => {
              const was = it.position;
              for (const p of doc.items) if (p.id === it.id || (isPoint(p) && p.wallId === wall.id && VALVE_SET.includes(kindOf(p)) && Math.abs(p.position - was) < 0.5)) p.position = Math.round(at * 16) / 16;
              saver.schedule();
              refresh();
              renderSheet();
            },
          }, word);
        }
      }
      // An outlet, switch or light box can turn into one of the others.
      if (info.trade === 'electrical') {
        kinds = h(
          'div',
          { class: 'chips', role: 'group', 'aria-label': 'What it is' },
          (['outlet', 'switch', 'light'] as PointKind[]).map((k) =>
            h(
              'button',
              {
                type: 'button',
                class: 'chip',
                'aria-pressed': String(kindOf(it) === k),
                onclick: () => {
                  it.props.kind = k;
                  saver.schedule();
                  refresh();
                  renderSheet();
                },
              },
              POINTS[k].name,
            ),
          ),
        );
      }
    } else if (isAccessory(it)) {
      boxes.push(
        numBox('℄ from left', 'place', () => centerX(it), (v) => setCenterX(it, v)),
        numBox('Height (℄) AFF', 'height', () => aff(it), (v) => (it.elevation = v)),
        numBox('Length', null, () => it.width, (v) => {
          const cx = centerX(it);
          it.width = v;
          setCenterX(it, cx);
        }),
      );
      snap = true;
    } else {
      switch (it.type) {
        case 'door':
          boxes.push(numBox('Head AFF', 'head', () => doorHead(it), (v) => (it.height = v)));
          plan = fromPlan(`${f(doorSize(it))} door, jamb ${f(it.position)} from the left corner`);
          break;
        case 'window':
          boxes.push(
            numBox('Sill AFF', 'sill', () => windowSill(it), (v) => {
              const head = windowHead(it);
              it.elevation = v;
              it.height = Math.max(1, head - v);
            }),
            numBox('Head AFF', 'head', () => windowHead(it), (v) => (it.height = Math.max(1, v - windowSill(it)))),
            numBox('Opening height', 'head', () => windowHead(it) - windowSill(it), (v) => (it.height = v)),
          );
          plan = fromPlan(`${f(it.width)} wide, ${f(it.position)} from the left corner`);
          break;
        case 'vanity':
          boxes.push(numBox('Top AFF', null, () => it.height ?? EXISTING.vanityTop, (v) => (it.height = v)));
          plan = fromPlan(`${f(it.width)} wide, ${f(it.position)} from the left corner`);
          break;
        case 'tub':
          boxes.push(numBox('Rim AFF', null, () => it.height ?? EXISTING.tubRim, (v) => (it.height = v)));
          boxes.push(numBox('Tile up to AFF', null, () => tileTop(it, room.ceilingHeight), (v) => (it.props.exTileTop = v)));
          plan = fromPlan(`${f(it.width)} long, ${f(it.position)} from the left corner`);
          break;
        case 'shower':
          boxes.push(numBox('Tile up to AFF', null, () => tileTop(it, room.ceilingHeight), (v) => (it.props.exTileTop = v)));
          plan = fromPlan(`${f(it.width)} wide, ${f(it.position)} from the left corner`);
          break;
        case 'toilet':
          plan = fromPlan(`℄ ${f(toiletCenter(it))} from the left corner, ${f(roughIn(it))} rough-in`);
          break;
        case 'mirror':
        case 'medicine-cabinet':
          boxes.push(
            numBox('℄ from left', 'place', () => it.position + it.width / 2, (v) => (it.position = v - it.width / 2)),
            numBox('Width', 'size', () => it.width, (v) => {
              const cx = it.position + it.width / 2;
              it.width = v;
              it.position = cx - v / 2;
            }),
            numBox('Height', 'size', () => it.height ?? 30, (v) => (it.height = v)),
            numBox('Bottom AFF', 'bottom', () => it.elevation ?? 40, (v) => (it.elevation = v)),
          );
          break;
        default:
          plan = fromPlan(`${f(it.width)} wide, ${f(it.position)} from the left corner`);
      }
      // Unlocked (Dec 6): the place and width boxes instead of the lock.
      if (plan && (unlocked.has(it.id) || zoneMode) && !isDemo) plan = unlockedBoxes(it, boxes);
    }
    const snaps = snap
      ? h(
          'div',
          { class: 'snap-row', role: 'group', 'aria-label': 'Snap' },
          h('button', {
            type: 'button',
            onclick: () => {
              if (isAccessory(it)) setCenterX(it, L / 2);
              else it.position = Math.round((L / 2) * 16) / 16;
              accept(it, 'place');
              saver.schedule();
              refresh();
              renderSheet();
            },
          }, 'Center on wall'),
        )
      : null;
    const fixture = FIXTURES.includes(it.type);
    const del = isDemo
      ? h('p', { class: 'small', style: 'margin:0' }, it.status === 'remove' ? (isPoint(it) ? 'Capped in the demo.' : 'Comes out in the demo.') : 'Stays. In Build, tap it on the drawing to mark it coming out.')
      : fixture
      ? h('p', { class: 'small muted', style: 'margin:0' }, 'Fixtures come out in the Demo view.')
      : h(
          'div',
          { class: 'row' },
          h('button', {
            class: 'btn small-btn danger',
            type: 'button',
            onclick: () => {
              doc.items = doc.items.filter((x) => x.id !== it.id);
              toast(`${nameOf(it)} taken off this wall`);
              closeSheet();
              saver.schedule();
            },
          }, 'Delete'),
          h('span', { class: 'small muted' }, 'Not there after all. (Coming out in the remodel? Mark it in Demo.)'),
        );
    sheetShell(
      nameOf(it),
      itemIcon(it),
      h(
        'div',
        { class: 'stack' },
        kinds,
        // Owner, Dec 6: the plate is the box. Same item as the Electrical plan's point, so moving one moves the other.
        isPoint(it) && pointInfo(it).trade === 'electrical' && !keeps(it)
          ? h('p', { class: 'small muted', style: 'margin:0' }, 'The plate is the box: the same point as on the Electrical plan. Drag it, or type its center.')
          : null,
        boxes.length ? h('div', { class: 'form-grid num-grid' }, boxes) : null,
        snaps,
        plan,
        isPoint(it) ? pointDetailBox(it, () => saver.schedule()) : null,
        isDemo ? del : h('details', { class: 'more' }, h('summary', {}, 'More'), del),
      ),
    );
  }

  /** The add grid: what's on the wall now, all going in as existing. */
  function addGrid(): HTMLElement {
    // Existing: what's there now. Design: new things.
    const st = isDesign ? 'new' : 'existing';
    const tile = (label: string, svg: string, run: () => void) => {
      const b = h('button', { class: 'add-tile', type: 'button', onclick: run }, label);
      b.prepend(Object.assign(h('span', { 'aria-hidden': 'true' }), { innerHTML: svg }));
      return b;
    };
    const add = (make: () => Item) => () => {
      // Placed mid-wall at its usual height: those numbers are defaults until accepted (owner, Dec 5).
      const it = markDefaults(make());
      doc.items.push(it);
      // Show its trade, so it doesn't land hidden.
      if (isPoint(it) && !(isDevice(it) && mep.show === 'none') && !mepShows(mep.show, pointInfo(it).trade)) mep.set(pointInfo(it).trade);
      if (!isPoint(it) && mep.show !== 'none') mep.set('none');
      saver.schedule();
      openSheet(it.id);
    };
    const opening = (type: 'door' | 'window') => () => {
      const it = newPlanItem(type, wall.id, st);
      it.position = Math.max(0, Math.round((zoneMid() - it.width / 2) * 16) / 16);
      return it;
    };
    const wallHung = (type: 'mirror' | 'medicine-cabinet') => () => {
      const it = newPlanItem(type, wall.id, st);
      it.position = Math.max(0, Math.round((zoneMid() - it.width / 2) * 16) / 16);
      return it;
    };
    const wet = doc.items.some((i) => i.wallId === wall.id && (i.type === 'tub' || i.type === 'shower') && i.status !== 'new');
    const pt = (k: PointKind, at: number, hgt: number) => () => newPoint(k, wall.id, st, at, hgt);
    const ptIcon = (k: PointKind) => itemIcon(newPoint(k, wall.id, 'existing', 0, 0));
    const group = (t: string, tiles: HTMLElement[]) => [h('h3', { class: 'add-group' }, t), h('div', { class: 'add-grid' }, tiles)];
    // The vanity zone: the vanity's own pieces only (owner, Dec 22: "let's add vanity related items only ... bidet outlet
    // and storage cabinet don't need to be options in the detail"). Each turns its piece on (or switches its kind) and
    // opens its card; one already there just opens.
    if (valveMode) {
      // The valve wall: its valve set only. None placed yet: the usual spots go in first, then the one tapped opens.
      const vzn = valveZone(doc, wall);
      if (vzn) {
        const fx = vzn.fixture;
        const piece = (label: string, k: PointKind) =>
          tile(label, ptIcon(k), () => {
            if (vzn.typical) {
              doc.items.push(...defaultPoints(doc, fx, 'new').filter((p) => VALVE_SET.includes(kindOf(p))).map((p) => markDefaults(p)));
              saver.schedule();
            }
            const z2 = valveZone(doc, wall);
            const have = z2?.set.find((p) => kindOf(p) === k && doc.items.includes(p));
            if (have) return openSheet(have.id);
            const at = zoneMid() + (k === 'handheld' ? HANDHELD_OFFSET : 0);
            const hgt = k === 'valve' ? (fx.type === 'tub' ? TYPICAL.tubValve : TYPICAL.showerValve) : k === 'spout' ? (typeof fx.height === 'number' ? fx.height : 15) + TYPICAL.spoutOverRim : TYPICAL.head;
            add(() => newPoint(k, wall.id, 'new', at, hgt, fx.id))();
          });
        return h(
          'div',
          { class: 'stack' },
          ...group(fx.type === 'tub' ? 'Tub valve' : 'Shower valve', [piece('Valve', 'valve'), piece('Shower head', 'head'), piece('Handheld', 'handheld'), ...(fx.type === 'tub' ? [piece('Tub spout', 'spout')] : [])]),
          h('p', { class: 'small muted', style: 'margin:0' }, vzn.typical ? 'None placed yet: the first one you add puts the valve and head at their usual spots.' : 'One already there opens its card.'),
        );
      }
    }
    if (vz) {
      const piece = (label: string, ic: string, key: ObjKey, set: (D: VanityD) => void) =>
        tile(label, namedIcon(ic), () => {
          const D = zoneD();
          set(D);
          zoneChanged(D)(false);
          openSheet(`vo:${key}`);
        });
      return h(
        'div',
        { class: 'stack' },
        ...group('Vanity', [
          piece('Mirror', 'mirror', 'mirror', (D) => void (D.mir = 'mirror')),
          piece('Medicine cabinet', 'medicine-cabinet', 'mirror', (D) => void (D.mir = D.mir === 'rec' ? 'rec' : 'surf')),
          piece('Light bar', 'lightBar', 'light', (D) => void (D.lt = 'bar')),
          piece('Sconces', 'lightBar', 'sconce', (D) => void (D.lt = 'sconce')),
          piece('Vanity outlet', 'outlet', 'outlet', (D) => void (D.rec = D.rec && D.rec !== 'none' ? D.rec : 'R')),
          piece('Wall outlet', 'outlet', 'wallout', (D) => void (D.wo = 'yes')),
        ]),
      );
    }
    return h(
      'div',
      { class: 'stack' },
      ...group('Openings', [tile('Door', namedIcon('door'), add(opening('door'))), tile('Window', namedIcon('window'), add(opening('window')))]),
      ...group('Electrical', [
        tile('Outlet', namedIcon('outlet'), add(pt('outlet', zoneMid(), startOf('outlet')))),
        tile('Switch', namedIcon('switch'), add(pt('switch', zoneMid(), startOf('switch')))),
        tile('Light box', namedIcon('lightBar'), add(pt('light', zoneMid(), 80))),
      ]),
      ...group('Plumbing', [
        tile('Sink drain', ptIcon('sinkDrain'), add(pt('sinkDrain', zoneMid(), TYPICAL.sinkDrain))),
        tile('Hot', ptIcon('sinkHot'), add(pt('sinkHot', zoneMid() - TYPICAL.sinkSupplySide, TYPICAL.sinkSupply))),
        tile('Cold', ptIcon('sinkCold'), add(pt('sinkCold', zoneMid() + TYPICAL.sinkSupplySide, TYPICAL.sinkSupply))),
        tile('Toilet supply', ptIcon('toiletSupply'), add(pt('toiletSupply', zoneMid(), TYPICAL.toiletSupply))),
        tile('Valve', ptIcon('valve'), add(pt('valve', zoneMid(), wet && doc.items.some((i) => i.wallId === wall.id && i.type === 'tub') ? TYPICAL.tubValve : TYPICAL.showerValve))),
        tile('Shower head', ptIcon('head'), add(pt('head', zoneMid(), TYPICAL.head))),
      ]),
      ...group('On the wall', [
        tile('Mirror', namedIcon('mirror'), add(wallHung('mirror'))),
        tile('Med. cab.', namedIcon('medicine-cabinet'), add(wallHung('medicine-cabinet'))),
        ...ACCESSORY_KINDS.map((k) => tile(ACCESSORIES[k].name, namedIcon(k), add(() => newAccessory(k, wall.id, L, st)))),
      ]),
      h('p', { class: 'small muted', style: 'margin:0' }, `${isDesign ? 'They go in new, ' : 'New things go '}in the middle of the wall at their usual height; set the numbers. The vanity, toilet and tub go in on the floor plan and show here on their wall.`),
    );
  }

  function refresh() {
    const active = sheetKey && sheetKey !== 'add' ? sheetKey : null;
    // One frame for all four views: the wall lands in the same spot at the same size (design rule 1).
    const fr = isFraming ? drawWallFraming(doc, wall, room.ceilingHeight, true) : null;
    const zd = vz
      ? drawVanityZone(doc, wall, room.ceilingHeight, { tap: true, active: zoneActive(), mep: mep.show, dims, lines, plumbLines, defaults: true, mepTags: mep.tags }, heldZone)
      : valveMode
        ? drawValveZone(doc, wall, room.ceilingHeight, { tap: true, active, mep: mep.show, dims, lines, plumbLines, defaults: true, mepTags: mep.tags }, heldValve)
        : null;
    const d = fr ?? zd ?? drawExisting(doc, wall, room.ceilingHeight, isDemo ? { demo: true, tap: true, active, mep: small() ? 'none' : mep.show, dims: dims && !small(), lines, plumbLines, plates: true, mepTags: mep.tags } : { tap: true, active, mep: small() ? 'none' : mep.show, dims: dims && !small(), lines, plumbLines, defaults: true, mepTags: mep.tags, design: isDesign, tile: tileRun });
    const mepCls = !isFraming && mep.show !== 'none' ? ` mep-on${(mepTrades(mep.show) ?? []).map((x) => ` mep-${x}`).join('')}` : '';
    const guide = !drag?.moved ? '' : drag.vk && drag.D && drag.R ? vGuide(drag.D, drag.R, drag.vk, drag.way) : dragGuide(drag.it, drag.way, L, Math.max(room.ceilingHeight, 60));
    svgWrap.innerHTML = `<svg class="ex-svg${mepCls}${build ? ' marking' : ''}" viewBox="${d.vb}" role="img" aria-label="Wall ${number}, ${VIEW_WORD[view].toLowerCase()}">${d.svg}${guide}</svg>`;
    pz?.destroy();
    pz = null;
    const svgEl = svgWrap.querySelector('svg');
    if (svgEl) pz = panZoom(svgEl, { start: startView(svgEl, vb), onChange: (v) => (vb = v), oneFinger: () => !mt.on });
    // Measuring: the drawing black and white, Measure's marks on it.
    mt.redrawn();

    if (fr) return paintFraming(fr.todo);
    if (isDemo) return paintDemo();
    help.textContent = isDesign
      ? 'What stays from Existing, and what’s new. Build, then + to add a medicine cabinet, accessories, outlets.'
      : 'Tap anything for its numbers. Build, then + to add what’s on the wall.';
    const on = (isDesign ? designOn(doc, wall) : existingOn(doc, wall))
      .filter((i) => !(isPoint(i) && pointInfo(i).place === 'ceiling'))
      .sort((a, b) => a.position - b.position);
    nDefaults = on.reduce((n, it) => n + defaultCount(it), 0);
    const acceptWall = () => {
      for (const it of on) acceptAll(it);
      toast('Defaults accepted on this wall');
      saver.schedule();
      refresh();
      if (sheetKey) renderSheet();
    };
    listCard.replaceChildren(
      h('div', { class: 'row' }, h('h2', {}, isDesign ? 'On this wall in the design' : 'On this wall now'), h('span', { class: 'spacer' }), h('span', { class: 'small muted' }, on.length === 1 ? '1 thing' : `${on.length} things`)),
      ...(nDefaults
        ? [
            h(
              'div',
              { class: 'def-bar' },
              h('span', { class: 'def-ring', 'aria-hidden': 'true' }, icon(CHECK)),
              h('span', {}, `${nDefaults} default${nDefaults === 1 ? '' : 's'} to accept: put in as a guess, not measured. Tap ✓ in each sheet, or`),
              h('button', { type: 'button', class: 'btn small-btn', onclick: acceptWall }, 'Accept all on this wall'),
            ),
          ]
        : []),
      on.length
        ? h(
            'div',
            { class: 'ex-rows' },
            on.map((it) => {
              const [along, up] = placeOf(it);
              const row = h(
                'button',
                {
                  type: 'button',
                  class: 'ex-row',
                  onclick: () => {
                    // Outlets, switches and light boxes show with MEP off; other points need their trade on.
                    if (isPoint(it) && !(isDevice(it) && mep.show === 'none') && !mepShows(mep.show, pointInfo(it).trade)) mep.set(pointInfo(it).trade);
                    if (!isPoint(it) && mep.show !== 'none') mep.set('none');
                    openSheet(it.id);
                  },
                },
                h('span', { class: 'ex-row-ic', 'aria-hidden': 'true' }),
                h(
                  'span',
                  { class: 'ex-row-name' },
                  nameOf(it) + (it.status === 'remove' ? (isPoint(it) ? ' (cap)' : ' (comes out)') : isDesign ? (it.status === 'new' ? ' (new)' : ' (stays)') : ''),
                  defaultCount(it) ? h('span', { class: 'def-ring small', title: 'Has defaults to accept', 'aria-label': 'has defaults to accept' }, icon(CHECK)) : null,
                ),
                h('span', { class: 'ex-row-num' }, along),
                h('span', { class: 'ex-row-num' }, up),
              );
              (row.firstChild as HTMLElement).innerHTML = itemIcon(it);
              return row;
            }),
          )
        : h('p', { class: 'small muted', style: 'margin:0' }, isDesign ? 'Nothing on this wall yet. Tap Build, then + to add to it.' : 'Nothing on this wall yet. Tap Build, then + to add the outlets, switches and things on it. Fixtures go in on the floor plan.'),
      // A plain wall can still become a vanity or tile wall.
      ...(isDesign
        ? [h(
            'div',
            { class: 'row wrap' },
            h('button', {
              class: 'btn small-btn',
              type: 'button',
              onclick: () => {
                addVanity(doc, wall);
                saver.schedule();
                location.hash = href({ name: 'wall', jobId, wallId: wall.id, tab: 'zone' });
              },
            }, 'Put a vanity here'),
            h('a', { class: 'btn small-btn', href: href({ name: 'wall', jobId, wallId: wall.id, tab: 'tile' }) }, tileRun || wall.tileLayout ? 'Tile layout' : 'Tile this wall'),
          )]
        : []),
    );

    if (valveMode) return paintValveZone();
    if (zoneMode) return paintZone();
    const list = planChanges(doc).list.filter((x) => x.wallId === wall.id);
    changesCard.replaceChildren(
      h('h2', {}, 'Changes on this wall'),
      list.length
        ? h('ul', { class: 'checks' }, list.map((x) => h('li', {}, h('i', { class: `dot ${x.action === 'reuse' ? 'ok' : x.action === 'check' ? 'bad' : x.action === 'new' ? 'ans' : 'warn'}` }), h('span', {}, x.text))))
        : h('p', { class: 'small muted', style: 'margin:0' }, 'No new fixtures on this wall in the design yet.'),
    );
    const first = list[0];
    lineTo = null;
    if (nDefaults) {
      statusLine.replaceChildren(
        h('span', { class: 'def-ring', 'aria-hidden': 'true' }, icon(CHECK)),
        h('span', { class: 'cl-text' }, `${nDefaults} default${nDefaults === 1 ? '' : 's'} to accept`),
        ...(list.length ? [h('span', { class: 'cl-more' }, `${list.length} change${list.length === 1 ? '' : 's'}`)] : []),
        icon(ICONS.chevron),
      );
      return;
    }
    // "No changes from the design" only once there's a design (focus.md step 5); before that, what's on the wall.
    const designed = doc.items.some((i) => i.status === 'new');
    if (!first && !designed) {
      statusLine.replaceChildren(
        h('i', { class: 'dot' }),
        h('span', { class: 'cl-text' }, on.length ? `${on.length === 1 ? '1 thing' : `${on.length} things`} on this wall` : 'Nothing on this wall yet'),
        icon(ICONS.chevron),
      );
      lineTo = listCard;
      return;
    }
    statusLine.replaceChildren(
      h('i', { class: `dot ${first ? (first.action === 'reuse' ? 'ok' : first.action === 'check' ? 'bad' : first.action === 'new' ? 'ans' : 'warn') : 'ok'}` }),
      h('span', { class: 'cl-text' }, first ? first.text : 'No changes on this wall in the design'),
      ...(list.length > 1 ? [h('span', { class: 'cl-more' }, `+${list.length - 1} more`)] : []),
      icon(ICONS.chevron),
    );
  }

  /**
   * The vanity zone, under the drawing (step 3b, owner Dec 22): the vanity's checks with their quick fixes and the
   * floor plan's on the vanity and toilet, the rough-in schedule, all the vanity's settings and its setup questions.
   * The line under the drawing leads with the first open check.
   */
  function paintZone() {
    const D = zoneD();
    const R = solve(D);
    const ck = zoneChecks(doc, wall, D, R);
    const open = ck.filter(([lv]) => lv !== 'good' && lv !== 'ans');
    const fixBtn = ([label, fn]: Fix) =>
      h('button', {
        class: 'btn small-btn fix',
        type: 'button',
        onclick: () => {
          if (!build) return toast('Tap Edit to change it');
          const D1 = zoneD();
          fn(D1);
          writeVanity(doc, wall.id, D1);
          saver.schedule();
          refresh();
          if (sheetKey) renderSheet();
        },
      }, label);
    const rows = [...schedule(D, R), ...wallItemRows(wallItemsOn(doc, wall.id))];
    const copy = async () => {
      const text = [
        `VANITY WALL ROUGH-IN — ${doc.job.name}, wall ${number}`,
        `Wall ${f(R.Wd)}, ceiling ${f(R.H)}. From left = from the left end of the wall. AFF = above finished floor.`,
        '',
        ...rows.map((x) => `${x[0]}: ${x[1]}${x[2] ? ' · ' + x[2] + ' AFF' : ''}`),
        '',
        ...ck.filter((c) => c[0] !== 'good').map((c) => '! ' + c[1]),
      ].join('\n');
      try {
        await navigator.clipboard.writeText(text);
        toast('Rough-in schedule copied');
      } catch {
        toast('Could not copy on this device.', 'error');
      }
    };
    changesCard.replaceChildren(
      h('h2', {}, 'Vanity checks'),
      h(
        'ul',
        { class: 'checks zone-checks' },
        ck.map(([lv, text, fixes]) =>
          h('li', { class: lv === 'ans' ? 'answer' : '' }, h('i', { class: `dot ${lv === 'good' ? 'ok' : lv === 'ans' ? 'ans' : lv}` }), h('span', {}, text, fixes?.length && lv !== 'good' ? h('span', { class: 'fixes' }, fixes.map(fixBtn)) : null)),
        ),
      ),
      h('div', { class: 'row wrap' },
        h('button', { class: 'btn small-btn', type: 'button', onclick: () => openSheet('vsettings') }, 'All vanity settings'),
        h('button', { class: 'btn small-btn', type: 'button', onclick: () => { setupAt = 0; openSheet('setup'); } }, D.qdone === '1' ? 'Setup questions' : `Set up the vanity · ${setupSteps(D)} questions`),
      ),
      h('h2', {}, 'Rough-in schedule'),
      h('table', { class: 'schedule' }, h('thead', {}, h('tr', {}, h('th', {}, 'Item'), h('th', {}, 'From left'), h('th', {}, 'AFF'))), h('tbody', {}, rows.map((x) => h('tr', {}, x.map((c) => h('td', {}, c)))))),
      h('button', { class: 'btn small-btn', type: 'button', onclick: () => void copy() }, 'Copy the rough-in schedule'),
    );
    lineTo = changesCard;
    const first = open[0];
    if (!first && nDefaults) {
      lineTo = listCard;
      statusLine.replaceChildren(
        h('span', { class: 'def-ring', 'aria-hidden': 'true' }, icon(CHECK)),
        h('span', { class: 'cl-text' }, `${nDefaults} default${nDefaults === 1 ? '' : 's'} to accept`),
        icon(ICONS.chevron),
      );
      return;
    }
    statusLine.replaceChildren(
      h('i', { class: `dot ${first ? first[0] : 'ok'}` }),
      h('span', { class: 'cl-text' }, first ? String(first[1]) : 'All vanity checks pass'),
      ...(open.length > 1 ? [h('span', { class: 'cl-more' }, `+${open.length - 1} more`)] : []),
      icon(ICONS.chevron),
    );
  }

  /**
   * The valve wall, under the drawing (Dec 24, details-plan step 6): the valve set's rough-in, AFF, from the left
   * corner and off the valve's centerline, with Copy.
   */
  function paintValveZone() {
    const z = valveZone(doc, wall);
    if (!z) return;
    const valve = z.set.find((p) => kindOf(p) === 'valve');
    const order = ['valve', 'spout', 'handheld', 'head'];
    const set = [...z.set].sort((a, b) => order.indexOf(kindOf(a)) - order.indexOf(kindOf(b)));
    const off = (p: Item) => (!valve || p === valve ? '' : Math.abs(p.position - valve.position) < 1 / 32 ? 'in line' : `${f(Math.abs(p.position - valve.position))} ${p.position < valve.position ? 'left' : 'right'}`);
    const rows = set.map((p) => [VALVE_NAMES[kindOf(p)] ?? nameOf(p), f(p.position), f(p.elevation ?? 0), off(p)]);
    const what = z.fixture.type === 'tub' ? 'Tub' : 'Shower';
    const copy = async () => {
      const text = [
        `${what.toUpperCase()} VALVE ROUGH-IN — ${doc.job.name}, wall ${number}`,
        'From left = from the left corner of the wall. AFF = above finished floor.',
        ...(z.typical ? ['Not placed yet: the usual spots.'] : []),
        '',
        ...rows.map((x) => `${x[0]}: ${x[1]} from left · ${x[2]} AFF${x[3] ? ` · ${x[3]} of the valve` : ''}`),
      ].join('\n');
      try {
        await navigator.clipboard.writeText(text);
        toast('Rough-in copied');
      } catch {
        toast('Could not copy on this device.', 'error');
      }
    };
    changesCard.replaceChildren(
      h('h2', {}, `${what} valve rough-in`),
      ...(z.typical ? [h('p', { class: 'small muted', style: 'margin:0' }, 'Not placed yet: these are the usual spots. Tap Edit, then + to place them.')] : []),
      h('table', { class: 'schedule' }, h('thead', {}, h('tr', {}, h('th', {}, 'Item'), h('th', {}, 'From left'), h('th', {}, 'AFF'), h('th', {}, 'Off the valve'))), h('tbody', {}, rows.map((x) => h('tr', {}, x.map((c) => h('td', {}, c)))))),
      h('button', { class: 'btn small-btn', type: 'button', onclick: () => void copy() }, 'Copy the rough-in'),
    );
    lineTo = changesCard;
    statusLine.replaceChildren(
      h('i', { class: `dot ${z.typical ? 'warn' : 'ok'}` }),
      h('span', { class: 'cl-text' }, z.typical ? `${what} valve not placed yet: the usual spots shown` : `Valve ${f(valve?.elevation ?? 0)} AFF, ${f(valve?.position ?? 0)} from the left corner`),
      icon(ICONS.chevron),
    );
  }

  /** Demo, under the drawing: what comes out on this wall. */
  function paintDemo() {
    lineTo = null;
    listCard.hidden = true;
    nDefaults = 0;
    const out = doc.items.filter((i) => i.wallId === wall.id && i.status === 'remove');
    const rows: string[] = [];
    if (wall.demo === 'gut') rows.push('Gut the wall to the studs');
    if (wall.demo === 'remove') rows.push('The wall itself comes out');
    rows.push(...tileDemoLines(doc, wall, room.ceilingHeight));
    for (const it of out) rows.push(isPoint(it) ? `Cap the ${nameOf(it).toLowerCase()}` : `${nameOf(it)} comes out`);
    help.textContent = 'Build, then tap a fixture or box to mark it coming out; tap the tile to take out just the tiled part, to the studs; tap the wall itself for gut or comes out. Turn MEP on to cap points.';
    const wallWord = WALL_DEMO.find(([k]) => k === (wall.demo ?? ''))?.[1] ?? 'Stays';
    changesCard.replaceChildren(
      h('div', { class: 'row' }, h('h2', {}, 'Comes out on this wall'), h('span', { class: 'spacer' }), h('span', { class: 'small muted' }, `Wall ${number}: ${wallWord.toLowerCase()}`)),
      rows.length
        ? h('ul', { class: 'checks' }, rows.map((r) => h('li', {}, h('i', { class: 'dot bad' }), h('span', {}, r))))
        : h('p', { class: 'small muted', style: 'margin:0' }, 'Nothing marked on this wall yet.'),
    );
    statusLine.replaceChildren(
      h('i', { class: `dot ${rows.length ? 'bad' : 'ok'}` }),
      h('span', { class: 'cl-text' }, rows.length ? rows[0]! : 'Nothing comes out on this wall yet'),
      ...(rows.length > 1 ? [h('span', { class: 'cl-more' }, `+${rows.length - 1} more`)] : []),
      icon(ICONS.chevron),
    );
  }
  /** Framing, under the drawing: the framing to do. */
  function paintFraming(todo: string[]) {
    lineTo = null;
    listCard.hidden = true;
    nDefaults = 0;
    help.textContent = `16″ on center${wall.firstStud !== null ? ` from the first stud at ${f(wall.firstStud)}` : ' from the left corner'}. New framing in orange.`;
    changesCard.replaceChildren(
      h('h2', {}, 'Framing to do'),
      todo.length
        ? h('ul', { class: 'checks' }, todo.map((t) => h('li', {}, h('i', { class: 'dot ans' }), h('span', {}, t))))
        : h('p', { class: 'small muted', style: 'margin:0' }, 'No new openings or blocking on this wall.'),
      ...(wall.tileLayout ? [h('a', { class: 'btn small-btn', href: href({ name: 'wall', jobId, wallId: wall.id, tab: 'tile' }) }, 'Niche and furring framing: Tile, then Framing')] : []),
    );
    statusLine.replaceChildren(
      h('i', { class: `dot ${todo.length ? 'ans' : 'ok'}` }),
      h('span', { class: 'cl-text' }, todo[0] ?? 'No new framing on this wall'),
      ...(todo.length > 1 ? [h('span', { class: 'cl-more' }, `+${todo.length - 1} more`)] : []),
      icon(ICONS.chevron),
    );
  }

  function layoutPinned() {
    requestAnimationFrame(() => card.fit()); // the card's room, once the layout has settled
    minB.paint(build || landscape.matches, pinned);
    const topH = bar.offsetHeight;
    const rootStyle = document.documentElement.style;
    pinned.style.top = `${topH}px`;
    rootStyle.setProperty('--topbar-h', `${topH}px`);
    const kp = keypadHeight();
    rootStyle.scrollPaddingBottom = kp ? `${kp + 8}px` : '';
    if (landscape.matches) {
      pp.layout(); // sideways: no panel; side by side as before (owner, Dec 17)
      svgWrap.style.height = '';
      rootStyle.setProperty('--keypad-left', `${Math.round(side.getBoundingClientRect().left - 8)}px`);
      rootStyle.setProperty('--side-left', `${Math.round(side.getBoundingClientRect().left)}px`);
      rootStyle.scrollPaddingTop = `${topH + 8}px`;
      return;
    }
    rootStyle.removeProperty('--keypad-left');
    if (!kp && pp.layout()) return;
    let h0 = small() ? smallHeight() : window.innerHeight * (build ? (size === 'large' ? 0.72 : 0.62) : size === 'large' ? 0.6 : 0.45);
    if (kp) h0 = Math.min(h0, window.innerHeight - topH - kp - 52 - 150);
    svgWrap.style.height = `${Math.round(Math.max(small() ? 100 : 140, h0))}px`;
    rootStyle.scrollPaddingTop = `${topH + pinned.offsetHeight + 8}px`;
  }
  const offKeypad = onKeypadChange(() => {
    layoutPinned();
    sheet.style.setProperty('--kb', `${keypadHeight()}px`);
    const a = document.activeElement;
    if (a instanceof HTMLElement && keypadHeight()) a.scrollIntoView({ block: 'nearest' });
  });
  window.addEventListener('resize', layoutPinned);
  landscape.addEventListener('change', layoutPinned);
  landscape.addEventListener('change', onTurn);
  window.addEventListener(
    'hashchange',
    () => {
      offKeypad();
      pz?.destroy();
      document.documentElement.classList.remove('build-mode', 'detail-locked', 'sheet-open', 'sheet-adding');
      window.removeEventListener('resize', layoutPinned);
      landscape.removeEventListener('change', layoutPinned);
      landscape.removeEventListener('change', onTurn);
      const s = document.documentElement.style;
      s.removeProperty('--keypad-left');
      s.scrollPaddingTop = '';
      s.scrollPaddingBottom = '';
    },
    { once: true },
  );

  main.replaceChildren(layout, sheet, bbar.el);
  paintSize();
  paintDims();
  // Came from another view's Build through the view header: keep building (Framing has no Build).
  build = c.startBuild && !isFraming;
  paintBuild();
  hist.reset();
  // Messages in the top row while building (design rule 13).
  row.takeMessages();
  // A vanity not set up yet: its questions open over the zone (they were the vanity builder's first screen).
  if (vz && readVanity(doc, wall.id).qdone !== '1') openSheet('setup');
}
