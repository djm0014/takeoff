/**
 * Small DOM helpers. No framework: screens build their elements with `h()`
 * and re-render themselves when their data changes.
 */

import { inApp, shareFile } from './shareFile';

type Child = Node | string | number | null | undefined | false;
type Attrs = Record<string, string | number | boolean | null | undefined | EventListener>;

export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Attrs = {},
  ...children: (Child | Child[])[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === null || value === undefined || value === false) continue;
    if (key.startsWith('on') && typeof value === 'function') {
      el.addEventListener(key.slice(2).toLowerCase(), value);
    } else if (key === 'class') {
      el.className = String(value);
    } else if (value === true) {
      el.setAttribute(key, '');
    } else {
      el.setAttribute(key, String(value));
    }
  }
  for (const child of children.flat()) {
    if (child === null || child === undefined || child === false) continue;
    el.append(child instanceof Node ? child : String(child));
  }
  return el;
}

/** Inline SVG icon from a path string (24×24 viewBox, stroked). */
export function icon(d: string, label?: string): SVGSVGElement {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  if (label) {
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', label);
  } else {
    svg.setAttribute('aria-hidden', 'true');
  }
  const path = document.createElementNS(NS, 'path');
  path.setAttribute('d', d);
  svg.append(path);
  return svg;
}

export const ICONS = {
  back: 'M15 18l-6-6 6-6',
  lock: 'M7 11V8a5 5 0 0 1 10 0v3M5 11h14v10H5z',
  unlock: 'M7 11V8a5 5 0 0 1 9.6-2M5 11h14v10H5z',
  settings: 'M4 7h9M17 7h3M15 5v4M4 17h3M11 17h9M9 15v4',
  home: 'M3 11.5L12 4l9 7.5M5.5 9.8V20h4.5v-6h4v6h4.5V9.8',
  more: 'M12 6h.01M12 12h.01M12 18h.01',
  plus: 'M12 5v14M5 12h14',
  theme: 'M12 3a9 9 0 1 0 9 9 7 7 0 0 1-9-9z',
  expand: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
  collapse: 'M4 12h16',
  minimize: 'M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5',
  restore: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
  cart: 'M3 4h2.5l2.2 11h10.6l2-8H7M9.5 20h.01M17 20h.01',
  chevron: 'M9 6l6 6-6 6',
  send: 'M12 15V3M7.5 7.5L12 3l4.5 4.5M5 12v8h14v-8',
  // Landscape Build's tool column (Dec 3): a tape measure for dims, a point ring, an eye for back to viewing.
  tape: 'M3 7h11a4 4 0 0 1 4 4v2a4 4 0 0 1-4 4H3zM10.5 12a1.5 1.5 0 1 0 0 .01M18 15h3v2h-3M6 7v3M9 7v2',
  // Measure on the plan (Dec 15): a dimension line with its end ticks.
  measure: 'M4 12h16M4 8v8M20 8v8M8 10l-4 2 4 2M16 10l4 2-4 2',
  pointRing: 'M12 5a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM12 10.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  // More Build tools (Dec 4): undo, redo, labels on the drawing, a down arrow for the view picker.
  undo: 'M9 14L4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11',
  redo: 'M15 14l5-5-5-5M20 9H9.5a5.5 5.5 0 0 0 0 11H13',
  leaders: 'M4 3v18M2 7h4M2 17h4M8 7h2M13 7h2M18 7h2M8 17h2M13 17h2M18 17h2',
  label: 'M3 12.5V4h8.5l9 9-8.5 8.5zM7.5 8a.5.5 0 1 0 0 .01',
  down: 'M6 9l6 6 6-6',
  // Rotate the plan 90° (owner, Dec 7): a quarter turn clockwise.
  rotate: 'M20 12a8 8 0 1 1-2.34-5.66M20 4v4.5h-4.5',
  show: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
};

/**
 * The one way a sheet closes (owner, Dec 12: "all sheets close with the same done in the same
 * spot"): a plain Done at the right end of the sheet's top row. Plain, not orange: orange is the
 * next step. `label` is Cancel only where closing throws away what was typed (New job, Project).
 */
export function doneButton(onClick: () => void, label: 'Done' | 'Cancel' = 'Done'): HTMLElement {
  return h('button', { class: 'sheet-done', type: 'button', onclick: onClick }, label);
}

