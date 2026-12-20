/**
 * One Build for every screen (owner, Dec 20: "the build tool should be universal and share all characteristics across
 * the app"; design rule 13). The floor plan's Build, made one shared part, so the floor plan, a wall's Existing / Demo /
 * Framing / Design and the vanity layout work the same way:
 *
 * - `buildRow`: the drawing's top row in Build is the tool row (Dec 19). While a tool is on, its words and buttons sit
 *   there (same 40px), the view's name and Exit stepping aside; the app's messages show there for a moment.
 * - `buildCard`: a card opened in Build (Dec 19–20): its name in the row with Undo on the left and Done on the right;
 *   one height for every card; the drawing and its orange outline fit in the room left above it.
 *
 * The screen keeps its own drawing and decides what each tool says; this part only lays it out the one way.
 */
import { h, setToastHost } from '../lib/dom';

/** What the row shows: the words, and a button at each end. */
export type ToolRow = { text: string; left?: [string, () => void]; right?: [string, () => void] };

export interface BuildRow {
  /** The row itself; goes in the card's `.plan-head`, after the view's name and the tools. */
  readonly el: HTMLElement;
  /** Its words (a screen with words of its own, like a bulkhead's outline, writes them in `custom`). */
  readonly word: HTMLElement;
  readonly tool: ToolRow | null;
  /** A message is showing (it goes back to the tool's words after). */
  readonly flashing: boolean;
  show(t: ToolRow | null): void;
  paint(): void;
  /** A message for a moment, if the row shows; false when it doesn't (the caller shows it its own way). */
  flash(message: string, kind: 'info' | 'error'): boolean;
  /** Build, upright: the row is on screen. */
  shows(): boolean;
  /** The app's messages come to this row while the screen is open. */
  takeMessages(): void;
}

export function buildRow(o: {
  /** The drawing's card (`.plan-card.has-head`, with a `.plan-head`); asked for when needed (made after the row). */
  card: () => HTMLElement;
  build: () => boolean;
  /** More things between the words and the right button (the floor plan's "Last side" box). */
  extra?: HTMLElement[];
  /** Words of the screen's own for the current tool; true when it wrote them. */
  custom?: () => boolean;
}): BuildRow {
  const word = h('span', { class: 'tip-text' });
  const left = h('button', { class: 'tip-btn', type: 'button', hidden: true }) as HTMLButtonElement;
  const right = h('button', { class: 'tip-btn', type: 'button', hidden: true }) as HTMLButtonElement;
  const el = h('div', { class: 'head-tip', hidden: true, role: 'status' }, left, word, ...(o.extra ?? []), right);
  let tool: ToolRow | null = null;
  let flashing = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const setBtn = (b: HTMLButtonElement, v?: [string, () => void]) => {
    b.hidden = !v;
    b.textContent = v?.[0] ?? '';
    b.onclick = v ? () => v[1]() : null;
  };
  const shows = () => {
    const c = o.card();
    const head = c.querySelector<HTMLElement>('.plan-head');
    return o.build() && c.isConnected && !!head && getComputedStyle(head).display !== 'none';
  };
  const row: BuildRow = {
    el,
    word,
    get tool() {
      return tool;
    },
    get flashing() {
      return flashing;
    },
    show(t) {
      tool = t;
      row.paint();
    },
    paint() {
      const on = !!tool || flashing;
      el.hidden = !on;
      o.card().classList.toggle('outlining-head', on);
      setBtn(left, tool?.left);
      setBtn(right, tool?.right);
      if (flashing) return;
      word.classList.remove('msg', 'err');
      if (o.custom?.()) return;
      for (const x of o.extra ?? []) x.hidden = true;
      if (tool) {
        word.textContent = tool.text;
        word.hidden = false;
      }
    },
    flash(message, kind) {
      if (!shows()) return false;
      clearTimeout(timer);
      flashing = true;
      word.textContent = message;
      word.hidden = false;
      for (const x of o.extra ?? []) x.hidden = true;
      word.classList.toggle('err', kind === 'error');
      word.classList.toggle('msg', kind !== 'error');
      row.paint();
      timer = setTimeout(() => {
        flashing = false;
        row.paint();
      }, kind === 'error' ? 4000 : 2600);
      return true;
    },
    shows,
    takeMessages() {
      setToastHost((m, k) => row.flash(m, k));
      window.addEventListener('hashchange', () => setToastHost(null), { once: true });
    },
  };
  return row;
}

export interface BuildCard {
  /**
   * The card is showing `title` (or the add grid's words): in upright Build its name, Undo and Done go in the row and
   * the card takes the shared height. Call after the card is drawn. Returns whether it's in the row.
   */
  sync(title: string, done: () => void): boolean;
  /** The card closed: the row goes back to what it showed; the drawing to its own size. */
  closed(): void;
  /** The drawing fits the room above the card (call when the card or the screen changes size). */
  fit(): void;
}

export function buildCard(o: {
  row: BuildRow;
  /** The card (`.edit-sheet`). */
  sheet: HTMLElement;
  /** The drawing's box and its card (the orange outline). */
  svgWrap: HTMLElement;
  card: HTMLElement;
  build: () => boolean;
  landscape: MediaQueryList;
  undo: () => void;
  /** After the drawing's size changed (the floor plan resizes its touch areas). */
  onFit?: () => void;
}): BuildCard {
  let mine: ToolRow | null = null;
  const upright = () => o.build() && !o.landscape.matches;
  const card: BuildCard = {
    sync(title, done) {
      const inRow = o.row.shows();
      o.sheet.classList.toggle('in-row', inRow);
      if (inRow) {
        if (!mine || o.row.tool !== mine) {
          // Undo opposite Done (owner, Dec 20): the Build bar's Undo is under the card.
          mine = { text: title, left: ['Undo', () => o.undo()], right: ['Done', done] };
          o.row.show(mine);
        } else {
          mine.text = title;
          mine.right = ['Done', done];
          o.row.paint();
        }
      } else if (mine && o.row.tool === mine) {
        o.row.show(null);
        mine = null;
      }
      card.fit();
      return inRow;
    },
    closed() {
      if (mine && o.row.tool === mine) o.row.show(null);
      mine = null;
      card.fit();
    },
    fit() {
      const off = () => {
        o.svgWrap.classList.remove('fit-above');
        o.svgWrap.style.removeProperty('--fit-h');
      };
      if (!upright() || o.sheet.hidden || !o.svgWrap.isConnected) off();
      else {
        // Always the room above the card (Dec 19: the drawing's own height reads back stale, so don't compare).
        const top = window.innerHeight - (parseFloat(getComputedStyle(o.sheet).bottom) || 0) - o.sheet.offsetHeight;
        const r = o.svgWrap.getBoundingClientRect();
        const below = o.card.getBoundingClientRect().bottom - r.bottom; // the card's padding and border under the drawing
        const room = Math.round(top - r.top - below - 6);
        o.svgWrap.style.setProperty('--fit-h', `${Math.max(150, room)}px`);
        o.svgWrap.classList.add('fit-above');
      }
      o.onFit?.();
    },
  };
  return card;
}
