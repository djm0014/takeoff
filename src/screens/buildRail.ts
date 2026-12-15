/**
 * One Build look across the app (owner, Dec 4: "I want it to be the exact same as
 * the plan landscape builder. it should be identical in its function and
 * appearance ... the horizontal build mode in landscape should be the same
 * throughout this app"). The floor plan, vanity wall and Tile tab all use these:
 *
 * - the view header: the view's name as a clear header above the panel; tap it
 *   to pick another view (the tabs are hidden in Build);
 * - the tool column at the far right in landscape: full height, the tools
 *   spread out, the round + at the bottom;
 * - Undo (and Redo) on the drawing's tool row in portrait.
 *
 * The CSS is shared too (".side-rail", ".side-head", ".view-menu", ".col-btn").
 */
import { h, icon, ICONS } from '../lib/dom';
import type { Undo } from '../lib/undo';

export interface ColBtn {
  b: HTMLButtonElement;
  word: HTMLElement;
}

/** A tool in the column: icon over a short word. */
export function colBtn(d: string, label: string, run: () => void): ColBtn {
  const word = h('span', { class: 'col-word' }, label);
  const b = h('button', { class: 'col-btn', type: 'button', onclick: run }, icon(d), word) as HTMLButtonElement;
  return { b, word };
}

export interface Rail {
  el: HTMLElement;
  add: HTMLButtonElement;
}

/** The column: the tools top to bottom, the round + under them. */
export function rail(tools: HTMLElement[], add: { label: string; run: () => void }): Rail {
  const addBtn = h('button', { class: 'add-fab rail-add', type: 'button', 'aria-label': add.label, onclick: add.run }, icon(ICONS.plus)) as HTMLButtonElement;
  const el = h('div', { class: 'side-rail' }, h('div', { class: 'side-tools', role: 'toolbar', 'aria-label': 'Build tools' }, ...tools), addBtn);
  return { el, add: addBtn };
}

export interface ViewChoice<V extends string> {
  key: V;
  name: string;
  /** SVG markup for its icon (optional). */
  icon?: string;
}

export interface ViewHead<V extends string> {
  head: HTMLButtonElement;
  menu: HTMLElement;
  paint(current: V): void;
}

/** The view header and its picker. `prefix` goes before the view's name (e.g. "Wall 2"). */
export function viewHead<V extends string>(views: ViewChoice<V>[], pick: (v: V) => void, prefix = ''): ViewHead<V> {
  const head = h('button', { class: 'side-head', type: 'button', 'aria-expanded': 'false' }) as HTMLButtonElement;
  const menu = h('div', { class: 'view-menu', hidden: true, role: 'menu' });
  const shut = () => {
    menu.hidden = true;
    head.setAttribute('aria-expanded', 'false');
  };
  head.addEventListener('click', () => {
    if (views.length < 2) return;
    menu.hidden = !menu.hidden;
    head.setAttribute('aria-expanded', String(!menu.hidden));
  });
  const iconSpan = (svg?: string) => {
    const s = h('span', { class: 'vh-icon', 'aria-hidden': 'true' });
    if (svg) s.innerHTML = svg;
    return s;
  };
  return {
    head,
    menu,
    paint(cur: V) {
      const v = views.find((x) => x.key === cur) ?? views[0]!;
      head.replaceChildren(...(v.icon ? [iconSpan(v.icon)] : []), h('span', { class: 'vh-name' }, prefix ? h('small', {}, prefix) : null, v.name), ...(views.length > 1 ? [icon(ICONS.down)] : []));
      head.setAttribute('aria-label', views.length > 1 ? `${prefix ? prefix + ', ' : ''}${v.name} view. Tap to switch views.` : `${prefix ? prefix + ', ' : ''}${v.name}`);
      shut();
      menu.replaceChildren(
        ...views.map((x) =>
          h(
            'button',
            {
              type: 'button',
              role: 'menuitem',
              'aria-current': x.key === cur ? 'true' : null,
              onclick: () => {
                shut();
                pick(x.key);
              },
            },
            ...(x.icon ? [iconSpan(x.icon)] : []),
            h('span', { class: 'vm-name' }, x.name),
          ),
        ),
      );
    },
  };
}

/** Undo and Redo for the column and the portrait tool row, kept enabled or not with the stack. */
export function undoTools(hist: Undo, run: (redo: boolean) => void) {
  const colUndo = colBtn(ICONS.undo, 'Undo', () => run(false));
  const colRedo = colBtn(ICONS.redo, 'Redo', () => run(true));
  colUndo.b.setAttribute('aria-label', 'Undo');
  colRedo.b.setAttribute('aria-label', 'Redo');
  const rowUndo = h('button', { type: 'button', class: 'tool-btn undo-btn', 'aria-label': 'Undo', onclick: () => run(false) }, icon(ICONS.undo)) as HTMLButtonElement;
  const rowRedo = h('button', { type: 'button', class: 'tool-btn undo-btn', 'aria-label': 'Redo', onclick: () => run(true) }, icon(ICONS.redo)) as HTMLButtonElement;
  // The Build bar's (owner, Dec 15: "redo and undo are nice to have at all times"), words only.
  const barUndo = h('button', { type: 'button', class: 'bar-btn', onclick: () => run(false) }, 'Undo') as HTMLButtonElement;
  const barRedo = h('button', { type: 'button', class: 'bar-btn', onclick: () => run(true) }, 'Redo') as HTMLButtonElement;
  return {
    colUndo,
    colRedo,
    rowUndo,
    rowRedo,
    barUndo,
    barRedo,
    paint(build: boolean) {
      colUndo.b.disabled = rowUndo.disabled = barUndo.disabled = !hist.canUndo;
      colRedo.b.disabled = rowRedo.disabled = barRedo.disabled = !hist.canRedo;
      rowUndo.hidden = rowRedo.hidden = !build;
    },
  };
}

