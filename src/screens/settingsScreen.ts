/**
 * Settings (owner, Dec 11, 2026: "I think we need to build in the settings menu
 * now so we can start thinking about it"). Kept on this phone for every job.
 * The title block is set up here; paper size, scale and line weights come next.
 */
import { createJob } from '../data/model';
import { previewSvg } from '../drawings/page';
import { jobSheets } from '../drawings/sheets';
import { h, icon, ICONS, toast } from '../lib/dom';
import { applyTheme, loadTheme, type ThemeChoice } from '../lib/theme';
import { ensureRoom, makeRectangle } from '../plan/room';
import { href } from '../router';
import {
  addLine,
  GROUPS,
  groupOf,
  isCustom,
  LINE_INFO,
  loadTitleBlock,
  moveLine,
  removeLine,
  saveTitleBlock,
  STATUSES,
  STYLES,
  type TbLine,
  type TbStyle,
  type TitleBlock,
} from '../settings/titleBlock';
import { loadPaper, paperOf, PAPERS, savePaper, SCALE_MODES, type PaperSettings } from '../settings/paper';
import { fmtMm, loadWeights, saveWeights, STANDARD, stepPen, WEIGHTS, type LineWeights } from '../settings/lineWeights';
import { testPages } from '../drawings/testSheet';
import { offerPdf } from './drawingsScreen';
import { roomLine } from './jobSummary';
import { buildLabel } from './jobs';
import { topbar } from './shell';

import { BATH_STANDARD, loadBath, saveBath } from '../settings/bath';
import { loadDoors, saveDoors } from '../settings/doors';
import { hasMine, loadMyNumbers, MY_NUMBERS_NAME, PLAN_CHECKS, ruleSource, saveMyNumbers, setName, START_HEIGHTS, usingMine, type CheckDef, type StartDef } from '../settings/myNumbers';
import { PLAN_RULES } from '../plan/rules';
import { formatInches, parseInches } from '../lib/inches';
import { keypadAttrs } from '../lib/keypad';
import { LIBRARY, libraryView, type LibEntry } from '../plan/library';
import { setTileBuilder, tileBuilderOn } from '../settings/tileBuilder';

const UP = 'M6 15l6-6 6 6';
const DOWN = 'M6 9l6 6 6-6';
const CLOSE = 'M6 6l12 12M18 6L6 18';

function card(title: string, sub: string, to: string | null, soon = 'Coming next'): HTMLElement {
  const body = [h('span', { class: 'st-body' }, h('b', {}, title), h('span', { class: 'small muted' }, sub)), to ? icon(ICONS.chevron) : h('span', { class: 'st-soon small' }, soon)];
  return to ? h('a', { class: 'st-card', href: to }, ...body) : h('div', { class: 'st-card soon', 'aria-disabled': 'true' }, ...body);
}

export function renderSettings(root: HTMLElement): void {
  const tb = loadTitleBlock();
  const paper = loadPaper();
  const lw = loadWeights();
  const style = STYLES.find((s) => s.key === tb.style)!;
  let theme = loadTheme();
  const themeSeg = h('div', { class: 'seg', role: 'group', 'aria-label': 'Look' });
  const paintTheme = () =>
    themeSeg.replaceChildren(
      ...(
        [
          ['auto', 'Match phone'],
          ['light', 'Light'],
          ['dark', 'Dark'],
        ] as [ThemeChoice, string][]
      ).map(([k, label]) =>
        h('button', { type: 'button', 'aria-pressed': String(theme === k), onclick: () => { theme = k; applyTheme(k); paintTheme(); } }, label),
      ),
    );
  paintTheme();
  const main = h(
    'main',
    { class: 'settings stack' },
    // Bath and kitchen settings (owner, Dec 12): numbers you use on every job of that kind.
    h('h2', { class: 'parts-head' }, 'Rooms'),
    card('Bath settings', `Existing tile ${formatInches(loadBath().tileEach)} thick at each end. Numbers you use on every bath.`, href({ name: 'settings', page: 'bath' })),
    card('Kitchen settings', 'For kitchens, when the app does them.', null, 'Later'),
    // Doors (owner, Dec 15): casings shown or hidden everywhere, and the width a new door starts with.
    h('h2', { class: 'parts-head' }, 'Doors'),
    doorsSection(),
    h('h2', { class: 'parts-head' }, 'Drawings'),
    // The object library (owner, Dec 18): every thing's standard numbers and how it's drawn, to check the shapes.
    card('Objects', 'Each thing from above, the front and the side, with its standard sizes.', href({ name: 'settings', page: 'objects' })),
    card('Title block', `${style.label}. What shows on every sheet: your company, the job, the status.`, href({ name: 'settings', page: 'title-block' })),
    card('Paper and scale', `${paperOf(paper.paper).label}, ${SCALE_MODES.find((m) => m.key === paper.mode)!.label.toLowerCase()}. Bigger paper, or the drawing to fit the page.`, href({ name: 'settings', page: 'paper' })),
    card('Line weights', `Heavy ${fmtMm(lw.heavy)}, medium ${fmtMm(lw.medium)}, light ${fmtMm(lw.light)}. Lines on paper.`, href({ name: 'settings', page: 'weights' })),
    h('h2', { class: 'parts-head' }, 'Look'),
    themeSeg,
    // The tile builder, kept out of the way until it's ready (owner, Dec 18: "keep the tile builder out of the workflow
    // of the app but still accessible for design and testing").
    h('h2', { class: 'parts-head' }, 'Testing'),
    tileBuilderSwitch(),
    h('h2', { class: 'parts-head' }, 'About'),
    h('p', { class: 'small muted', style: 'margin:0' }, `Version: ${buildLabel()}`),
    h('p', { class: 'small muted', style: 'margin:0' }, 'Settings are kept on this phone, for every job. They aren’t in a job file you send.'),
  );
  root.replaceChildren(topbar('Settings', { back: href({ name: 'jobs' }) }), main);
}