let toastTimer: ReturnType<typeof setTimeout> | undefined;

/**
 * A screen can take the messages itself (owner, Dec 19: the plan in Build shows them in its top row, not over the bar at
 * the bottom). It returns true when it showed one.
 */
let toastHost: ((message: string, kind: 'info' | 'error') => boolean) | null = null;
export function setToastHost(host: typeof toastHost): void {
  toastHost = host;
}

export function toast(message: string, kind: 'info' | 'error' = 'info'): void {
  if (toastHost?.(message, kind)) return;
  document.querySelector('.toast')?.remove();
  clearTimeout(toastTimer);
  const el = h('div', { class: `toast ${kind === 'error' ? 'error' : ''}`, role: 'status' }, message);
  document.body.append(el);
  toastTimer = setTimeout(() => el.remove(), kind === 'error' ? 6000 : 3000);
}

/** A "⋮" button that opens a small menu of actions. */
export function menuButton(label: string, actions: { label: string; danger?: boolean; run: () => void }[]): HTMLElement {
  const wrap = h('div', { class: 'menu-wrap' });
  const button = h(
    'button',
    { class: 'icon-btn', type: 'button', 'aria-label': label, 'aria-haspopup': 'menu', 'aria-expanded': 'false' },
    icon(ICONS.more),
  );
  let menu: HTMLElement | null = null;
  const close = () => {
    menu?.remove();
    menu = null;
    button.setAttribute('aria-expanded', 'false');
    document.removeEventListener('click', onDocClick, true);
  };
  const onDocClick = (e: Event) => {
    if (!wrap.contains(e.target as Node)) close();
  };
  button.addEventListener('click', () => {
    if (menu) return close();
    menu = h(
      'div',
      { class: 'menu', role: 'menu' },
      actions.map((a) =>
        h(
          'button',
          {
            type: 'button',
            role: 'menuitem',
            class: a.danger ? 'danger' : '',
            onclick: () => {
              close();
              a.run();
            },
          },
          a.label,
        ),
      ),
    );
    wrap.append(menu);
    button.setAttribute('aria-expanded', 'true');
    document.addEventListener('click', onDocClick, true);
  });
  wrap.append(button);
  return wrap;
}

/** Save text as a file on the device. In the iPhone app, the share sheet (Save to Files, AirDrop, Mail). */
export function downloadText(fileName: string, text: string, type = 'application/json'): void {
  if (inApp()) {
    void shareFile(fileName, text, type).catch(() => toast('Couldn’t open the share sheet. Try again.', 'error'));
    return;
  }
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = h('a', { href: url, download: fileName });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Ask the user to pick a file and return its text, or null if they cancel. */
export function pickTextFile(accept = '.json,application/json,text/plain'): Promise<string | null> {
  return new Promise((resolve) => {
    // On the page, not floating loose: iPhone (home-screen app especially) can drop a file field
    // that isn't on the page before the file comes back, and the pick then does nothing (owner, Dec 28).
    const input = h('input', { type: 'file', accept, style: 'position:fixed; left:-9999px; opacity:0' });
    document.body.append(input);
    let settled = false;
    const finish = (text: string | null) => {
      if (settled) return;
      settled = true;
      input.remove();
      resolve(text);
    };
    const read = () => {
      const file = input.files?.[0];
      if (!file) return finish(null);
      // FileReader as well as file.text(): older iPhones read with it only.
      const r = new FileReader();
      r.onload = () => finish(typeof r.result === 'string' ? r.result : null);
      r.onerror = () => finish(null);
      r.readAsText(file);
    };
    input.addEventListener('change', read);
    input.addEventListener('cancel', () => finish(null));
    input.click();
  });
}

/**
 * Send text from the phone: the share sheet (Messages, Mail, …) where there is
 * one, otherwise copied for pasting. Call it from the tap itself (iPhone Safari
 * only opens the share sheet from a tap).
 */
export async function shareText(title: string, text: string): Promise<void> {
  if (navigator.share) {
    try {
      await navigator.share({ text });
      return;
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') return;
    }
  }
  try {
    await navigator.clipboard.writeText(text);
    toast(`${title} copied. Paste it into a text.`);
  } catch {
    toast('Could not copy on this phone.', 'error');
  }
}