/** What MEP shows: off, one trade (owner, Dec 4), or all of them (owner, Dec 15). */
export type MepShow = 'none' | 'all' | 'mechanical' | 'electrical' | 'plumbing';
export const MEP_ORDER: MepShow[] = ['none', 'all', 'mechanical', 'electrical', 'plumbing'];
const MEP_NAME: Record<MepShow, string> = { none: 'Off', all: 'All', mechanical: 'Mechanical', electrical: 'Electrical', plumbing: 'Plumbing' };
const MEP_SHORT: Record<MepShow, string> = { none: 'Off', all: 'All', mechanical: 'Mech', electrical: 'Elec', plumbing: 'Plumb' };

/** True when MEP shows this trade's points (one trade, or All). */
export const mepShows = (show: MepShow, trade: string): boolean => show === 'all' || show === trade;

export interface MenuItem {
  label: string;
  /** Marked as the one in use. */
  current?: boolean;
  disabled?: boolean;
  run: () => void;
}

/**
 * A small menu by the button that opened it (owner, Dec 15: MEP "flip to different trades with a menu that
 * shows the other options"; More). Opens up from a button low on the screen, beside one in the side column.
 */
export function popMenu(anchor: HTMLElement, title: string, items: MenuItem[]): void {
  document.querySelector('.pop-menu')?.remove();
  const menu = h('div', { class: 'pop-menu', role: 'menu', 'aria-label': title }, h('div', { class: 'pm-title' }, title));
  const close = () => {
    menu.remove();
    document.removeEventListener('pointerdown', outside, true);
    document.removeEventListener('keydown', onKey);
    anchor.setAttribute('aria-expanded', 'false');
  };
  const outside = (e: Event) => {
    if (!menu.contains(e.target as Node) && !anchor.contains(e.target as Node)) close();
  };
  const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
  for (const it of items) {
    menu.append(
      h(
        'button',
        { type: 'button', role: 'menuitem', class: it.current ? 'cur' : '', disabled: it.disabled ? '' : null, 'aria-current': it.current ? 'true' : null, onclick: () => { close(); it.run(); } },
        it.label,
      ),
    );
  }
  document.body.append(menu);
  anchor.setAttribute('aria-expanded', 'true');
  const r = anchor.getBoundingClientRect();
  const m = menu.getBoundingClientRect();
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  // Beside a button in the right-hand column; else above (low on the screen) or below it.
  if (r.left > vw * 0.75 && r.height < 80) {
    menu.style.left = `${Math.max(8, r.left - m.width - 8)}px`;
    menu.style.top = `${Math.min(Math.max(8, r.top), vh - m.height - 8)}px`;
  } else {
    menu.style.left = `${Math.min(Math.max(8, r.left + r.width / 2 - m.width / 2), vw - m.width - 8)}px`;
    menu.style.top = r.top > vh / 2 ? `${Math.max(8, r.top - m.height - 8)}px` : `${Math.min(r.bottom + 8, vh - m.height - 8)}px`;
  }
  setTimeout(() => {
    document.addEventListener('pointerdown', outside, true);
    document.addEventListener('keydown', onKey);
    (menu.querySelector<HTMLButtonElement>('button.cur') ?? menu.querySelector<HTMLButtonElement>('button'))?.focus({ preventScroll: true });
  }, 0);
}

export interface MepTool {
  /** The button on the drawing's tool row. */
  row: HTMLButtonElement;
  /** The button in the landscape column. */
  col: ColBtn;
  /** The button in the portrait Build bar. */
  bar: HTMLButtonElement;
  readonly show: MepShow;
  /** Change it (kept for the job, shared by the floor plan and the wall screens), then `onChange`. */
  set(v: MepShow): void;
  paint(): void;
}

/**
 * The MEP button: tap it for the picker, Off, All, or one trade (owner, Dec 15: "add an option for 'All'"; it
 * used to step off → mechanical → electrical → plumbing). The floor plan and the wall screens share it and
 * what it's set to (Dec 5: "have it behave identical to the plan MEP mode").
 */