/** A job to show the title block on: a plain 5' × 8' bath. */
function sampleJob() {
  const doc = createJob({ name: 'Home Bath' });
  makeRectangle(doc, ensureRoom(doc).id, 60, 96);
  return doc;
}

/** A small picture: the logo made to fit 600 × 240, as a PNG. */
function shrinkLogo(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, 600 / img.naturalWidth, 240 / img.naturalHeight);
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(img.naturalWidth * k));
      c.height = Math.max(1, Math.round(img.naturalHeight * k));
      c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL('image/png'));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('not a picture'));
    };
    img.src = url;
  });
}

export function renderTitleBlock(root: HTMLElement): void {
  let tb: TitleBlock = loadTitleBlock();
  const doc = sampleJob();
  const sheets = jobSheets(doc);
  const line = roomLine(doc);
  const preview = h('div', { class: 'pp-holder tb-preview' });
  const save = (next: TitleBlock) => {
    tb = next;
    if (!saveTitleBlock(tb)) toast('Couldn’t keep that on this phone (full or private mode).', 'error');
    paintPreview();
  };
  const paintPreview = () => {
    preview.innerHTML = previewSvg(doc, sheets[0]!, 0, 6, line, [], undefined, { tb, standIns: true }).svg;
    const svg = preview.querySelector('svg')!;
    svg.setAttribute('width', '100%');
    svg.removeAttribute('height');
  };

  const styleRow = h('div', { class: 'tb-styles', role: 'radiogroup', 'aria-label': 'Style' });
  const hint = h('p', { class: 'small muted', style: 'margin:6px 2px 0' });
  const paintStyles = () => {
    styleRow.replaceChildren(
      ...STYLES.map((s) =>
        h(
          'button',
          { type: 'button', role: 'radio', 'aria-checked': String(tb.style === s.key), onclick: () => { save({ ...tb, style: s.key }); paintStyles(); } },
          styleIcon(s.key),
          s.label,
        ),
      ),
    );
    hint.textContent = STYLES.find((s) => s.key === tb.style)!.hint;
  };

  const list = h('div', { class: 'tb-lines' });
  const set = (key: string, patch: Partial<TbLine>) => save({ ...tb, lines: tb.lines.map((l) => (l.key === key ? { ...l, ...patch } : l)) });
  const paintLines = () => {
    const out: HTMLElement[] = [];
    for (const g of GROUPS) {
      out.push(h('h3', { class: 'parts-head' }, g.label));
      const mine = tb.lines.filter((l) => groupOf(l) === g.key);
      mine.forEach((l, k) => out.push(lineRow(l, k === 0, k === mine.length - 1)));
    }
    out.push(
      h('div', { class: 'tb-row fixed' }, h('span', { class: 'tb-name' }, h('b', {}, 'Date and sheet number'), h('span', { class: 'small muted' }, 'Always on'))),
      h('button', { class: 'btn small-btn tb-add', type: 'button', onclick: () => { const next = addLine(tb, ''); const key = next.lines.find((l) => !tb.lines.some((o) => o.key === l.key))!.key; save(next); paintLines(); list.querySelector<HTMLInputElement>(`[data-line="${key}"] input`)?.focus(); } }, '+ Add a line'),
    );
    list.replaceChildren(...out);
  };
  const lineRow = (l: TbLine, first: boolean, last: boolean): HTMLElement => {
    const info = LINE_INFO[l.key];
    const name = h('span', { class: 'tb-name' });
    if (isCustom(l)) {
      const inp = h('input', { type: 'text', value: l.text ?? '', placeholder: 'A line of your own', 'aria-label': 'A line of your own', enterkeyhint: 'done' }) as HTMLInputElement;
      inp.addEventListener('input', () => set(l.key, { text: inp.value }));
      name.append(inp);
    } else if (info?.typed) {
      const inp = h('input', { type: l.key === 'email' ? 'email' : l.key === 'phone' ? 'tel' : 'text', value: l.text ?? '', placeholder: info.typed, 'aria-label': info.label, enterkeyhint: 'done' }) as HTMLInputElement;
      inp.addEventListener('input', () => set(l.key, { text: inp.value }));
      name.append(h('b', {}, info.label), inp);
    } else if (l.key === 'logo') {
      const file = h('input', { type: 'file', accept: 'image/*', hidden: '' }) as HTMLInputElement;
      file.addEventListener('change', () => {
        const f = file.files?.[0];
        if (!f) return;
        void shrinkLogo(f).then(
          (logo) => { save({ ...tb, logo }); paintLines(); },
          () => toast('That file isn’t a picture the phone can read.', 'error'),
        );
      });
      const pick = h('button', { class: 'btn small-btn', type: 'button', onclick: () => file.click() }, tb.logo ? 'Change' : 'Pick a picture');
      const clear = tb.logo ? h('button', { class: 'btn small-btn', type: 'button', onclick: () => { const { logo: _gone, ...rest } = tb; save(rest); paintLines(); } }, 'Remove') : null;
      name.append(h('b', {}, 'Logo'), h('span', { class: 'row' }, tb.logo ? h('img', { class: 'tb-logo', src: tb.logo, alt: 'Your logo' }) : null, pick, clear), file);
    } else if (l.key === 'status') {
      const seg = h(
        'div',
        { class: 'seg tb-status', role: 'group', 'aria-label': 'Status' },
        ...STATUSES.map((st) => h('button', { type: 'button', 'aria-pressed': String(l.text === st), onclick: () => { set(l.key, { text: st }); paintLines(); } }, st)),
      );
      name.append(h('b', {}, 'Status'), seg);
    } else name.append(h('b', {}, info?.label ?? l.key), ...(info?.hint ? [h('span', { class: 'small muted' }, info.hint)] : []));

    const mv = (by: -1 | 1, d: string, label: string, off: boolean) =>
      h('button', { class: 'icon-btn tb-mv', type: 'button', 'aria-label': `${label}: ${info?.label ?? 'your line'}`, disabled: off ? '' : undefined, onclick: () => { save(moveLine(tb, l.key, by)); paintLines(); } }, icon(d));
    const sw = h('button', { class: `st-sw${l.on ? ' on' : ''}`, type: 'button', role: 'switch', 'aria-checked': String(l.on), 'aria-label': `Show ${info?.label ?? 'your line'}`, onclick: () => { set(l.key, { on: !l.on }); paintLines(); } });
    const del = isCustom(l) ? h('button', { class: 'icon-btn tb-mv', type: 'button', 'aria-label': 'Take this line out', onclick: () => { save(removeLine(tb, l.key)); paintLines(); } }, icon(CLOSE)) : null;
    return h('div', { class: `tb-row${l.on ? '' : ' off'}`, 'data-line': l.key }, name, mv(-1, UP, 'Move up', first), mv(1, DOWN, 'Move down', last), del ?? sw);
  };

  paintPreview();
  paintStyles();
  paintLines();
  const main = h(
    'main',
    { class: 'settings stack' },
    preview,
    h('p', { class: 'small muted', style: 'margin:6px 2px 0' }, 'A sample sheet. It changes as you tap below.'),
    h('h2', { class: 'parts-head' }, 'Style'),
    styleRow,
    hint,
    h('h2', { class: 'parts-head' }, 'What shows'),
    h('p', { class: 'small muted', style: 'margin:0' }, 'Switch a line off to leave it out. The arrows change the order.'),
    list,
    h('p', { class: 'small muted' }, 'Kept on this phone for every job. Blank lines are left off the sheets.'),
  );
  root.replaceChildren(topbar('Title block', { back: href({ name: 'settings' }) }), main);
}

