/**
 * The wall screen's Vanity tab: the old Vanity Wall Solver rebuilt on the
 * shared job record: setup questions, then the elevation (or presentation)
 * drawing, checks with quick fixes and undo, and the rough-in schedule.
 */
import { onLeaveBuild } from '../lib/buildHistory';
import { smallHeight, wallMinButton, wallSmall } from './wallMin';
import { accept, markDefaults, type DefaultKey } from '../data/defaults';
import type { Item } from '../data/model';
import { h, icon, ICONS, toast, doneButton } from '../lib/dom';
import { buildCard, buildRow, type ToolRow } from './buildRow';
import { noteSaves, undoStack } from '../lib/undo';
import { mirrorLine, pullPanel } from './pullPanel';
import { buildBar, colBtn, mepShows, mepTool, mirrorBtn, moreMenu, rail, undoTools } from './buildRail';
import { fitOn, setFit, startView } from './wallFit';
import { itemIcon, namedIcon, VIEW_ICONS } from '../plan/icons';
import { POINT_STATUS, isPoint, pointInfo } from '../plan/points';
import { pointDetailBox } from './pointDetails';
import { formatInches, parseInches } from '../lib/inches';
import { keypadAttrs, keypadHeight, onKeypadChange } from '../lib/keypad';
import { href } from '../router';
import { addVanity, keepVanityOutlet, readVanity, vanityItemOf, vanityOutletPoint, writeVanity, type VanityOutletKey } from '../vanity/bind';
import { drawElevation, type ElevationView } from '../vanity/draw';
import { OBJECTS, hitTest, objTrade, type ObjKey } from '../vanity/objects';
import { canRelink, isVKey, linkedTo, relink, unlink, vDragTo, vDragWay, vGrip, vGuide, vReadout, type VKey } from '../vanity/drag';
import { dragGuide, dragReadout, dragTo, dragWay, grip, lockAxis, type DragWay, type Grip } from '../plan/wallDrag';
import { bubblesSvg, notesOf } from '../drawings/notes';
import { panZoom, type PanZoom, type ViewBox } from '../lib/panzoom';
import { ACCESSORIES, ACCESSORY_KINDS, aff, centerX, defaultBadges, drawWallItems, isDevice, extent, isAccessory, midway, newAccessory, newWallPoint, refsFor, setCenterX, wallItemName, wallItemRows, wallItemsOn, wallPts, type Ref } from '../vanity/wallItems';
import { FIELDS, HAS, PRESETS, READ_ONLY, SECTIONS, STEPS, optsOf, txt, type ChoiceField, type Field, type NumField, type VanityD } from '../vanity/settings';
import { checks, schedule, solve, vOf, type Fix, type VanityCheck, type VanityResult } from '../vanity/solve';
import { bulkheadsOn, vanityBulkheadChecks } from '../plan/bulkheads';
import { bulkheadLayer, wetTileSvg, wetFixturesSvg } from '../plan/elevation';
import { elevationTargets, elevationWords } from '../plan/measure';
import { measureTool } from './measureTool';
import { tileBuilderOn } from '../settings/tileBuilder';
import { boxHead, defaultChip } from './defaultMark';
import type { WallCtx } from './wallScreen';

const LOCK = 'M7 11V8a5 5 0 0 1 10 0v3M5 11h14v10H5z';
const UNLOCK = 'M7 11V8a5 5 0 0 1 9.5-2M5 11h14v10H5z';
/** What the sheet shows: a piece of the vanity wall, an added item, or the add grid. */
type SheetKey = ObjKey | 'add' | `item:${string}`;
const fmtN = (v: number) => formatInches(v, { mark: false });
const landscape = matchMedia('(orientation: landscape) and (min-width: 600px)');

