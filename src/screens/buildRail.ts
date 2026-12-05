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
  return {
    colUndo,
    colRedo,
    rowUndo,
    rowRedo,
    paint(build: boolean) {
      colUndo.b.disabled = rowUndo.disabled = !hist.canUndo;
      colRedo.b.disabled = rowRedo.disabled = !hist.canRedo;
      rowUndo.hidden = rowRedo.hidden = !build;
    },
  };
}

/** What MEP shows: off, or one trade (owner, Dec 4). */
export type MepShow = 'none' | 'mechanical' | 'electrical' | 'plumbing';
export const MEP_ORDER: MepShow[] = ['none', 'mechanical', 'electrical', 'plumbing'];
const MEP_NAME: Record<MepShow, string> = { none: 'Off', mechanical: 'Mechanical', electrical: 'Electrical', plumbing: 'Plumbing' };
const MEP_SHORT: Record<MepShow, string> = { none: 'Off', mechanical: 'Mech', electrical: 'Elec', plumbing: 'Plumb' };

export interface MepTool {
  /** The button on the drawing's tool row. */
  row: HTMLButtonElement;
  /** The button in the landscape column. */
  col: ColBtn;
  readonly show: MepShow;
  /** Change it (kept for the job, shared by the floor plan and the wall screens), then `onChange`. */
  set(v: MepShow): void;
  paint(): void;
}

/**
 * The MEP button (owner, Dec 4): off → mechanical → electrical → plumbing → off,
 * one trade at a time. The floor plan and the vanity wall share it and what it's
 * set to (Dec 5: "have it behave identical to the plan MEP mode").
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
  /** The letters M E P, the one showing lit in its trade's color. */
  const mark = () =>
    h(
      'span',
      { class: `mep mep-${show}`, 'aria-hidden': 'true' },
      h('b', { class: show === 'mechanical' ? 'on' : '' }, 'M'),
      h('b', { class: show === 'electrical' ? 'on' : '' }, 'E'),
      h('b', { class: show === 'plumbing' ? 'on' : '' }, 'P'),
    );
  const next = () => t.set(MEP_ORDER[(MEP_ORDER.indexOf(show) + 1) % MEP_ORDER.length]!);
  const row = h('button', { type: 'button', class: 'tool-btn pts-btn', onclick: next }) as HTMLButtonElement;
  const col = colBtn(ICONS.pointRing, 'MEP', next);
  const t: MepTool = {
    row,
    col,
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
      const label = show === 'none' ? `MEP off. Tap for the mechanical ${what}` : `Showing the ${show} ${what}. Tap for the next`;
      row.replaceChildren(mark(), ...(show === 'none' ? [] : [h('span', { class: 'tb-word' }, MEP_NAME[show])]));
      row.setAttribute('aria-pressed', String(show !== 'none'));
      row.setAttribute('aria-label', label);
      col.word.textContent = MEP_SHORT[show];
      col.b.replaceChildren(mark(), col.word);
      col.b.setAttribute('aria-pressed', String(show !== 'none'));
      col.b.setAttribute('aria-label', label);
    },
  };
  t.paint();
  return t;
}