/** A little sheet showing where the style's block goes. */
function styleIcon(s: TbStyle): SVGSVGElement {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 54 40');
  svg.setAttribute('width', '54');
  svg.setAttribute('height', '40');
  svg.setAttribute('aria-hidden', 'true');
  const parts = ['<rect x="1" y="1" width="52" height="38" rx="2" fill="none" stroke="currentColor" stroke-width="1.5"/>', '<rect x="9" y="9" width="22" height="16" fill="none" stroke="currentColor" stroke-width="1.2"/>'];
  if (s === 'none') parts.push('<path d="M43 34h7" stroke="currentColor" stroke-width="2"/>');
  if (s === 'simple') parts.push('<path d="M1 32h52M5 35.5h26M42 35.5h8" stroke="currentColor" stroke-width="1.2"/>');
  if (s === 'strip') parts.push('<path d="M39 1v38M42 6h8M42 10h6M42 30h8M39 27h14" stroke="currentColor" stroke-width="1.2"/>');
  if (s === 'band') parts.push('<path d="M1 29h52M34 29v10M37 32h12M37 35h8M5 32h20M5 35h16" stroke="currentColor" stroke-width="1.2"/>');
  svg.innerHTML = parts.join('');
  return svg;
}

/** Paper and scale (owner, Dec 11): the usual paper size, and a standard scale or to fit. */
export function renderPaper(root: HTMLElement): void {
  let ps: PaperSettings = loadPaper();
  const doc = sampleJob();
  const sheets = jobSheets(doc);
  const line = roomLine(doc);
  const preview = h('div', { class: 'pp-holder tb-preview' });
  const sizes = h('div', { class: 'pa-list', role: 'radiogroup', 'aria-label': 'Paper size' });
  const modes = h('div', { class: 'pa-list', role: 'radiogroup', 'aria-label': 'Scale' });
  const paint = () => {
    savePaper(ps);
    preview.innerHTML = previewSvg(doc, sheets[0]!, 0, 6, line, [], undefined, { paper: ps }).svg;
    const svg = preview.querySelector('svg')!;
    svg.setAttribute('width', '100%');
    svg.removeAttribute('height');
    const opt = (on: boolean, label: string, hint: string, pick: () => void) =>
      h('button', { class: 'pa-opt', type: 'button', role: 'radio', 'aria-checked': String(on), onclick: () => { pick(); paint(); } }, h('span', { class: 'pa-dot' }), h('span', { class: 'st-body' }, h('b', {}, label), h('span', { class: 'small muted' }, hint)));
    sizes.replaceChildren(...PAPERS.map((p) => opt(ps.paper === p.key, p.label, p.hint, () => (ps = { ...ps, paper: p.key }))));
    modes.replaceChildren(...SCALE_MODES.map((m) => opt(ps.mode === m.key, m.label, m.hint, () => (ps = { ...ps, mode: m.key }))));
  };
  paint();
  const main = h(
    'main',
    { class: 'settings stack' },
    preview,
    h('p', { class: 'small muted', style: 'margin:6px 2px 0' }, 'A sample sheet on this paper. The title block stays the same size; the drawing gets the room.'),
    h('h2', { class: 'parts-head' }, 'Paper size'),
    sizes,
    h('h2', { class: 'parts-head' }, 'Scale'),
    modes,
    h('p', { class: 'small muted' }, 'Your usual, kept on this phone for every job. A set can use something else: change it on the Drawings screen before you make the PDF.'),
  );
  root.replaceChildren(topbar('Paper and scale', { back: href({ name: 'settings' }) }), main);
}