export function mepTool(jobId: string, onChange: () => void, what = 'plan'): MepTool {
  const KEY = `planMep:${jobId}`;
  let show: MepShow = (() => {
    try {
      const v = localStorage.getItem(KEY) as MepShow | null;
      return v && MEP_ORDER.includes(v) ? v : 'none';
    } catch {
      return 'none';
    }
  })();
  /** The letters M E P, the ones showing lit in their trade's color. */
  const mark = () =>
    h(
      'span',
      { class: `mep mep-${show}`, 'aria-hidden': 'true' },
      h('b', { class: mepShows(show, 'mechanical') ? 'on' : '' }, 'M'),
      h('b', { class: mepShows(show, 'electrical') ? 'on' : '' }, 'E'),
      h('b', { class: mepShows(show, 'plumbing') ? 'on' : '' }, 'P'),
    );
  const pick = (anchor: HTMLElement) =>
    popMenu(anchor, 'Show MEP', MEP_ORDER.map((v) => ({ label: MEP_NAME[v], current: v === show, run: () => t.set(v) })));
  const row = h('button', { type: 'button', class: 'tool-btn pts-btn', 'aria-haspopup': 'menu' }) as HTMLButtonElement;
  row.addEventListener('click', () => pick(row));
  const col = colBtn(ICONS.pointRing, 'MEP', () => pick(col.b));
  col.b.setAttribute('aria-haspopup', 'menu');
  const bar = h('button', { type: 'button', class: 'bar-btn', 'aria-haspopup': 'menu' }) as HTMLButtonElement;
  bar.addEventListener('click', () => pick(bar));
  const t: MepTool = {
    row,
    col,
    bar,
    get show() {
      return show;
    },
    set(v: MepShow) {
      show = v;
      try {
        localStorage.setItem(KEY, show);
      } catch {
        /* fine without */
      }
      t.paint();
      onChange();
    },
    paint() {
      const label = `MEP: ${MEP_NAME[show].toLowerCase()} on the ${what}. Tap to pick`;
      row.replaceChildren(mark(), ...(show === 'none' ? [] : [h('span', { class: 'tb-word' }, MEP_NAME[show])]));
      row.setAttribute('aria-pressed', String(show !== 'none'));
      row.setAttribute('aria-label', label);
      col.word.textContent = `${MEP_SHORT[show]} ▾`;
      col.b.replaceChildren(mark(), col.word);
      col.b.setAttribute('aria-pressed', String(show !== 'none'));
      col.b.setAttribute('aria-label', label);
      bar.textContent = show === 'none' ? 'MEP ▾' : `${MEP_SHORT[show]} ▾`;
      bar.setAttribute('aria-pressed', String(show !== 'none'));
      bar.setAttribute('aria-label', label);
    },
  };
  t.paint();
  return t;
}

/** More (owner, Dec 15): what's used now and then (Rotate, Labels, Measure, Lines), in a menu. */
export interface More {
  bar: HTMLButtonElement;
  col: ColBtn;
}
export function moreMenu(items: () => MenuItem[], none = false): More {
  const open = (anchor: HTMLElement) => popMenu(anchor, 'More', items());
  const bar = h('button', { type: 'button', class: 'bar-btn', 'aria-haspopup': 'menu' }, 'More') as HTMLButtonElement;
  bar.addEventListener('click', () => open(bar));
  const col = colBtn(ICONS.more, 'More', () => open(col.b));
  col.b.setAttribute('aria-haspopup', 'menu');
  // A screen with nothing in More shows it greyed, not dropped, so nothing shifts (design rule 2).
  bar.disabled = col.b.disabled = none;
  return { bar, col };
}

/** A bar button that presses another (the drawing's own Dims, say) and shows what it shows. */
export function mirrorBtn(source: HTMLButtonElement, word: string): HTMLButtonElement {
  const b = h('button', { type: 'button', class: 'bar-btn', onclick: () => source.click() }, word) as HTMLButtonElement;
  const sync = () => {
    b.setAttribute('aria-pressed', source.getAttribute('aria-pressed') ?? 'false');
    b.disabled = source.disabled;
    const l = source.getAttribute('aria-label');
    if (l) b.setAttribute('aria-label', l);
  };
  new MutationObserver(sync).observe(source, { attributes: true, attributeFilter: ['aria-pressed', 'disabled', 'aria-label'] });
  sync();
  return b;
}

/**
 * The Build bar (owner, Dec 15: "a row along the bottom in build is a good idea"): Undo, Redo, Dims, MEP, More
 * and the round +, by the thumb, words only. Shown only in Build with the phone upright; sideways the column has
 * the same tools.
 */
export function buildBar(parts: (HTMLElement | null)[], add?: { label: string; run: () => void }): { el: HTMLElement; add: HTMLButtonElement | null } {
  const addBtn = add ? (h('button', { class: 'add-fab bar-add', type: 'button', 'aria-label': add.label, onclick: add.run }, icon(ICONS.plus)) as HTMLButtonElement) : null;
  const el = h('div', { class: 'build-bar', role: 'toolbar', 'aria-label': 'Build tools' }, ...parts.filter((x): x is HTMLElement => !!x), ...(addBtn ? [addBtn] : []));
  return { el, add: addBtn };
}