export function renderVanityTab(c: WallCtx): void {
  const { doc, wall, number, jobId, bar, saver, store } = c;
  const main = c.body;
  const wallId = wall.id;
  let D: VanityD = readVanity(doc, wallId);
  let undoD: VanityD | null = null;
  let view = 'elev' as ElevationView;
  let qi = 0;
  // Build mode (owner, Dec 1): no job bar or tabs, a bigger drawing, tap things on it to change them.
  let build = false;
  let elevPz: PanZoom | null = null;
  let elevVb: ViewBox | null = null;
  let lastR: VanityResult | null = null;
  let sheetObj: SheetKey | null = null;
  /** Fields shared with the floor plan, unlocked in a sheet: they stay unlocked (to drag) until Lock. */
  const unlocked = new Set<string>();
  /** The two things last picked to center each item between. */
  const centerPicks = new Map<string, [string, string]>();
  const open = new Map<number, boolean>(SECTIONS.map((s, i) => [i, !!s.open]));

  const save = () => {
    writeVanity(doc, wallId, D);
    saver.schedule();
  };

  /* ---------- no vanity yet ---------- */
  if (!vanityItemOf(doc, wallId)) {
    main.append(
      h(
        'section',
        { class: 'card stack' },
        h('h2', {}, 'Vanity'),
        h('p', {}, `Wall ${number} is ${formatInches(wall.length)} long and has no vanity yet.`),
        h('p', { class: 'small muted' }, 'Adding one puts a vanity on this wall in the floor plan too, centered to start.'),
        h(
          'button',
          {
            class: 'btn primary',
            type: 'button',
            onclick: async () => {
              addVanity(doc, wall);
              await store.save(doc);
              void c.rerender();
            },
          },
          'Add a vanity to this wall',
        ),
      ),
    );
    return;
  }

  /* ---------- fields ---------- */
  function chips(f: { id: string; label: string }, options: [string, string][], current: string, onPick: (v: string) => void) {
    return h(
      'div',
      { class: 'chips', role: 'radiogroup', 'aria-label': f.label },
      options.map(([k, l]) => h('button', { type: 'button', role: 'radio', 'aria-checked': String(k === current), onclick: () => onPick(k) }, l)),
    );
  }

  function fieldEl(f: Field): HTMLElement | null {
    if (f.show && !f.show(D)) return null;
    if (f.t === 'snap') {
      const snap = (where: 'L' | 'R' | 'A') => () => {
        const w = vOf(D, 'cabw');
        D.cabx = where === 'L' ? '0' : where === 'R' ? formatInches(Math.max(0, vOf(D, 'wall') - w), { mark: false }) : '';
        undoD = null;
        changed(true);
      };
      return h(
        'div',
        { class: 'field wide' },
        h('span', {}, f.label),
        h(
          'div',
          { class: 'chips' },
          h('button', { type: 'button', onclick: snap('L') }, 'Tight to left wall'),
          h('button', { type: 'button', onclick: snap('R') }, 'Tight to right wall'),
          h('button', { type: 'button', onclick: snap('A') }, '15″ past the toilet'),
        ),
      );
    }
    if (f.t === 'has') {
      return h(
        'div',
        { class: 'field wide' },
        h('span', {}, f.label),
        h(
          'div',
          { class: 'chips', role: 'group', 'aria-label': f.label },
          h('button', { type: 'button', 'aria-pressed': 'true', disabled: true }, 'Vanity or sink'),
          h('button', { type: 'button', 'aria-pressed': String(D.wc !== 'none'), disabled: true, title: 'Add or remove the toilet in the floor plan' }, D.wc !== 'none' ? 'Toilet (from floor plan)' : 'No toilet in the floor plan'),
          // The bidet outlet only with a toilet on this wall (owner, Dec 13).
          HAS.filter(([k]) => k !== 'bid' || D.wc !== 'none').map(([k, l, on, set]) =>
            h(
              'button',
              {
                type: 'button',
                'aria-pressed': String(on(D)),
                onclick: () => {
                  set(D, !on(D));
                  undoD = null;
                  changed(true);
                },
                'data-has': k,
              },
              l,
            ),
          ),
        ),
      );
    }
    return valueField(f as NumField | ChoiceField);
  }

  function valueField(f: NumField | ChoiceField): HTMLElement {
    const label = txt(f.label, D);
    const hint = txt(f.hint, D);
    if (f.t === 'num') {
      if ((READ_ONLY.has(f.id) || (D._plan ?? '').split(',').includes(f.id)) && !unlocked.has(f.id)) {
        return h(
          'div',
          { class: 'field' },
          h('span', {}, label),
          h('div', { class: 'readonly' }, formatInches(vOf(D, f.id))),
          h('small', { class: 'muted' }, h('a', { href: href({ name: 'plan', jobId }) }, 'Change it in the floor plan')),
        );
      }
      const input = h('input', { type: 'text', autocomplete: 'off', value: D[f.id] ?? '', ...keypadAttrs({ nudge: true }) });
      input.addEventListener('input', () => {
        D[f.id] = input.value;
        undoD = null;
        input.setAttribute('aria-invalid', String(input.value.trim() !== '' && parseInches(input.value) === null));
        changed(false);
      });
      return h('label', { class: 'field' }, h('span', {}, label), input, hint ? h('small', { class: 'muted' }, hint) : null);
    }
    return h(
      'div',
      { class: 'field wide' },
      h('span', {}, label),
      chips({ id: f.id, label }, optsOf(f.opts, D), D[f.id] ?? '', (k) => {
        D[f.id] = k;
        if (f.id === 'preset' && PRESETS[k]) Object.assign(D, PRESETS[k]);
        // Switching the light to its box height starts from where the box is now.
        if (f.id === 'lset' && k === 'aff' && !D.laff) {
          const box = solve(D).lights[0]?.box;
          if (box !== undefined) D.laff = formatInches(Math.round(box * 16) / 16, { mark: false });
        }
        undoD = null;
        changed(true);
      }),
      hint ? h('small', { class: 'muted' }, hint) : null,
    );
  }

  /* ---------- setup questions ---------- */
  const visSteps = () => STEPS.filter((st) => !st.show || st.show(D));
  function renderWizard() {
    const vs = visSteps();
    qi = Math.max(0, Math.min(qi, vs.length - 1));
    const st = vs[qi]!;
    const last = qi === vs.length - 1;
    const go = (to: 'back' | 'next' | 'done') => () => {
      if (to === 'back') qi = Math.max(0, qi - 1);
      else if (to === 'next') qi++;
      else D.qdone = '1';
      save();
      render();
    };
    // Under the live drawing (owner, Dec 13): each answer shows on the wall as it's given.
    const kids: (HTMLElement | null)[] = [
        h('p', { class: 'small muted', style: 'margin:0' }, `Vanity setup · step ${qi + 1} of ${vs.length}`),
        h('h2', {}, st.t),
        st.p ? h('p', { class: 'muted', style: 'margin:0' }, txt(st.p, D)) : null,
        h('div', { class: 'form-grid' }, st.f.filter((id) => !st.when?.[id] || st.when[id]!(D)).map((id) => fieldEl(FIELDS[id]!)).filter((x): x is HTMLElement => !!x)),
        h(
          'div',
          { class: 'row' },
          h('button', { class: 'btn', type: 'button', disabled: qi === 0, onclick: go('back') }, 'Back'),
          h('span', { class: 'spacer' }),
          h('button', { class: 'btn primary', type: 'button', onclick: go(last ? 'done' : 'next') }, last ? 'Finish setup' : 'Next'),
        ),
        last ? null : h('button', { class: 'btn', type: 'button', onclick: go('done') }, 'Skip the rest'),
    ];
    wizardCard.replaceChildren(...kids.filter((x): x is HTMLElement => !!x));
  }
  const wizardCard = h('section', { class: 'card stack wizard-card build-hide' });

  /* ---------- results ---------- */
  const tabs = h('div', { class: 'tabs', role: 'tablist', 'aria-label': 'Drawing' });
  const svgWrap = h('div', { class: 'plan-svg vanity-svg' });
  const dragRead = h('div', { class: 'drag-read', hidden: true, 'aria-live': 'polite' });
  const buildBtn = h('button', { type: 'button', class: 'tool-btn' });
  const buildBadge = h('div', { class: 'build-view', 'aria-hidden': 'true' }, 'Vanity wall');
  // Undo and Redo in Build, the same as the floor plan's (Dec 4: one Build across screens).
  const hist = undoStack(doc, { onChange: () => paintUndo() });
  noteSaves(saver, hist);
  const doUndo = (redo: boolean) => {
    if (!(redo ? hist.redo() : hist.undo())) {
      toast(redo ? 'Nothing to redo' : 'Nothing to undo');
      return;
    }
    D = readVanity(doc, wallId);
    saver.schedule();
    refresh();
    renderForm();
    // The card stays open on what it shows (design rule 13); it closes if the thing is gone.
    if (sheetObj) renderSheet();
    toast(redo ? 'Redone' : 'Undone');
  };
  const ut = undoTools(hist, (redo) => doUndo(redo));
  function paintUndo() {
    ut.paint(build);
  }
  // The drawing bigger or back in portrait; in landscape Size zooms to the wall (owner, Dec 6; wallFit.ts).
  let size: 'half' | 'large' = 'half';
  const sizeBtn = h('button', { class: 'icon-btn size-btn', type: 'button', onclick: () => (landscape.matches ? toggleFit() : setSize(size === 'half' ? 'large' : 'half')) });
  function toggleFit() {
    setFit(!fitOn());
    elevVb = null;
    paintSize();
    refresh();
  }
  const onTurn = () => {
    elevVb = null;
    paintSize();
    refresh();
  };
  function setSize(v: 'half' | 'large') {
    size = v;
    paintSize();
    layoutPinned();
  }
  // Landscape Build, the same as the floor plan's (owner, Dec 4: "identical in its function and appearance"):
  // the view as a header above Checks, the tool column at the far right, + at its bottom.
  const colSize = colBtn(ICONS.expand, 'Size', () => sizeBtn.click());
  const colExit = colBtn(ICONS.eye, 'Exit', () => buildBtn.click());
  colExit.b.classList.add('col-exit');
  // MEP, the same button as the floor plan's and set the same (owner, Dec 5: "behave identical to the plan MEP mode").
  const mep = mepTool(jobId, () => {
    elevVb = null;
    refresh();
  }, 'elevation');
  // Dims (owner, Dec 5): the string along the floor and the heights up the left, off until turned on;
  // Lines: the dashed lines from the heights over to each thing, on with Dims unless turned off.
  const flag = (key: string, dflt: boolean) => {
    try {
      const v = localStorage.getItem(key);
      return v === null ? dflt : v === 'on';
    } catch {
      return dflt;
    }
  };
  const keep = (key: string, on: boolean) => {
    try {
      localStorage.setItem(key, on ? 'on' : 'off');
    } catch {
      /* fine without */
    }
  };
  let dims = flag(`elevDims:${jobId}`, false);
  let lines = flag(`elevLines:${jobId}`, true);
  const toggleDims = () => {
    dims = !dims;
    keep(`elevDims:${jobId}`, dims);
    elevVb = null;
    paintToggles();
    refresh();
  };
  const toggleLines = () => {
    lines = !lines;
    keep(`elevLines:${jobId}`, lines);
    paintToggles();
    refresh();
  };
  const dimsBtn = h('button', { type: 'button', class: 'tool-btn', onclick: toggleDims }, h('span', { class: 'tb-icon' }, icon(ICONS.tape)), h('span', { class: 'tb-word' }, 'Dims'));
  const linesBtn = h('button', { type: 'button', class: 'tool-btn', onclick: toggleLines }, h('span', { class: 'tb-icon' }, icon(ICONS.leaders)), h('span', { class: 'tb-word' }, 'Lines'));
  const colDims = colBtn(ICONS.tape, 'Dims', toggleDims);
  const colLines = colBtn(ICONS.leaders, 'Lines', toggleLines);
  /** Portrait Build: the badge shows just its icon when the tool row would run into it. */
  function fitBadge() {
    requestAnimationFrame(() => {
      buildBadge.classList.remove('tight');
      const first = [...tools.children].find((e) => (e as HTMLElement).offsetParent) as HTMLElement | undefined;
      if (first && buildBadge.offsetParent && buildBadge.getBoundingClientRect().right > first.getBoundingClientRect().left - 4) buildBadge.classList.add('tight');
    });
  }
  function paintToggles() {
    for (const b of [dimsBtn, colDims.b]) {
      b.setAttribute('aria-pressed', String(dims));
      b.setAttribute('aria-label', dims ? 'Hide dimensions' : 'Show dimensions');
    }
    for (const b of [linesBtn, colLines.b]) {
      b.setAttribute('aria-pressed', String(lines));
      b.setAttribute('aria-label', lines ? 'Hide the dashed lines to the heights' : 'Show dashed lines to the heights');
    }
    // Lines only mean something with Dims on; MEP only on the elevation (the presentation has no rough-in).
    linesBtn.hidden = colLines.b.hidden = !dims;
    mep.row.hidden = mep.col.b.hidden = view === 'pres';
    fitBadge();
  }
  // Lines (dashed to the heights) in More (owner, Dec 15: now-and-then tools there).
  const more = moreMenu(() => [
    { label: lines ? 'Lines: hide them' : 'Lines: show them', current: lines, run: () => toggleLines() },
    // Measure (owner, Dec 20), as the floor plan's.
    { label: mt.on ? 'Stop measuring' : 'Measure', current: mt.on, run: () => mt.set(!mt.on) },
  ]);
  const sideRail = rail([colExit.b, ut.colUndo.b, ut.colRedo.b, colDims.b, mep.col.b, more.col.b, colSize.b], { label: 'Add to this wall', run: () => openSheet('add') });
  // Upright Build: the bar along the bottom (owner, Dec 15), by the thumb.
  const bbar = buildBar([ut.barUndo, ut.barRedo, mirrorBtn(dimsBtn, 'Dims'), mep.bar, more.bar], { label: 'Add to this wall', run: () => openSheet('add') });
  // The wall's four views in landscape Build's header, as the floor plan's (design rule 3).
  const vh = c.viewHead;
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
  // Into the tile builder from the drawing (owner, Dec 5: the Vanity / Tile switch confused more than it helped).
  const tileLink = h('a', { class: 'tool-btn tile-link', href: href({ name: 'wall', jobId, wallId: wall.id, tab: 'tile' }), 'aria-label': 'Tile layout for this wall' }, h('span', { class: 'tb-word' }, 'Tile'));
  // The tile builder only when it's switched on (Settings → Tile builder (preview), Dec 18).
  tileLink.hidden = !tileBuilderOn();
  // Minimize, as the floor plan's (owner, Dec 10); while small, no MEP, Dims or Lines.
  const small = () => !build && !landscape.matches && wallSmall();
  const minB = wallMinButton(() => {
    layoutPinned();
    refresh();
  });
  for (const b of [mep.row, dimsBtn, linesBtn]) b.classList.add('min-hide');
  // Measure on the wall (owner, Dec 20: "yes let's do 1 and 2"), after Dims as on the floor plan.
  const measureBtn = h('button', { type: 'button', class: 'tool-btn measure-tool min-hide', 'aria-pressed': 'false', 'aria-label': 'Measure: touch two spots', onclick: () => mt.set(!mt.on) }, h('span', { class: 'tb-icon' }, icon(ICONS.measure)), h('span', { class: 'tb-word' }, 'Measure'));
  const tools = h('div', { class: 'plan-tools' }, ut.rowUndo, mep.row, dimsBtn, measureBtn, linesBtn, buildBtn, tileLink, sizeBtn);
  paintToggles();
  // + on the drawing opens the add grid, like the floor plan's (owner, Dec 1: "we should also be able to add objects like in plan").
  const addFab = h('button', { class: 'add-fab', type: 'button', 'aria-label': 'Add to this wall', onclick: () => openSheet('add') }, icon(ICONS.plus));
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
  const cardEl = h('section', { class: 'card plan-card vanity-card has-head' }, h('div', { class: 'plan-head' }, buildBadge, tools, row.el), svgWrap, dragRead, addFab, minB.el);
  const pinned = h('div', { class: 'pinned' }, h('div', { class: 'pin-bar', hidden: true }, tabs), cardEl);
  // Under the drawing, the checks in one line (owner, Dec 5: "the checks are also helpful at a glance on that screen,
  // though not easy to notice without some scrolling"). Tap it to go to the Checks card.
  const tapHint = h('button', { type: 'button', class: 'check-line build-hide', onclick: () => showChecks() });
  const sheet = h('section', { class: 'edit-sheet vanity-sheet', hidden: true, 'aria-label': 'Edit' });
  const card = buildCard({ row, sheet, svgWrap, card: cardEl, build: () => build, landscape, undo: () => doUndo(false) });
  /** What's drawn on the vanity wall, as boxes ([left, right, bottom, top], AFF) for Measure to snap to. */
  function vanityBoxes(): [number, number, number, number][] {
    const R = lastR;
    if (!R) return [];
    const out: [number, number, number, number][] = [[R.x0, R.x1, 0, R.counter]];
    for (const m of R.mirs) out.push([m.x, m.x + m.w, m.b, m.t]);
    for (const l of [...R.lights, ...R.sconces]) out.push([l.x, l.x + l.w, l.b, l.b + l.h]);
    if (R.tc !== null && R.wc) out.push([R.tc - 10, R.tc + 10, 0, vOf(D, 'wct')]);
    if (R.cab) out.push([R.cab.x, R.cab.x + R.cab.w, R.cab.b, R.cab.t]);
    for (const it of wallItems()) out.push(extent(it));
    return out;
  }
  /** Measure, the shared one (design rule 13): the wall's floor, ceiling and ends, and what's drawn on it. */
  const mt = measureTool({
    svgWrap,
    row,
    headShows: () => getComputedStyle(cardEl.querySelector('.plan-head')!).display !== 'none',
    targets: () => elevationTargets(lastR?.Wd ?? 0, lastR?.H ?? 0, vanityBoxes()),
    axes: () => ({ U: { x: 1, y: 0 }, V: { x: 0, y: 1 } }),
    fs: () => Math.max(lastR?.Wd ?? 0, lastR?.H ?? 0) / 26,
    aimWords: (q) => elevationWords(lastR?.Wd ?? 0, lastR?.H ?? 0, q, (n) => formatInches(n)),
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

  function paintBuild() {
    // Going in or out of Build starts Measure clean, as on the floor plan.
    if (mt.on) mt.set(false);
    document.documentElement.classList.toggle('build-mode', build);
    fitBadge();
    // Build is building; the rest is viewing (Dec 3): + only in Build, and the drawing pans and zooms when viewing.
    addFab.hidden = !build;
    sideRail.add.hidden = !build;
    if (bbar.add) bbar.add.hidden = !build;
    paintUndo();
    elevVb = null;
    if (lastR) refresh();
    // Leaving Build closes the card (design rule 13).
    if (!build) closeSheet();
    else if (sheetObj) renderSheet();
    buildBtn.textContent = build ? 'Exit' : 'Build';
    buildBtn.setAttribute('aria-label', build ? 'Exit build mode' : 'Build mode: hide the job bar and tabs for a bigger drawing');
    layoutPinned();
  }
  buildBtn.addEventListener('click', () => {
    build = !build;
    paintBuild();
  });
  onLeaveBuild(() => { build = false; paintBuild(); }); // the phone's swipe back leaves Build (owner, Dec 12)

  const wallItems = () => wallItemsOn(doc, wallId);
  const itemById = (id: string) => doc.items.find((i) => i.id === id) ?? null;

  /** The floor-plan fields of a thing on this wall: locked until unlocked in its sheet (the drain and light box only when measured there). */
  function lockedKeys(key: ObjKey): string[] {
    const plan = (D._plan ?? '').split(',');
    return OBJECTS[key].locked.filter((k) => !['exdx', 'lbx', 'lbh'].includes(k) || plan.includes(k));
  }
  const isUnlocked = (key: ObjKey) => lockedKeys(key).every((k) => unlocked.has(k));

  /** Which part a drag grabs: the sink's rough-in is the drain or the supplies, whichever is nearer the finger. */
  function dragKey(key: ObjKey, e: PointerEvent, R: VanityResult): VKey | null {
    // The toilet's supply (Plumbing on) isn't the toilet: it moves with it.
    if (key === 'toilet' && mep.show !== 'none') return null;
    const p = toWall(e);
    if (!p) return null;
    // Sconces: the one grabbed, left or right of the mirror; either moves both.
    if (key === 'sconce') return R.sconces.length === 2 && p.x < (R.sconces[0]!.c + R.sconces[1]!.c) / 2 ? 'sconceL' : 'sconce';
    if (key !== 'plumb') return isVKey(key) ? key : null;
    const a = R.H - p.y;
    return Math.abs(a - vOf(D, 'drain')) <= Math.abs(a - vOf(D, 'sup')) ? 'drain' : 'supply';
  }

  /** What's under a finger: an added thing first (small, on top), then the vanity wall's own. */
  function whatsAt(clientX: number, clientY: number): { item: Item } | { key: ObjKey } | null {
    const svg = svgWrap.querySelector('svg');
    const m = svg?.getScreenCTM();
    if (!svg || !m || !lastR) return null;
    const p = new DOMPoint(clientX, clientY).matrixTransform(m.inverse());
    const x = p.x;
    const a = lastR.H - p.y;
    // MEP (Dec 5, as the floor plan's): off, the rough-in isn't shown or tapped; with a trade on, only its points are.
    const on = view === 'pres' ? 'all' : mep.show;
    const tappable = (t: ReturnType<typeof objTrade>) => (on === 'none' ? !t : on === 'all' || t === on);
    const it = wallItems().find((w) => {
      if (!tappable(isPoint(w) ? pointInfo(w).trade : null)) return false;
      const [x0, x1, b, t] = extent(w);
      return x >= x0 - 2 && x <= x1 + 2 && a >= b - 2 && a <= t + 2;
    });
    if (it) return { item: it };
    const hit = hitTest(D, lastR, x, a, 2.5, on === 'all' ? undefined : on);
    return hit ? { key: hit } : null;
  }

  // Drag in Build (owner, Dec 6), as the other wall views: touch and slide, one direction per drag. Caught before the
  // drawing's own pinch and pan, on the wrapper, so the drawing can redraw under the finger. Linked things (the mirror
  // on the sink, the light on the mirror, ...) need Unlink in their sheet first.
  const SLOP = 8;
  type Drag = { item: Item | null; key: VKey | null; way: DragWay; from: Grip; R0: VanityResult; p0: DOMPoint; x: number; y: number; id: number; moved: boolean };
  let drag: Drag | null = null;
  let swallowUntil = 0;
  const toWall = (e: PointerEvent) => {
    const m = svgWrap.querySelector('svg')?.getScreenCTM();
    return m ? new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse()) : null;
  };
  const readout = (d: Drag) => (d.item ? dragReadout(d.item, d.way) : lastR && d.key ? vReadout(D, lastR, d.key, d.way) : '');
  svgWrap.addEventListener(
    'pointerdown',
    (e) => {
      if (!build || drag || !lastR || mt.on) return;
      const at = whatsAt(e.clientX, e.clientY);
      if (!at) return;
      const R0 = lastR;
      let d: Pick<Drag, 'item' | 'key' | 'way' | 'from'> | null = null;
      if ('item' in at) d = { item: at.item, key: null, way: dragWay(at.item, false), from: grip(at.item) };
      else {
        const k = dragKey(at.key, e, R0);
        const way = k ? vDragWay(D, R0, k, isUnlocked(at.key)) : null;
        if (k && way) d = { item: null, key: k, way, from: vGrip(D, R0, k) };
      }
      const p0 = d?.way && toWall(e);
      if (!d || !d.way || !p0) return;
      e.stopPropagation();
      e.preventDefault();
      svgWrap.setPointerCapture(e.pointerId);
      drag = { ...d, R0, p0, x: e.clientX, y: e.clientY, id: e.pointerId, moved: false };
    },
    { capture: true },
  );
  svgWrap.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < SLOP) return;
    const p = toWall(e);
    if (!p) return;
    if (!drag.moved) {
      drag.moved = true;
      drag.way = lockAxis(drag.way, e.clientX - drag.x, e.clientY - drag.y);
      undoD = null;
      if (!drag.way) dragDone();
    }
    // Dragged the way it doesn't go: it stays put for this drag.
    if (!drag.way) return;
    // SVG y runs down; AFF runs up.
    const dx = p.x - drag.p0.x;
    const dy = drag.p0.y - p.y;
    const moved = drag.item ? dragTo(drag.item, drag.from, dx, dy, drag.R0.Wd, drag.R0.H, drag.way) : drag.key ? vDragTo(D, drag.R0, drag.key, drag.from, dx, dy, drag.way) : false;
    if (moved || !svgWrap.querySelector('.drag-guide')) refresh();
    dragText(readout(drag));
    for (const input of sheet.querySelectorAll<HTMLInputElement>('input[data-sync]')) input.dispatchEvent(new Event('sync'));
  });
  const endDrag = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag;
    drag = null;
    dragDone();
    if (!d.moved) return;
    swallowUntil = Date.now() + 400;
    if (d.item) saver.schedule();
    else save();
    refresh(); // the guide line goes
    if (sheetObj) renderSheet();
  };
  svgWrap.addEventListener('pointerup', endDrag);
  // Measure: a finger aims the crosshair; lift to set the spot.
  svgWrap.addEventListener('pointerdown', (e) => void mt.down(e));
  svgWrap.addEventListener('pointermove', (e) => void mt.move(e));
  svgWrap.addEventListener('pointerup', (e) => {
    if (mt.up(e)) swallowUntil = Date.now() + 400;
  });
  svgWrap.addEventListener('pointercancel', (e) => void mt.cancel(e));
  svgWrap.addEventListener('pointercancel', endDrag);

  // Tap something on the drawing: its fields in a sheet. A tap (click), never pointerdown, so nothing redraws under a finger.
  svgWrap.addEventListener('click', (e) => {
    if (Date.now() < swallowUntil || mt.on) return;
    const at = whatsAt(e.clientX, e.clientY);
    if (!at) return;
    openSheet('item' in at ? `item:${at.item.id}` : at.key);
  });

  function openSheet(key: SheetKey) {
    // The number pad would cover the sheet: put it away; tap a box to change a number.
    const ae = document.activeElement;
    if (ae instanceof HTMLInputElement && ae.hasAttribute('data-keypad')) ae.blur();
    sheetObj = key;
    renderSheet();
    sheet.hidden = false;
    sheet.scrollTop = 0;
    refresh();
    card.fit(); // now that it shows: the drawing fits above it
  }
  function closeSheet() {
    if (!sheetObj) return;
    sheetObj = null;
    sheet.hidden = true;
    sheet.replaceChildren();
    document.documentElement.classList.remove('sheet-open', 'sheet-adding');
    card.closed();
    renderForm();
    refresh();
  }

  /** A locked field: its value, read only. */
  function lockedRow(id: string): HTMLElement | null {
    const f = FIELDS[id];
    if (!f || (f.show && !f.show(D))) return null;
    const label = txt((f as NumField).label, D);
    const value = f.t === 'num' ? (D[id] ? formatInches(vOf(D, id)) : '—') : (optsOf((f as ChoiceField).opts, D).find(([k]) => k === D[id])?.[1] ?? '—');
    return h('div', { class: 'field' }, h('span', {}, label), h('div', { class: 'readonly' }, value));
  }

  /** Center up and down (or side to side) between two lines picked from the wall: a snap, not a rule (owner: "it is a visual thing"). */
  function centerRow(axis: 'up' | 'side', refs: Ref[], cur: number, apply: (at: number, picked: string[]) => void): HTMLElement {
    if (refs.length < 2) return h('span', {});
    // Start on the things just below and above it (or left and right), or the last pair picked for it.
    const memo = `${sheetObj}:${axis}`;
    const below = [...refs].reverse().find((r) => r.at < cur - 1 / 32) ?? refs[0]!;
    const above = refs.find((r) => r.at > cur + 1 / 32) ?? refs[refs.length - 1]!;
    const [k1, k2] = centerPicks.get(memo) ?? [below.key, above.key];
    const sel = (label: string, key: string) => {
      const s2 = h('select', { class: 'mini-select', 'aria-label': label }, refs.map((r) => h('option', { value: r.key, selected: r.key === key }, r.label)));
      s2.addEventListener('change', () => centerPicks.set(memo, [a.value, b.value]));
      return s2;
    };
    const a = sel(`Center ${axis === 'up' ? 'up and down' : 'side to side'}: first`, k1);
    const b = sel(`Center ${axis === 'up' ? 'up and down' : 'side to side'}: second`, k2);
    const go = h('button', {
      class: 'btn small-btn',
      type: 'button',
      onclick: () => {
        const ra = refs.find((r) => r.key === a.value);
        const rb = refs.find((r) => r.key === b.value);
        if (!ra || !rb || ra.key === rb.key) return toast('Pick two different things to center between.', 'error');
        undoD = null;
        centerPicks.set(memo, [ra.key, rb.key]);
        apply(midway(ra.at, rb.at), [ra.key, rb.key]);
      },
    }, axis === 'up' ? 'Center ↕' : 'Center ↔');
    return h('div', { class: 'center-row' }, h('span', { class: 'center-label' }, axis === 'up' ? 'Center up and down between' : 'Center side to side between'), h('div', { class: 'center-picks' }, a, b, go));
  }

  function sheetShell(title: string, iconSvg: string, body: HTMLElement, head: HTMLElement[] = []) {
    sheet.classList.toggle('adding', sheetObj === 'add');
    // Editing (not adding): in landscape Build the column steps aside and the sheet runs to the right edge, as the plan's.
    document.documentElement.classList.add('sheet-open');
    document.documentElement.classList.toggle('sheet-adding', sheetObj === 'add');
    const viewing = !build && sheetObj !== 'add';
    sheet.classList.toggle('viewing', viewing);
    sheet.replaceChildren(
      h('div', { class: 'sheet-grab', 'aria-hidden': 'true' }),
      h(
        'div',
        { class: 'sheet-head' },
        iconSvg ? Object.assign(h('span', { class: 'sheet-icon', 'aria-hidden': 'true' }), { innerHTML: iconSvg }) : null,
        h('h2', {}, title),
        h('span', { class: 'spacer' }),
        ...head,
        doneButton(() => closeSheet()),
      ),
      ...(viewing
        ? [h('div', { class: 'view-note' }, h('span', {}, 'Viewing. Tap Build to change it.'), h('button', { class: 'btn small-btn', type: 'button', onclick: () => { build = true; paintBuild(); } }, 'Build'))]
        : []),
      h('div', { class: 'sheet-body' }, body),
    );
    // In upright Build: its name, Undo and Done in the top row; one height; the drawing above it (design rule 13).
    card.sync(sheetObj === 'add' ? 'Add to this wall' : title, () => closeSheet());
  }

  function renderSheet() {
    if (!sheetObj) return;
    if (sheetObj === 'add') return sheetShell('Add to this wall', '', addGrid());
    if (sheetObj.startsWith('item:')) {
      const it = itemById(sheetObj.slice(5));
      if (!it) return closeSheet();
      return itemSheet(it);
    }
    const key = sheetObj as ObjKey;
    const def = OBJECTS[key];
    // The vanity and toilet always sit on the floor plan; the drain and light box only when measured there.
    const locked = lockedKeys(key);
    const isLocked = locked.length > 0 && !locked.every((k) => unlocked.has(k));
    const lockedFields = locked.map((k) => (isLocked ? lockedRow(k) : fieldEl(FIELDS[k]!))).filter((x): x is HTMLElement => !!x);
    const lockBox = locked.length
      ? h(
          'div',
          { class: `lock-box${isLocked ? '' : ' open'}` },
          h(
            'div',
            { class: 'row' },
            icon(isLocked ? LOCK : UNLOCK),
            h('b', {}, isLocked ? 'Locked to the floor plan' : 'Unlocked: moves it on the floor plan too'),
            h('span', { class: 'spacer' }),
            h(
              'button',
              {
                class: 'btn small-btn',
                type: 'button',
                onclick: () => {
                  // Stays unlocked after the sheet closes, to drag it (Dec 7); Lock locks it again.
                  if (isLocked) locked.forEach((k) => unlocked.add(k));
                  else locked.forEach((k) => unlocked.delete(k));
                  renderSheet();
                },
              },
              isLocked ? 'Unlock' : 'Lock',
            ),
          ),
          lockedFields.length ? h('div', { class: 'form-grid' }, lockedFields) : null,
          build && !isLocked ? h('p', { class: 'small muted' }, key === 'vanity' || key === 'toilet' ? 'Drag it side to side on the drawing, or type the numbers.' : 'Drag it on the drawing, or type the numbers.') : null,
        )
      : null;
    const els = (ids: string[]) => ids.map((k) => (FIELDS[k] ? fieldEl(FIELDS[k]!) : null)).filter((x): x is HTMLElement => !!x);
    const fields = els(def.fields);
    const more = els(def.more);
    let center: HTMLElement | null = null;
    if (def.centerUp && lastR && (key !== 'light' || D.lt === 'bar')) {
      const { up } = refsFor(D, lastR, wallItems(), key);
      const cur = key === 'mirror' ? (lastR.mirs[0] ? (lastR.mirs[0].b + lastR.mirs[0].t) / 2 : 60) : (lastR.lights[0]?.box ?? 80);
      center = centerRow('up', up, cur, (at, picked) => {
        if (key === 'mirror') {
          // Centered on the light box: hold the box where it is, or it would follow the mirror.
          if (picked.includes('light') && D.lset !== 'aff' && lastR?.lights[0]) {
            D.lset = 'aff';
            D.laff = fmtN(lastR.lights[0].box);
          }
          D.place = 'bot';
          D.mb = fmtN(Math.round((at - vOf(D, 'mh') / 2) * 16) / 16);
        } else {
          D.lset = 'aff';
          D.laff = fmtN(at);
        }
        changed(true);
      });
    }
    sheetShell(
      def.title(D),
      namedIcon(def.icon),
      h(
        'div',
        { class: 'stack' },
        lockBox,
        linkBox(key),
        fields.length ? h('div', { class: 'form-grid' }, fields) : null,
        center,
        key === 'outlet' ? outletDetails('rec') : key === 'bidet' ? outletDetails('bid') : key === 'wallout' ? outletDetails('wo') : null,
        more.length ? h('details', { class: 'more' }, h('summary', {}, 'More'), h('div', { class: 'form-grid' }, more)) : null,
      ),
    );
  }

  /** The vanity, bidet and wall outlets' Simple / Detailed, the same as any outlet's (owner, Dec 9, Dec 11). */
  function outletDetails(key: VanityOutletKey): HTMLElement | null {
    const pt = vanityOutletPoint(D, wallId, key);
    if (!pt) return null;
    return pointDetailBox(pt, () => {
      keepVanityOutlet(D, pt, key);
      save();
    });
  }

  /**
   * Linked to another thing (owner, Dec 6): Unlink to drag it, which says so out loud; Link again puts it back on the
   * rule (centered on the sink, over the mirror, beside them, past the toilet). Only in Build: viewing doesn't change things.
   */
  function linkBox(key: ObjKey): HTMLElement | null {
    if (!build || !lastR || !isVKey(key)) return null;
    const R = lastR;
    const to = linkedTo(D, R, key);
    const free = vDragWay(D, R, key) !== null;
    if (!to && !free) return null;
    const relinkable = canRelink(D, R, key);
    if (!to && !relinkable) return h('p', { class: 'small muted' }, 'Drag it on the drawing, or type the numbers.');
    const btn = h(
      'button',
      {
        class: 'btn small-btn',
        type: 'button',
        onclick: () => {
          undoD = structuredClone(D);
          if (to) {
            unlink(D, R, key);
            toast('Unlinked: it stays where you put it now');
          } else {
            relink(D, key);
            toast('Linked again');
          }
          changed(true);
        },
      },
      to ? 'Unlink' : 'Link again',
    );
    return h(
      'div',
      { class: `lock-box${to ? '' : ' unlocked'}` },
      h('div', { class: 'row' }, icon(to ? LOCK : UNLOCK), h('b', {}, to ? `Linked to ${to}` : 'Unlinked: placed by hand'), h('span', { class: 'spacer' }, ''), btn),
      h('p', { class: 'small muted' }, to ? 'It follows when that moves. Unlink to drag it or type its place.' : 'Drag it on the drawing, or type the numbers. Link again to put it back.'),
    );
  }

  /* ---------- things added on the wall ---------- */

  /** A short inch box for an added item. */
  let boxItem: Item | null = null;
  function itemBox(label: string, get: () => number, set: (v: number) => void, key: DefaultKey | null = null): HTMLElement {
    const it = boxItem;
    // A number still at its default shows "default ✓"; typing it accepts it (owner, Dec 5).
    const chip = it && key ? defaultChip(it, key, () => itemChanged(true)) : null;
    const input = h('input', { type: 'text', autocomplete: 'off', value: fmtN(get()), 'aria-label': label, ...keypadAttrs({ nudge: true }) });
    input.addEventListener('input', () => {
      const v = input.value.trim() === '' ? 0 : parseInches(input.value);
      input.setAttribute('aria-invalid', String(v === null || v < 0));
      if (v === null || v < 0) return;
      set(v);
      if (it && key && accept(it, key)) chip?.remove();
      for (const other of sheet.querySelectorAll<HTMLInputElement>('input[data-sync]')) if (other !== input) other.dispatchEvent(new Event('sync'));
      itemChanged();
    });
    input.dataset.sync = '1';
    input.addEventListener('sync', () => (input.value = fmtN(get())));
    return h('div', { class: 'field num-box' }, boxHead(label, chip), input);
  }
  function itemChanged(redraw = false) {
    saver.schedule();
    refresh();
    if (redraw) renderSheet();
  }

  function itemSheet(it: Item) {
    const L = vOf(D, 'wall');
    const acc = isAccessory(it);
    boxItem = it;
    const boxes = [
      itemBox('℄ from left', () => centerX(it), (v) => setCenterX(it, v), 'place'),
      itemBox('℄ from right', () => L - centerX(it), (v) => setCenterX(it, L - v), 'place'),
      itemBox(acc ? 'Height (℄)' : 'Height', () => aff(it), (v) => (it.elevation = Math.round(v * 16) / 16), 'height'),
    ];
    if (acc) boxes.push(itemBox('Length', () => it.width, (v) => {
      const c = centerX(it);
      it.width = v;
      setCenterX(it, c);
    }));
    const snap = (where: 'left' | 'center' | 'right') => () => {
      const half = acc ? it.width / 2 : 0;
      setCenterX(it, where === 'left' ? half : where === 'right' ? L - half : L / 2);
      accept(it, 'place');
      itemChanged(true);
    };
    const snaps = h(
      'div',
      { class: 'snap-row', role: 'group', 'aria-label': 'Snap' },
      acc ? h('button', { type: 'button', onclick: snap('left') }, '⇤ Left wall') : null,
      h('button', { type: 'button', onclick: snap('center') }, 'Center on wall'),
      acc ? h('button', { type: 'button', onclick: snap('right') }, 'Right wall ⇥') : null,
    );
    const { up, side } = lastR ? refsFor(D, lastR, wallItems(), it.id) : { up: [], side: [] };
    const status = h(
      'select',
      { class: 'mini-select', 'aria-label': 'Existing or new' },
      ((acc ? [['existing', 'Existing'], ['new', 'New']] : POINT_STATUS) as [string, string][]).map(([v, t]) => h('option', { value: v, selected: v === it.status }, t)),
    );
    status.addEventListener('change', () => {
      it.status = status.value as Item['status'];
      if (it.status === 'remove') {
        toast(`${wallItemName(it)} capped: it shows as Cap in the floor plan.`);
        closeSheet();
      }
      itemChanged(it.status !== 'remove');
    });
    sheetShell(
      wallItemName(it),
      itemIcon(it),
      h(
        'div',
        { class: 'stack' },
        h('div', { class: 'form-grid num-grid' }, boxes),
        snaps,
        centerRow('up', up, aff(it), (at) => {
          it.elevation = at;
          accept(it, 'height');
          itemChanged(true);
        }),
        centerRow('side', side, centerX(it), (at) => {
          setCenterX(it, at);
          accept(it, 'place');
          itemChanged(true);
        }),
        isPoint(it) ? pointDetailBox(it, () => saver.schedule()) : null,
        h(
          'details',
          { class: 'more' },
          h('summary', {}, 'More'),
          h(
            'div',
            { class: 'row' },
            h('button', {
              class: 'btn small-btn danger',
              type: 'button',
              onclick: () => {
                doc.items = doc.items.filter((x) => x.id !== it.id);
                closeSheet();
                saver.schedule();
              },
            }, 'Delete'),
          ),
        ),
      ),
      [status],
    );
  }

  /** The add grid: the vanity wall's own pieces, then outlets and switches, then accessories. */
  function addGrid(): HTMLElement {
    const L = vOf(D, 'wall');
    const tile = (label: string, svg: string, run: () => void, on = false) => {
      const b = h('button', { class: `add-tile${on ? ' on' : ''}`, type: 'button', onclick: run }, label);
      b.prepend(Object.assign(h('span', { 'aria-hidden': 'true' }), { innerHTML: svg }));
      return b;
    };
    const own = (label: string, iconName: string, on: boolean, turnOn: () => void, key: ObjKey) =>
      tile(label, namedIcon(iconName), () => {
        if (!on) {
          turnOn();
          changed(true);
        }
        const t = objTrade(key);
        if (t && !mepShows(mep.show, t)) mep.set(t);
        openSheet(key);
      }, on);
    const addItem = (it: Item) => () => {
      doc.items.push(markDefaults(it));
      // Show its trade, so it doesn't land hidden (as the floor plan's).
      if (isPoint(it) && !mepShows(mep.show, pointInfo(it).trade)) mep.set(pointInfo(it).trade);
      saver.schedule();
      openSheet(`item:${it.id}`);
    };
    const group = (t: string, tiles: HTMLElement[]) => [h('h3', { class: 'add-group' }, t), h('div', { class: 'add-grid' }, tiles)];
    return h(
      'div',
      { class: 'stack' },
      ...group('Vanity wall', [
        own('Mirror', 'mirror', D.mir === 'mirror', () => void (D.mir = 'mirror'), 'mirror'),
        own('Med. cab.', 'medicine-cabinet', D.mir === 'surf', () => void (D.mir = 'surf'), 'mirror'),
        own('Recessed cab.', 'medicine-cabinet', D.mir === 'rec', () => void (D.mir = 'rec'), 'mirror'),
        own('Light box', 'lightBar', D.lt !== 'none', () => void (D.lt = 'bar'), D.lt === 'sconce' ? 'sconce' : 'light'),
        own('Vanity outlet', 'outlet', D.rec !== 'none', () => void (D.rec = 'R'), 'outlet'),
      ]),
      ...group('Electrical', [
        tile('Outlet', namedIcon('outlet'), addItem(newWallPoint('outlet', wallId, L))),
        tile('Switch', namedIcon('switch'), addItem(newWallPoint('switch', wallId, L))),
      ]),
      ...group(
        'Accessories',
        ACCESSORY_KINDS.map((k) => tile(ACCESSORIES[k].name, namedIcon(k), addItem(newAccessory(k, wallId, L)))),
      ),
      h('p', { class: 'small muted', style: 'margin:0' }, 'One mirror or cabinet per sink: picking another kind changes it. New things go in the middle of the wall at their usual height; set the numbers or center them.'),
    );
  }
  const checksList = h('ul', { class: 'checks' });
  const checksCard = h('section', { class: 'card stack checks-card' });
  /** Bring the Checks card up to just under the drawing (it stays pinned in portrait), or into view beside it. */
  function showChecks() {
    const pin = pinned.getBoundingClientRect();
    const top = checksCard.getBoundingClientRect().top;
    if (checksCard.getBoundingClientRect().left < pin.right - 40) window.scrollBy({ top: top - pin.bottom - 8, behavior: 'smooth' });
    else checksCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
  const undoBtn = h('button', { class: 'btn small-btn', type: 'button' }, 'Undo fix');
  const schedBody = h('div', {});
  const formBody = h('div', { class: 'stack build-hide' });
  checksCard.append(h('div', { class: 'row' }, h('h2', {}, 'Checks'), h('span', { class: 'spacer' }), undoBtn), checksList);
  // Two ways to fill the wall (owner, Dec 13: "the option to place items manually ... but also ... the option to go
  // through the builder"): the setup questions, any time, or Build and + by hand.
  const setupCard = h(
    'section',
    { class: 'card stack build-hide setup-card' },
    h(
      'div',
      { class: 'row' },
      h('h2', {}, 'Vanity setup'),
      h('span', { class: 'spacer' }),
      h(
        'button',
        {
          class: 'btn small-btn',
          type: 'button',
          onclick: () => {
            D.qdone = '';
            qi = 0;
            save();
            render();
            window.scrollTo(0, 0);
          },
        },
        'Setup questions',
      ),
    ),
    h('p', { class: 'small muted', style: 'margin:0' }, 'Go through the questions again: what’s on the wall, sizes and heights. Or tap Build, then + to add things yourself.'),
  );
  const side = h(
    'div',
    { class: 'plan-side stack' },
    sideRail.el,
    vh.head,
    vh.menu,
    wizardCard,
    setupCard,
    checksCard,
    h(
      'section',
      // Build: the schedule and the fields step aside; tap the drawing to change things (as the floor plan's Build).
      { class: 'card stack build-hide' },
      h(
        'div',
        { class: 'row' },
        h('h2', {}, 'Rough-in schedule'),
        h('span', { class: 'spacer' }),
        h('button', { class: 'btn small-btn', type: 'button', onclick: () => void copySchedule() }, 'Copy'),
      ),
      schedBody,
      h('p', { class: 'note' }, 'Horizontal locations are from the left end of the wall (finished face of the left wall or obstruction), as you face it.'),
    ),
    formBody,
  );
  const layout = h('div', { class: 'plan-layout vanity-layout' }, pinned, side);
  side.insertBefore(tapHint, vh.menu.nextSibling);
  // The panel along the bottom, as the floor plan's (owner, Dec 17). Off while the setup questions are up: they need the room.
  const pp = pullPanel({
    side: () => side,
    svgWrap,
    card: pinned.querySelector<HTMLElement>('.plan-card')!,
    bottom: () => (build ? bbar.el : document.querySelector<HTMLElement>('nav.plan-nav')),
    on: () => !landscape.matches && (D.qdone === '1' || build),
    relayout: () => layoutPinned(),
  });
  side.insertBefore(pp.peek, side.firstChild);
  mirrorLine(pp, tapHint);
  paintSize();

  undoBtn.addEventListener('click', () => {
    if (!undoD) return;
    D = undoD;
    undoD = null;
    save();
    render();
  });

  function renderTabs() {
    // The badge on the drawing (portrait Build): the view's icon and name, as the other wall views.
    buildBadge.innerHTML = VIEW_ICONS.design;
    buildBadge.append(h('span', { class: 'bv-word' }, 'Design'));
    fitBadge();
    // The Presentation view is gone (owner, Dec 5: "presentation can go away completely").
  }

  /** The dashed guide along the way a drag is going. */
  function dragSvg(): string {
    if (!drag?.moved || !lastR) return '';
    return drag.item ? dragGuide(drag.item, drag.way, lastR.Wd, lastR.H) : drag.key ? vGuide(D, lastR, drag.key, drag.way) : '';
  }

  /** The vanity's checks, and a mirror, light bar or sconce running into a bulkhead (owner, Dec 17). */
  function allChecks(R: VanityResult): VanityCheck[] {
    const meet = bulkheadsOn(doc, wall, true);
    if (!meet.length) return checks(D, R);
    const things: [string, number, number, number][] = [
      ...R.mirs.map((m) => ['Mirror', m.x, m.x + m.w, m.t] as [string, number, number, number]),
      ...R.lights.map((l) => ['Light bar', l.x, l.x + l.w, l.b + l.h] as [string, number, number, number]),
      ...R.sconces.map((l) => ['Sconce', l.x, l.x + l.w, l.b + l.h] as [string, number, number, number]),
    ];
    return [...vanityBulkheadChecks(meet, things).map((t) => ['bad', t] as VanityCheck), ...checks(D, R)];
  }

  function refresh() {
    const R = solve(D);
    lastR = R;
    const active = sheetObj?.startsWith('item:') ? sheetObj.slice(5) : null;
    const notesHere = bubblesSvg(notesOf(doc).filter((x) => !x.archived), { spot: { on: 'wall', wallId }, H: R.H }, Math.max(R.Wd, R.H) * 1.3);
    const show = view === 'pres' ? 'all' : small() ? 'none' : mep.show;
    const base = drawElevation(D, R, view, { dims: dims && !small(), lines, compact: true, mep: show, pts: wallPts(wallItems()), under: wetTileSvg(doc, wall, R.H, Math.max(R.Wd, R.H) / 26, true).svg + wetFixturesSvg(doc, wall, R.H, true, { mep: show, placed: true, fs: Math.max(R.Wd, R.H) / 26 }) });
    svgWrap.innerHTML = base.replace('</svg>', `${drawWallItems(wallItems(), R.H, Math.max(R.Wd, R.H) / 26, active, show)}${bulkheadLayer(doc, wall, R.H, Math.max(R.Wd, R.H) / 26, true, false, base)}${view === 'elev' ? defaultBadges(wallItems().filter((i) => !isPoint(i) || (show === 'none' ? isDevice(i) : mepShows(show, pointInfo(i).trade))), R.H, Math.max(R.Wd, R.H) / 26) : ''}${notesHere}${dragSvg()}</svg>`);
    elevPz?.destroy();
    elevPz = null;
    const svgEl = svgWrap.querySelector('svg');
    // Pinch and drag in Build too (Dec 5): nothing on the elevation drags, so a finger is free to zoom in on the rough-in.
    if (svgEl) elevPz = panZoom(svgEl, { start: startView(svgEl as SVGSVGElement, elevVb), onChange: (v) => (elevVb = v), oneFinger: () => !mt.on });
    // Measuring: the drawing black and white, Measure's marks on it.
    mt.redrawn();
    const ck = allChecks(R);
    const open = ck.filter(([level]) => level !== 'good' && level !== 'ans');
    const first = open[0];
    tapHint.replaceChildren(
      h('i', { class: `dot ${first ? first[0] : 'ok'}` }),
      h('span', { class: 'cl-text' }, first ? String(first[1]) : 'All checks pass'),
      ...(open.length > 1 ? [h('span', { class: 'cl-more' }, `+${open.length - 1} more`)] : []),
      icon(ICONS.chevron),
    );
    checksList.replaceChildren(
      ...ck.map(([level, text, fixes]) =>
        h(
          'li',
          { class: level === 'ans' ? 'answer' : '' },
          h('i', { class: `dot ${level === 'good' ? 'ok' : level === 'ans' ? 'ans' : level}` }),
          h(
            'span',
            {},
            text,
            fixes && fixes.length && level !== 'good'
              ? h(
                  'span',
                  { class: 'fixes' },
                  fixes.map(([label, fn]: Fix) =>
                    h(
                      'button',
                      {
                        class: 'btn small-btn fix',
                        type: 'button',
                        onclick: () => {
                          undoD = structuredClone(D);
                          fn(D);
                          save();
                          render();
                        },
                      },
                      label,
                    ),
                  ),
                )
              : null,
          ),
        ),
      ),
    );
    undoBtn.hidden = !undoD;
    const rows = [...schedule(D, R), ...wallItemRows(wallItems())];
    schedBody.replaceChildren(
      h(
        'table',
        { class: 'schedule' },
        h('thead', {}, h('tr', {}, h('th', {}, 'Item'), h('th', {}, 'From left'), h('th', {}, 'AFF'))),
        h('tbody', {}, rows.map((r) => h('tr', {}, r.map((c) => h('td', {}, c))))),
      ),
    );
  }

  async function copySchedule() {
    const R = solve(D);
    const rows = [...schedule(D, R), ...wallItemRows(wallItems())];
    const ck = allChecks(R);
    const text = [
      `VANITY WALL ROUGH-IN — ${doc.job.name}, wall ${number}`,
      `Wall ${formatInches(R.Wd)}, ceiling ${formatInches(R.H)}. From left = from the left end of the wall. AFF = above finished floor.`,
      '',
      ...rows.map((r) => `${r[0]}: ${r[1]}${r[2] ? ' · ' + r[2] + ' AFF' : ''}`),
      '',
      ...ck.filter((c) => c[0] !== 'good').map((c) => '! ' + c[1]),
    ].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      toast('Rough-in schedule copied');
    } catch {
      toast('Could not copy on this device.', 'error');
    }
  }

  function renderForm() {
    formBody.replaceChildren(
      ...SECTIONS.map((s, i) => {
        const fields = s.fields.map(fieldEl).filter((x): x is HTMLElement => !!x);
        if (s.title === 'Toilet' && D.wc === 'none') return null;
        const d = h('details', { class: 'card sec', open: open.get(i) }, h('summary', {}, h('h2', {}, s.title)), h('div', { class: 'form-grid' }, fields));
        d.addEventListener('toggle', () => open.set(i, d.open));
        return d;
      }).filter((x): x is HTMLDetailsElement => !!x),
    );
  }

  /** Something changed: save, and redraw (re-render the fields if what's shown may change). */
  function changed(structural: boolean) {
    save();
    refresh();
    if (D.qdone !== '1') {
      if (structural) renderWizard();
      return;
    }
    if (structural) {
      if (sheetObj) renderSheet();
      else renderForm();
    }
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
      // Where the right-hand panel starts: sheets open over it, beside the tool column (as the floor plan).
      rootStyle.setProperty('--side-left', `${Math.round(side.getBoundingClientRect().left)}px`);
      rootStyle.scrollPaddingTop = `${topH + 8}px`;
      return;
    }
    rootStyle.removeProperty('--keypad-left');
    if (!kp && pp.layout()) return;
    let h0 = small() ? smallHeight() : window.innerHeight * (build ? (size === 'large' ? 0.72 : 0.62) : size === 'large' ? 0.6 : 0.45);
    // Setup questions under it: the drawing stays in view but leaves them the room.
    if (D.qdone !== '1' && !build) h0 = Math.min(h0, window.innerHeight * 0.34);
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
      document.documentElement.classList.remove('build-mode', 'sheet-open', 'sheet-adding');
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

  function render() {
    // Setup questions: under the drawing, in place of the checks, schedule and form.
    const setup = D.qdone !== '1';
    layout.classList.toggle('in-setup', setup);
    if (setup) renderWizard();
    main.replaceChildren(layout, sheet, bbar.el);
    layoutPinned();
    paintBuild();
    renderTabs();
    refresh();
    renderForm();
    if (sheetObj) renderSheet();
    layoutPinned();
  }
  render();
  // Came from another view's Build through the view header: keep building.
  if (c.startBuild) {
    build = true;
    paintBuild();
  }
  hist.reset();
  // Messages in the top row while building (design rule 13).
  row.takeMessages();
}