/** Line weights (owner, Dec 11): three pens for paper, with a test sheet to print. */
export function renderWeights(root: HTMLElement): void {
  let lw: LineWeights = loadWeights();
  const rows = h('div', { class: 'lw-list' });
  const paint = () => {
    saveWeights(lw);
    rows.replaceChildren(
      ...WEIGHTS.map((w) => {
        const mm = lw[w.key];
        const set = (by: -1 | 1) => {
          lw = { ...lw, [w.key]: stepPen(mm, by) };
          paint();
        };
        return h(
          'div',
          { class: 'lw-row' },
          h('div', { class: 'lw-head' }, h('b', {}, w.label), h('span', { class: 'lw-mm' }, fmtMm(mm))),
          h('span', { class: 'lw-line', style: `height:${Math.max(1, mm * 6)}px`, 'aria-hidden': 'true' }),
          h('p', { class: 'small muted', style: 'margin:0' }, w.what),
          h(
            'div',
            { class: 'row lw-step' },
            h('button', { class: 'btn small-btn', type: 'button', 'aria-label': `${w.label} thinner`, onclick: () => set(-1) }, 'Thinner'),
            h('button', { class: 'btn small-btn', type: 'button', 'aria-label': `${w.label} heavier`, onclick: () => set(1) }, 'Heavier'),
          ),
        );
      }),
    );
  };
  paint();
  const bar = h('div', { class: 'bottom-actions' });
  const restore = () =>
    bar.replaceChildren(
      h('button', { class: 'btn primary continue', type: 'button', onclick: () => offerPdf(testPages(lw), 'Line weight test.pdf', bar, restore) }, 'Print a test sheet'),
      h('button', { class: 'btn', type: 'button', onclick: () => { lw = { ...STANDARD }; paint(); } }, 'Back to standard'),
    );
  restore();
  const main = h(
    'main',
    { class: 'settings stack dw-main' },
    h('p', { class: 'small muted', style: 'margin:0' }, 'Paper only: every sheet, plans and elevations alike, the same thickness at any scale or paper size. The screen keeps its own lines. Kept on this phone.'),
    rows,
    h('p', { class: 'small muted' }, 'A phone can’t show a thin line true to size, so the bars above only compare the three. Print the test sheet to see them on paper.'),
  );
  root.replaceChildren(topbar('Line weights', { back: href({ name: 'settings' }) }), main, bar);
}

