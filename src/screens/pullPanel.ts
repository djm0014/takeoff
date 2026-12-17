/**
 * The panel along the bottom (owner, Dec 16): the drawing fills the screen above a panel you pull up, like a map
 * app. Two stops, low (one line) and half ("limit the checks card to the mid level"); drag it (it follows the thumb
 * every frame, then glides to a stop), flick it, or tap its top line. Phone upright only; viewing and Build. Shared
 * by the floor plan and the wall screens: the screen's own column (`.plan-side`) becomes the panel.
 */
import { h } from '../lib/dom';

export type Stop = 'low' | 'half';

export interface PullPanelOpts {
  /** The column under the drawing; it becomes the panel (a getter: the column holds the panel's top line). */
  side: () => HTMLElement;
  /** The drawing's box and its card: the drawing gets what's left above the panel. */
  svgWrap: HTMLElement;
  card: HTMLElement;
  /** The bar the panel sits on (the views bar while viewing, the Build bar in Build). */
  bottom: () => HTMLElement | null;
  /** Lines under the drawing (placing, measuring) that take their room from it. */
  under?: () => HTMLElement[];
  /** Whether the panel is on right now (upright, a drawing to show, nothing else in the way). */
  on: () => boolean;
  /** The screen's own layout, run again once a turn of the phone has settled. */
  relayout?: () => void;
}

export interface PullPanel {
  /** The top line: grab bar and one line of text. Put it first in the column. */
  peek: HTMLElement;
  /** What the top line says. */
  setLine(...nodes: (Node | string)[]): void;
  readonly stop: Stop;
  /** Lay out the panel and the drawing; false when the panel is off (the screen lays itself out). */
  layout(): boolean;
}

const LOW = 58;

