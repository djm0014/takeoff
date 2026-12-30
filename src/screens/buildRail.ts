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
import { mepHas, type MepOn, type Trade } from '../plan/points';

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
/** What the MEP button shows: off, or the trades switched on (owner, Dec 24: "each trade is an on off switch"). */
export type MepShow = MepOn;
const TRADES: Trade[] = ['mechanical', 'electrical', 'plumbing'];
const TRADE_NAME: Record<Trade, string> = { mechanical: 'Mechanical', electrical: 'Electrical', plumbing: 'Plumbing' };

/** True when MEP shows this trade's points. */
export const mepShows = (show: MepShow, trade: string): boolean => TRADES.includes(trade as Trade) && mepHas(show, trade as Trade);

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
  document.querySelector('.sw-pill')?.remove();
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

/** One switch in a row of them. */
export interface Switch {
  label: string;
  on: () => boolean;
  toggle: () => void;
  /** Its own look when on (a trade's color). */
  cls?: string;
  /** On but not showing (a line while Dims is off): drawn faint. */
  faint?: () => boolean;
}

/**
 * A row of on/off switches that widens out of the button that opened it (owner, Dec 24, from the phone's own
 * headphone controls: "I like how apple handles the options for their spatialized stereo"). It stays open while you
 * tap ("most times I just want to see for a second where things are"); a tap anywhere outside it closes it and does
 * nothing else, the button that opened it included.
 */