/**
 * Bath settings (owner, Dec 12): the tile thickness a wall measured to tile adds
 * at each end. "My numbers" (checks and starting numbers) comes here later.
 */
/** One floor plan check in My numbers (Dec 13): its numbers, where they come from, on or off. */
function checkCard(c: CheckDef, onChange: () => void): { el: HTMLElement; paint: () => void } {
  const card = h('section', { class: 'card stack my-check' });
  const paint = () => {
    const m = loadMyNumbers();
    // Default picked: its numbers, read only (owner, Dec 13: "default is always default").
    const ro = hasMine(m) && m.use === 'default';
    const off = !ro && m.off.includes(c.id);
    const changed = !ro && c.numbers.some((n) => m.values[n.rule] !== undefined);
    const setOff = (v: boolean) => {
      const now = loadMyNumbers();
      now.off = now.off.filter((x) => x !== c.id).concat(v ? [c.id] : []);
      saveMyNumbers(now);
      paint();
      onChange();
    };
    const rows = c.numbers.map((n) => {
      const std = PLAN_RULES[n.rule].value;
      const show = (v: number) => (n.unit ? `${v} ${n.unit}` : formatInches(v));
      const read = h('span', { class: 'len-read small muted' });
      const input = h('input', {
        type: 'text',
        autocomplete: 'off',
        value: n.unit ? String((ro ? undefined : m.values[n.rule]) ?? std) : formatInches((ro ? undefined : m.values[n.rule]) ?? std, { mark: false }),
        disabled: ro ? '' : null,
        'aria-label': `${c.name}: ${n.label}`,
        ...keypadAttrs({ nudge: !n.unit }),
      });
      const tell = (v: number | null) => {
        read.textContent = v === null ? 'Type a number above 0' : v === std ? `Default: ${show(std)} · ${ruleSource(n.rule)}` : `Yours. Default is ${show(std)} · ${ruleSource(n.rule)}`;
        read.classList.toggle('mine', v !== null && v !== std);
      };
      input.addEventListener('input', () => {
        const v = n.unit ? Number(input.value) || null : parseInches(input.value);
        const ok = v !== null && v > 0;
        input.setAttribute('aria-invalid', String(!ok && input.value.trim() !== ''));
        tell(ok ? v : null);
        if (!ok) return;
        const now = loadMyNumbers();
        if (v === std) delete now.values[n.rule];
        else now.values[n.rule] = v!;
        saveMyNumbers(now);
        back.hidden = !c.numbers.some((x) => now.values[x.rule] !== undefined);
        onChange();
      });
      tell((ro ? undefined : m.values[n.rule]) ?? std);
      return h('label', { class: 'field len-field' }, h('span', {}, n.label), input, read);
    });
    const back = h(
      'button',
      {
        class: 'btn small-btn',
        type: 'button',
        onclick: () => {
          const now = loadMyNumbers();
          for (const n of c.numbers) delete now.values[n.rule];
          saveMyNumbers(now);
          paint();
          onChange();
        },
      },
      'Back to default',
    );
    back.hidden = !changed;
    card.classList.toggle('is-off', off);
    card.replaceChildren(
      h(
        'div',
        { class: 'row' },
        h('h3', {}, c.name),
        h(
          'div',
          { class: 'seg', role: 'group', 'aria-label': `${c.name}: check` },
          h('button', { type: 'button', 'aria-pressed': String(!off), disabled: ro ? '' : null, onclick: () => setOff(false) }, 'On'),
          h('button', { type: 'button', 'aria-pressed': String(off), disabled: ro ? '' : null, onclick: () => setOff(true) }, 'Off'),
        ),
      ),
      ...(off ? [h('p', { class: 'small muted', style: 'margin:0' }, 'Off: the floor plan won’t check this or shade its clear floor.')] : rows),
      back,
    );
  };
  paint();
  return { el: card, paint };
}