export function pullPanel(o: PullPanelOpts): PullPanel {
  let stop: Stop = 'low';
  const word = h('span', { class: 'pk-line' });
  const peek = h('button', { class: 'panel-peek', type: 'button', 'aria-label': 'Show more under the drawing' }, h('span', { class: 'pk-grab', 'aria-hidden': 'true' }), word);
  const html = document.documentElement;

  const half = () => Math.round((window.visualViewport?.height ?? window.innerHeight) * 0.46);
  const heightOf = (st: Stop) => (st === 'low' ? LOW : half());
  /** The bar under the panel and its gap at the bottom of the screen. */
  const below = () => {
    const r = o.bottom()?.getBoundingClientRect();
    return r && r.height ? window.innerHeight - r.top + 6 : 80;
  };
  /** The drawing's height for a panel height: measured from where things sit, so the card ends just above the panel. */
  const roomFor = (ph: number): number => {
    const svgTop = o.svgWrap.getBoundingClientRect().top;
    const cardBelow = o.card.getBoundingClientRect().bottom - o.svgWrap.getBoundingClientRect().bottom;
    const under = (o.under?.() ?? []).reduce((n, el) => n + (el.hidden ? 0 : el.offsetHeight + 8), 0);
    return Math.round(Math.max(70, window.innerHeight - below() - ph - 10 - svgTop - cardBelow - under));
  };
  const apply = (ph: number) => {
    html.style.setProperty('--panel-h', `${Math.round(ph)}px`);
    o.svgWrap.style.height = `${roomFor(ph)}px`;
  };
  let lowTimer = 0;
  const setStop = (st: Stop) => {
    stop = st;
    html.classList.remove('panel-dragging');
    clearTimeout(lowTimer);
    // Going low: keep the contents while it glides down, then trim to the one line.
    if (st === 'low') lowTimer = window.setTimeout(() => (html.dataset.panel = stop), 230);
    else html.dataset.panel = st;
    apply(heightOf(st));
    if (st !== 'low') o.side().scrollTop = 0;
  };

  let drag: { y: number; h: number; moved: boolean; last: { y: number; t: number }[] } | null = null;
  let frame = 0;
  peek.addEventListener('pointerdown', (e) => {
    drag = { y: e.clientY, h: o.side().getBoundingClientRect().height, moved: false, last: [{ y: e.clientY, t: e.timeStamp }] };
    peek.setPointerCapture(e.pointerId);
  });
  peek.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dy = drag.y - e.clientY;
    if (!drag.moved && Math.abs(dy) > 4) {
      drag.moved = true;
      html.classList.add('panel-dragging');
      clearTimeout(lowTimer);
      if (html.dataset.panel === 'low') html.dataset.panel = 'half'; // show what's coming up under the line
    }
    if (!drag.moved) return;
    drag.last.push({ y: e.clientY, t: e.timeStamp });
    if (drag.last.length > 5) drag.last.shift();
    const want = Math.max(LOW, Math.min(half(), drag.h + dy));
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => apply(want));
  });
  const end = (e: PointerEvent) => {
    if (!drag) return;
    const d = drag;
    drag = null;
    cancelAnimationFrame(frame);
    if (!d.moved) return setStop(stop === 'low' ? 'half' : 'low');
    const hNow = Math.max(LOW, Math.min(half(), d.h + (d.y - e.clientY)));
    const a = d.last[0]!;
    const b = d.last[d.last.length - 1]!;
    const v = b.t > a.t ? (a.y - b.y) / (b.t - a.t) : 0; // px per ms, up is positive
    if (Math.abs(v) > 0.45) return setStop(v > 0 ? 'half' : 'low');
    setStop(Math.abs(half() - hNow) < Math.abs(LOW - hNow) ? 'half' : 'low');
  };
  peek.addEventListener('pointerup', end);
  peek.addEventListener('pointercancel', end);
  // Turning the phone (owner, Dec 17, a screen recording: Build sideways, Exit, turn upright, and nothing answered a
  // tap until a swipe back): iPhone Safari reports the new size late and keeps the old scroll under a locked page.
  // Lay out again once the turn has settled; the panel's layout puts the page back at the top.
  let settle = 0;
  const onTurn = () => {
    clearTimeout(settle);
    settle = window.setTimeout(() => {
      o.relayout?.();
      settle = window.setTimeout(() => o.relayout?.(), 350);
    }, 250);
  };
  window.addEventListener('orientationchange', onTurn);
  window.addEventListener('resize', onTurn);
  window.addEventListener(
    'hashchange',
    () => {
      html.classList.remove('plan-panel');
      window.removeEventListener('orientationchange', onTurn);
      window.removeEventListener('resize', onTurn);
      clearTimeout(settle);
    },
    { once: true },
  );

  return {
    peek,
    setLine: (...nodes) => word.replaceChildren(...nodes),
    get stop() {
      return stop;
    },
    layout() {
      const on = o.on();
      html.classList.toggle('plan-panel', on);
      if (!on) return false;
      // A locked page (the panel's) must sit at the top: anything left scrolled throws taps off on iPhone.
      if (window.scrollY || document.documentElement.scrollTop) window.scrollTo(0, 0);
      html.dataset.panel = stop;
      html.style.setProperty('--panel-bottom', `${below()}px`);
      apply(heightOf(stop));
      html.style.scrollPaddingTop = '';
      return true;
    },
  };
}

/**
 * The top line copies a screen's one-line status (the wall screens' "Nothing comes out on this wall yet", the
 * vanity's first check) and its dot, so the line is the same thing the screen already said under the drawing.
 */
export function mirrorLine(pp: PullPanel, line: HTMLElement): void {
  const copy = () => {
    const dot = line.querySelector('.dot');
    const text = line.querySelector('.cl-text')?.textContent ?? line.textContent ?? '';
    const more = line.querySelector('.cl-more')?.textContent;
    const bad = dot?.classList.contains('bad') ? 'pk-bad' : dot?.classList.contains('warn') ? 'pk-warn' : '';
    pp.setLine(h('b', { class: bad }, text.trim()), ...(more ? [h('span', {}, ` · ${more}`)] : []));
  };
  new MutationObserver(copy).observe(line, { childList: true, subtree: true, characterData: true, attributes: true });
  copy();
}