export function openSwitches(anchor: HTMLElement, title: string, items: Switch[], onClose?: () => void): void {
  document.querySelector('.sw-pill')?.remove();
  document.querySelector('.pop-menu')?.remove();
  const pill = h('div', { class: 'sw-pill', role: 'group', 'aria-label': title });
  const segs = items.map((it) => {
    const b = h('button', { type: 'button', class: `sw-seg${it.cls ? ` ${it.cls}` : ''}` }, it.label) as HTMLButtonElement;
    b.addEventListener('click', () => {
      it.toggle();
      paint();
    });
    return b;
  });
  const paint = () =>
    items.forEach((it, i) => {
      segs[i]!.setAttribute('aria-pressed', String(it.on()));
      segs[i]!.classList.toggle('faint', !!it.faint?.());
    });
  pill.append(...segs);
  paint();
  document.body.append(pill);
  const r = anchor.getBoundingClientRect();
  const vw = window.innerWidth;
  const ht = Math.max(r.height, 46);
  const w = Math.min(vw - 16, Math.max(r.width, items.length * 104));
  // From a button in the right-hand column it grows to the left; else it widens both ways, kept on the screen.
  let left = r.left > vw * 0.75 && r.height < 80 ? Math.max(8, r.right - w) : Math.min(Math.max(8, r.left + r.width / 2 - w / 2), vw - w - 8);
  let width = w;
  // From the Build bar it fills the bar up to the + and leaves the + showing (owner, Dec 24: "dims fills the space
  // between the + and the rest of the bar. the same needs to happen for MEP instead of covering the + bar").
  const bar = anchor.closest('.build-bar');
  if (bar) {
    const rs = [...bar.children].filter((c) => !c.classList.contains('bar-add')).map((c) => c.getBoundingClientRect()).filter((b) => b.width > 0);
    if (rs.length) {
      left = Math.min(...rs.map((b) => b.left));
      width = Math.max(...rs.map((b) => b.right)) - left;
    }
  }
  const top = r.top + r.height / 2 - ht / 2;
  const at = (x: number, y: number, ww: number, hh: number) => Object.assign(pill.style, { left: `${x}px`, top: `${y}px`, width: `${ww}px`, height: `${hh}px` });
  at(r.left, r.top, r.width, r.height);
  pill.classList.add('opening');
  void pill.offsetWidth;
  pill.classList.remove('opening');
  at(left, top, width, ht);
  anchor.setAttribute('aria-expanded', 'true');
  let swallow = 0;
  const eat = (e: Event) => {
    if (Date.now() < swallow) {
      e.preventDefault();
      e.stopPropagation();
    }
    swallow = 0;
    document.removeEventListener('click', eat, true);
  };
  const close = () => {
    document.removeEventListener('pointerdown', outside, true);
    document.removeEventListener('keydown', onKey);
    anchor.setAttribute('aria-expanded', 'false');
    const a = anchor.getBoundingClientRect();
    pill.classList.add('closing');
    at(a.left, a.top, a.width, a.height);
    setTimeout(() => pill.remove(), 160);
    onClose?.();
  };
  const outside = (e: Event) => {
    if (pill.contains(e.target as Node)) return;
    // Only closes: the drawing under the finger doesn't take the tap.
    e.stopPropagation();
    swallow = Date.now() + 700;
    document.addEventListener('click', eat, true);
    close();
  };
  const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
  setTimeout(() => {
    document.addEventListener('pointerdown', outside, true);
    document.addEventListener('keydown', onKey);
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
  /** The things' names beside their dimensions (the wall screens' Tags switch, owner Dec 30). */
  readonly tags: boolean;
  /** 'none' turns every trade off; a trade turns it on (kept for the job, shared by the floor plan and the wall screens), then `onChange`. */
  set(v: MepShow): void;
  paint(): void;
}

/**
 * The MEP button (owner, Dec 24): Mechanical, Electrical and Plumbing, each an on/off switch in a row that widens out
 * of the button ("default is off ... selecting plumbing turns it on. the button stays highlighted with the P in
 * focus"). No All: switch on all three. The floor plan and the wall screens share it and what's on (Dec 5: "have it
 * behave identical to the plan MEP mode").
 */
export function mepTool(jobId: string, onChange: () => void, what = 'plan'): MepTool {
  const KEY = `planMep:${jobId}`;
  const on = new Set<Trade>(
    (() => {
      try {
        const v = localStorage.getItem(KEY) ?? 'none';
        // 'all' (the old All) is all three on.
        return v === 'all' ? TRADES : (v.split(',').filter((x) => TRADES.includes(x as Trade)) as Trade[]);
      } catch {
        return [];
      }
    })(),
  );
  const current = (): MepShow => (on.size ? TRADES.filter((x) => on.has(x)) : 'none');
  const save = () => {
    try {
      localStorage.setItem(KEY, on.size ? TRADES.filter((x) => on.has(x)).join(',') : 'none');
    } catch {
      /* fine without */
    }
  };
  /** The letters M E P, the ones on lit in their trade's color. */
  const mark = () =>
    h(
      'span',
      { class: `mep${on.size ? '' : ' mep-none'}`, 'aria-hidden': 'true' },
      h('b', { class: on.has('mechanical') ? 'on m' : '' }, 'M'),
      h('b', { class: on.has('electrical') ? 'on e' : '' }, 'E'),
      h('b', { class: on.has('plumbing') ? 'on p' : '' }, 'P'),
    );
  const changed = () => {
    save();
    t.paint();
    onChange();
  };
  // Tags (owner, Dec 30: "the tags can be turned on and off if someone wants to read about what it is"): kept on the
  // phone for every job, off to start; on the wall screens, where the dimensions sit at the things.
  let tags = (() => {
    try {
      return localStorage.getItem('mepTags') === 'on';
    } catch {
      return false;
    }
  })();
  const pick = (anchor: HTMLElement) =>
    openSwitches(anchor, 'Show MEP', [
      ...TRADES.map((tr) => ({
        label: TRADE_NAME[tr],
        cls: `sw-${tr}`,
        on: () => on.has(tr),
        toggle: () => {
          if (on.has(tr)) on.delete(tr);
          else on.add(tr);
          changed();
        },
      })),
      ...(what === 'plan'
        ? []
        : [
            {
              label: 'Tags',
              cls: 'sw-tags',
              on: () => tags,
              toggle: () => {
                tags = !tags;
                try {
                  localStorage.setItem('mepTags', tags ? 'on' : 'off');
                } catch {
                  /* fine without */
                }
                onChange();
              },
            },
          ]),
    ]);
  const row = h('button', { type: 'button', class: 'tool-btn pts-btn', 'aria-haspopup': 'true' }) as HTMLButtonElement;
  row.addEventListener('click', () => pick(row));
  const col = colBtn(ICONS.pointRing, 'MEP', () => pick(col.b));
  col.b.setAttribute('aria-haspopup', 'true');
  const bar = h('button', { type: 'button', class: 'bar-btn pts-btn', 'aria-haspopup': 'true' }) as HTMLButtonElement;
  bar.addEventListener('click', () => pick(bar));
  const t: MepTool = {
    row,
    col,
    bar,
    get show() {
      return current();
    },
    get tags() {
      return tags;
    },
    set(v: MepShow) {
      // 'none' turns them all off; a trade (tapping one of its points, adding one) turns it on with the others.
      if (v === 'none') on.clear();
      else if (v === 'all') TRADES.forEach((x) => on.add(x));
      else if (typeof v === 'string') on.add(v);
      else {
        on.clear();
        v.forEach((x) => on.add(x));
      }
      changed();
    },
    paint() {
      const names = TRADES.filter((x) => on.has(x)).map((x) => TRADE_NAME[x].toLowerCase());
      const label = `MEP: ${names.length ? names.join(', ') : 'off'} on the ${what}. Tap to switch trades on or off`;
      for (const b of [row, col.b, bar]) {
        b.setAttribute('aria-pressed', String(on.size > 0));
        b.setAttribute('aria-label', label);
      }
      row.replaceChildren(mark());
      col.word.textContent = 'MEP';
      col.b.replaceChildren(mark(), col.word);
      bar.replaceChildren(mark());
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
export function mirrorBtn(source: HTMLButtonElement, word: string, open?: (anchor: HTMLElement) => void): HTMLButtonElement {
  // `open`: a button that opens switches opens them from this one, by the thumb.
  const b = h('button', { type: 'button', class: 'bar-btn', onclick: () => (open ? open(b) : source.click()) }, word) as HTMLButtonElement;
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