/** One group of starting heights (Dec 13): each a number AFF, Default beside it. */
function startsCard(group: StartDef['group'], onChange: () => void): { el: HTMLElement; paint: () => void } {
  const defs = START_HEIGHTS.filter((d) => d.group === group);
  const card = h('section', { class: 'card stack my-check' });
  const paint = () => {
    const m = loadMyNumbers();
    const ro = hasMine(m) && m.use === 'default';
    const rows = defs.map((d) => {
      const mine = ro ? undefined : m.starts?.[d.id];
      const read = h('span', { class: 'len-read small muted' });
      const input = h('input', {
        type: 'text',
        autocomplete: 'off',
        value: formatInches(mine ?? d.std, { mark: false }),
        'aria-label': `${d.name} height`,
        disabled: ro ? '' : null,
        ...keypadAttrs({ nudge: true }),
      });
      const tell = (v: number | null) => {
        read.textContent = v === null ? 'Between 1″ and 9′' : v === d.std ? `Default: ${formatInches(d.std)} AFF · ${d.to}` : `Yours. Default is ${formatInches(d.std)} · ${d.to}`;
        read.classList.toggle('mine', v !== null && v !== d.std);
      };
      input.addEventListener('input', () => {
        const v = parseInches(input.value);
        const ok = v !== null && v >= 1 && v < 108;
        input.setAttribute('aria-invalid', String(!ok && input.value.trim() !== ''));
        tell(ok ? v : null);
        if (!ok) return;
        const now = loadMyNumbers();
        const starts = { ...(now.starts ?? {}) };
        if (Math.abs(v! - d.std) < 1 / 64) delete starts[d.id];
        else starts[d.id] = v!;
        now.starts = starts;
        if (!Object.keys(starts).length) delete now.starts;
        saveMyNumbers(now);
        onChange();
      });
      tell(mine ?? d.std);
      return h('label', { class: 'field len-field' }, h('span', {}, d.name), input, read);
    });
    card.replaceChildren(h('h3', {}, group), ...rows);
  };
  paint();
  return { el: card, paint };
}

/**
 * My numbers (owner, Dec 13): the app loads Default; changing a number makes your own set, which
 * you can name. "default is always default and can be loaded whenever": picking Default keeps
 * yours, and picking yours again brings it back.
 */
function myNumbersSection(): HTMLElement {
  const head = h('div', { class: 'stack my-head' });
  const cards = [
    ...PLAN_CHECKS.map((c) => checkCard(c, () => paintHead())),
    ...(['Electrical', 'Plumbing', 'Vanity wall'] as const).map((g) => startsCard(g, () => paintHead())),
  ];
  const nChecks = PLAN_CHECKS.length;
  const pick = (use: 'default' | 'mine') => {
    const m = loadMyNumbers();
    if (use === 'default') m.use = 'default';
    else delete m.use;
    saveMyNumbers(m);
    paintHead();
    cards.forEach((c) => c.paint());
  };
  function paintHead() {
    const m = loadMyNumbers();
    if (!hasMine(m)) {
      head.replaceChildren(
        h('p', { class: 'my-using' }, h('b', {}, 'Using: Default')),
        h('p', { class: 'small muted', style: 'margin:0' }, 'Change any number below, or turn a check off, and it becomes your own set. Default stays here to go back to.'),
      );
      return;
    }
    const mine = usingMine(m);
    const name = h('input', { type: 'text', value: m.name ?? '', placeholder: MY_NUMBERS_NAME, maxlength: '60', 'aria-label': 'Name of your numbers', autocomplete: 'off' });
    name.addEventListener('input', () => {
      const now = loadMyNumbers();
      now.name = name.value;
      saveMyNumbers(now);
      mineBtn.textContent = setName(now);
    });
    const mineBtn = h('button', { type: 'button', 'aria-pressed': String(mine), onclick: () => pick('mine') }, setName(m));
    head.replaceChildren(
      h(
        'div',
        { class: 'row my-using' },
        h('b', {}, 'Using'),
        h(
          'div',
          { class: 'seg', role: 'group', 'aria-label': 'Which numbers the app uses' },
          h('button', { type: 'button', 'aria-pressed': String(!mine), onclick: () => pick('default') }, 'Default'),
          mineBtn,
        ),
      ),
      mine
        ? h('label', { class: 'field' }, h('span', {}, 'Name'), name)
        : h('p', { class: 'small muted', style: 'margin:0' }, `Default numbers shown. Yours are kept: tap ${setName(m)} to use them again or change them.`),
    );
  }
  paintHead();
  return h(
    'div',
    { class: 'stack' },
    head,
    h('h3', { class: 'my-sub' }, 'Checks'),
    ...cards.slice(0, nChecks).map((c) => c.el),
    h('h3', { class: 'my-sub' }, 'Starting heights'),
    h('p', { class: 'small muted', style: 'margin:0' }, 'Where a new thing starts when you place it. Things already placed keep their numbers, and a change on one job stays on that job.'),
    ...cards.slice(nChecks).map((c) => c.el),
  );
}


/** Settings → Doors: casings on or off, and a new door's casing width (each door can change its own). */
function doorsSection(): HTMLElement {
  let ds = loadDoors();
  const seg = h('div', { class: 'seg', role: 'group', 'aria-label': 'Door casings' });
  const read = h('span', { class: 'len-read small muted' });
  const input = h('input', { type: 'text', autocomplete: 'off', value: formatInches(ds.width, { mark: false }), 'aria-label': 'Casing width for new doors', ...keypadAttrs({ nudge: true }) });
  const paintSeg = () =>
    seg.replaceChildren(
      ...([
        [true, 'Show'],
        [false, 'Hide'],
      ] as [boolean, string][]).map(([v, label]) =>
        h('button', { type: 'button', 'aria-pressed': String(ds.casing === v), onclick: () => { ds = { ...ds, casing: v }; saveDoors(ds); paintSeg(); } }, label),
      ),
    );
  input.addEventListener('input', () => {
    const v = parseInches(input.value);
    const ok = v !== null && v >= 0 && v <= 12;
    input.setAttribute('aria-invalid', String(!ok && input.value.trim() !== ''));
    read.textContent = ok ? `New doors start with ${formatInches(v!)} casing. Change one door in its sheet.` : 'Between 0″ and 12″';
    if (ok) {
      ds = { ...ds, width: v! };
      saveDoors(ds);
    }
  });
  read.textContent = `New doors start with ${formatInches(ds.width)} casing. Change one door in its sheet.`;
  paintSeg();
  return h(
    'div',
    { class: 'stack' },
    h('div', { class: 'row', style: 'align-items:center; gap:12px' }, h('span', {}, 'Casings on the drawings'), h('span', { class: 'spacer' }), seg),
    h('label', { class: 'field len-field' }, h('span', {}, 'Casing width'), input, read),
    h('p', { class: 'small muted', style: 'margin:0' }, 'Hidden: the drawings show bare openings, and the checks don’t count casings. Each door keeps its own width either way.'),
  );
}

export function renderBath(root: HTMLElement): void {
  let bs = loadBath();
  const read = h('span', { class: 'len-read small muted' });
  const input = h('input', { type: 'text', autocomplete: 'off', value: formatInches(bs.tileEach, { mark: false }), 'aria-label': 'Existing tile thickness at each end', ...keypadAttrs({ nudge: true }) });
  const update = () => {
    const v = parseInches(input.value);
    const ok = v !== null && v > 0 && v <= 3;
    input.setAttribute('aria-invalid', String(!ok && input.value.trim() !== ''));
    read.textContent = ok ? `${formatInches(v!)} at each end; ${formatInches(v! * 2)} on a wall tiled at both ends` : 'Between 1/16″ and 3″';
    if (ok) {
      bs = { ...bs, tileEach: v! };
      saveBath(bs);
    }
  };
  input.addEventListener('input', update);
  update();
  const main = h(
    'main',
    { class: 'settings stack' },
    h('h2', { class: 'parts-head' }, 'Existing tile'),
    h('label', { class: 'field len-field' }, h('span', {}, 'Tile thickness at each end'), input, read),
    h(
      'p',
      { class: 'small muted', style: 'margin:0' },
      'Tile face to the drywall: tile, thinset and anything behind it. When you measure a wall to tile (To tile under its length), the plan adds this at each tiled end. Walls already measured keep the number they were measured with.',
    ),
    h('button', { class: 'btn', type: 'button', onclick: () => { input.value = formatInches(BATH_STANDARD.tileEach, { mark: false }); update(); } }, `Back to ${formatInches(BATH_STANDARD.tileEach)}`),
    h('h2', { class: 'parts-head' }, 'My numbers'),
    h(
      'p',
      { class: 'small muted', style: 'margin:0' },
      'The floor plan’s clearance checks and the heights new things start at. Change a number to your own (local code, your inspector, your rule of thumb) or turn a check off. Kept on this phone for every job.',
    ),
    myNumbersSection(),
  );
  root.replaceChildren(topbar('Bath settings', { back: href({ name: 'settings' }) }), main);
}

/** The object library (owner, Dec 18: "let's start there"): each thing drawn from above, the front and the side at its standard size, with its standard numbers. */
export function renderObjects(root: HTMLElement): void {
  const fig = (e: LibEntry, view: 'top' | 'front' | 'side', word: string) => {
    const f = h('figure', { class: 'lib-fig' });
    f.innerHTML = libraryView(e, view);
    f.append(h('figcaption', { class: 'small muted' }, word));
    return f;
  };
  const card = (e: LibEntry) =>
    h(
      'section',
      { class: 'lib-card' },
      h('h2', {}, e.name),
      h('div', { class: 'lib-views' }, fig(e, 'top', 'From above'), fig(e, 'front', 'Front'), fig(e, 'side', 'Side')),
      h('ul', { class: 'lib-sizes' }, ...e.sizes.map((z) => h('li', {}, h('span', {}, z.label), h('b', {}, `${z.count ? String(z.value) : formatInches(z.value)}${z.note ? ` ${z.note}` : ''}`)))),
    );
  const main = h(
    'main',
    { class: 'settings stack' },
    h('p', { class: 'small muted', style: 'margin:0' }, 'How each thing is drawn, at its standard size. The plan draws them from above, the walls from the front, sections from the side. What you measure on a job wins over these numbers.'),
    ...LIBRARY.filter((e) => !e.from).map(card),
    // Owner, Dec 19: "add any items not in the library that are in the vanity builder for review".
    h('h2', { class: 'parts-head' }, 'From the vanity builder'),
    h('p', { class: 'small muted', style: 'margin:0' }, 'Set up on a vanity wall, not placed on the floor plan. Drawn the same on the vanity wall, its elevation and sections.'),
    ...LIBRARY.filter((e) => e.from === 'vanity').map(card),
    // Owner, Dec 21: the shower head, valve and handheld on the wall views, MEP off and Plumbing on.
    h('h2', { class: 'parts-head' }, 'Shower and tub trim'),
    h('p', { class: 'small muted', style: 'margin:0' }, 'Drawn on the walls where the plumbing points are: the valve trim, shower head, handheld and tub spout. A tub or shower without its points placed yet shows them where they’d start.'),
    ...LIBRARY.filter((e) => e.from === 'trim').map(card),
  );
  root.replaceChildren(topbar('Objects', { back: href({ name: 'settings' }) }), main);
}

/** Settings → Testing: the tile builder on or off (off: tub and shower walls show placeholder tile). */
function tileBuilderSwitch(): HTMLElement {
  const seg = h('div', { class: 'seg', role: 'group', 'aria-label': 'Tile builder' });
  const paint = () =>
    seg.replaceChildren(
      ...([
        [false, 'Off'],
        [true, 'On'],
      ] as [boolean, string][]).map(([on, label]) => h('button', { type: 'button', 'aria-pressed': String(tileBuilderOn() === on), onclick: () => { setTileBuilder(on); paint(); } }, label)),
    );
  paint();
  return h(
    'div',
    { class: 'stack', style: 'gap:6px' },
    h('b', {}, 'Tile builder (preview)'),
    h('span', { class: 'small muted' }, 'Off: tub and shower walls show placeholder tile; tap it to set how high it goes and its look. On: the tile builder opens from those walls, as it’s being finished.'),
    seg,
  );
}
