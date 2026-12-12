/**
 * Draw the room, full screen (owner, Dec 2, 2026): "a separate screen mode that
 * has no fields to input data except for when you input the wall dimension ...
 * I can see a vertical finger drag followed by a dimension input and the option
 * to add another, undo or close off after each stroke." And: "keeping it in the
 * orientation in which it is drawn is important ... one will likely position
 * themselves in a way that allows them to look into the room through the door
 * and draw it that way."
 *
 * Drag a stroke from anywhere: it snaps to up, down, left or right and starts
 * at the end of the last wall. Lift, and the number pad comes up for its
 * length. The first stroke sets which way wall 1 runs (Room.startHeading), so
 * the plan keeps the room the way it was drawn. Undo; ✓ Close when one more
 * wall gets back to the start; tap a wall's length to fix it. Square corners
 * only, for now.
 */
import type { JobDoc, Room, Wall } from '../data/model';
import { h, toast } from '../lib/dom';
import { formatInches, parseInches } from '../lib/inches';
import { keypadAttrs, keypadHeight, onKeypadChange } from '../lib/keypad';
import { setTape, tapeLength } from '../plan/toTile';
import { toTileChoice } from './toTileChoice';
import { deleteWall, insertWall, roomWalls } from '../plan/room';
import { closeHere, closing, lineUp, walkPath } from '../plan/walk';

const r2 = (v: number) => Math.round(v * 100) / 100;
const ft = (v: number) => formatInches(v, { mark: false, feet: v >= 24 });
/** Direction of a stroke, as a heading: 0 up, 90 right, 180 down, 270 left. */
const headingOf = (dx: number, dy: number) => (Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 90 : 270) : dy > 0 ? 180 : 0);
const vec = (hd: number): [number, number] => [[0, 1, 0, -1][hd / 90]!, [-1, 0, 1, 0][hd / 90]!];

export interface SketchOpts {
  doc: JobDoc;
  room: Room;
  /** Something changed: save. */
  changed: () => void;
  /** Leave the sketch (closed or not). */
  done: () => void;
}

export function openRoomSketch(o: SketchOpts): void {
  const { doc, room } = o;
  const walls = (): Wall[] => roomWalls(doc, room.id);
  /** The wall whose length is being typed. */
  let editing: Wall | null = null;
  /** Inches across the screen before the first wall gives a scale. */
  const FIRST_SPAN = 144;

  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'sketch-svg');
  const hint = h('p', { class: 'sketch-hint' });
  // One plain length box (owner, Dec 2: "9 foot 2" and "110 1/2" both): 9, ft, 2 → 9′-2″; 110, ½ → 110 ½″.
  // (A feet-only box hands off on "ft" or a fraction, which closed the pad here.)
  const input = h('input', { type: 'text', autocomplete: 'off', class: 'sketch-len', 'aria-label': 'Wall length', ...keypadAttrs() });
  const lenLabel = h('span', { class: 'sketch-len-label' });
  const readout = h('span', { class: 'sketch-readout' });
  const lenRow = h('label', { class: 'sketch-len-row', hidden: true }, lenLabel, input, readout);
  // Measured to tile (owner, Dec 12): the box keeps the tape's number; the wall adds the tile.
  const tileSlot = h('div', { class: 'sketch-tile', hidden: true });
  const howTo = h('p', { class: 'sketch-howto', hidden: true }, "Feet and inches: 9, ft, 2 for 9'-2″. Or inches: 110, ½. Done when it reads right.");
  const undoBtn = h('button', { class: 'btn', type: 'button' }, 'Undo');
  const closeBtn = h('button', { class: 'btn primary', type: 'button', hidden: true });
  const lineBtn = h('button', { class: 'btn sketch-line-up', type: 'button', hidden: true });
  // Tapping these mustn't take focus off the length (that closes the pad and hides them before the tap lands).
  for (const b of [lineBtn, closeBtn]) b.addEventListener('pointerdown', (e) => e.preventDefault());
  lineBtn.addEventListener('click', () => {
    const ws = walls();
    const L = lineUp(ws, room.startHeading ?? 0);
    const last = ws[ws.length - 1];
    if (!L || !last) return;
    last.length = L;
    const tape = tapeLength(last);
    input.value = ft(tape);
    readout.textContent = `= ${formatInches(tape, { feet: tape >= 24 })}`;
    if (editing) tileSlot.replaceChildren(tileFor(editing));
    o.changed();
    fit();
    paint();
  });
  const doneBtn = h('button', { class: 'sheet-done', type: 'button' }, 'Leave');
  const bar = h('div', { class: 'sketch-bar' }, undoBtn, h('span', { class: 'spacer' }), closeBtn);
  const top = h('div', { class: 'sketch-top' }, h('b', {}, 'Draw the room'), h('span', { class: 'spacer' }), doneBtn);
  const layer = h('div', { class: 'sketch', role: 'dialog', 'aria-label': 'Draw the room' }, top, hint, h('div', { class: 'sketch-canvas' }, svg), lenRow, tileSlot, howTo, h('div', { class: 'sketch-extra' }, lineBtn), bar);
  document.body.append(layer);
  document.documentElement.classList.add('sketching');
  // The number pad comes up from the bottom: the drawing shrinks above it instead of hiding under it.
  const offKeypad = onKeypadChange(() => {
    layer.style.bottom = `${keypadHeight()}px`;
    requestAnimationFrame(() => {
      fit();
      paint();
    });
  });

  /** Fit the view to what's drawn (or 12′ across before there's anything), with room to draw the next wall. */
  let vb: [number, number, number, number] = [-FIRST_SPAN / 2, -FIRST_SPAN / 2, FIRST_SPAN, FIRST_SPAN];
  const fit = () => {
    const ws = walls();
    const { pts } = walkPath(ws, room.startHeading ?? 0);
    const xs = pts.map((p) => p[0]);
    const ys = pts.map((p) => p[1]);
    const span = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys), 60);
    const pad = span * 0.45;
    const cx = (Math.max(...xs) + Math.min(...xs)) / 2;
    const cy = (Math.max(...ys) + Math.min(...ys)) / 2;
    const r = svg.getBoundingClientRect();
    const aspect = r.width && r.height ? r.width / r.height : 0.7;
    let w = span + 2 * pad;
    let hh = span + 2 * pad;
    if (w / hh < aspect) w = hh * aspect;
    else hh = w / aspect;
    vb = ws.length ? [cx - w / 2, cy - hh / 2, w, hh] : [-FIRST_SPAN * aspect / 2, -FIRST_SPAN / 2, FIRST_SPAN * aspect, FIRST_SPAN];
    svg.setAttribute('viewBox', vb.map(r2).join(' '));
  };

  const paint = () => {
    const ws = walls();
    const start = room.startHeading ?? 0;
    const { pts } = walkPath(ws, start);
    // Sized to the screen, not the drawing: lengths stay readable when the pad shrinks the drawing.
    const rect = svg.getBoundingClientRect();
    const ppu = rect.width && rect.height ? Math.min(rect.width / vb[2], rect.height / vb[3]) : 0;
    const fs = ppu ? 16 / ppu : vb[3] / 22;
    let s = '';
    ws.forEach((w, i) => {
      const p = pts[i]!;
      const q = pts[i + 1]!;
      const cur = w === editing;
      s += `<line class="sk-line${cur ? ' cur' : ''}" x1="${r2(p[0])}" y1="${r2(p[1])}" x2="${r2(q[0])}" y2="${r2(q[1])}"/>`;
      // The length, beside the wall: tap it to change it.
      const len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
      const n: [number, number] = [-(q[1] - p[1]) / len, (q[0] - p[0]) / len];
      const lp = [(p[0] + q[0]) / 2 - n[0] * fs * 1.2, (p[1] + q[1]) / 2 - n[1] * fs * 1.2];
      s += `<g class="sk-tag${cur ? ' cur' : ''}" data-wall="${w.id}"><circle cx="${r2(lp[0]!)}" cy="${r2(lp[1]!)}" r="${r2(fs * 1.55)}" class="sk-hit"/><text x="${r2(lp[0]!)}" y="${r2(lp[1]!)}" font-size="${r2(fs * 0.75)}" text-anchor="middle" dominant-baseline="central">${w.length > 0 ? ft(w.length) : '?'}</text></g>`;
    });
    // A faint crosshair through the start: the line the walls have to reach to close.
    if (ws.length >= 2) s = `<line class="sk-guide" x1="${r2(vb[0])}" y1="0" x2="${r2(vb[0] + vb[2])}" y2="0"/><line class="sk-guide" x1="0" y1="${r2(vb[1])}" x2="0" y2="${r2(vb[1] + vb[3])}"/>` + s;
    s += `<circle class="sk-start" cx="0" cy="0" r="${r2(fs * 0.55)}"/>`;
    const e = pts[pts.length - 1]!;
    s += `<circle class="sk-end" cx="${r2(e[0])}" cy="${r2(e[1])}" r="${r2(fs * 0.9)}"/>`;
    s += `<line class="sk-preview" x1="0" y1="0" x2="0" y2="0" visibility="hidden"/>`;
    svg.innerHTML = s;
    // Close only on a straight shot: this wall runs right to the start, or one wall straight across gets there.
    const last = ws[ws.length - 1];
    const here = last && last.length > 0 ? closeHere(ws, start) : null;
    const c = here ? null : closing(ws, 1 / 16, start);
    closeBtn.hidden = !here && !c;
    if (here) closeBtn.textContent = `✓ Close here (wall ${last!.number} to ${ft(here.length)})`;
    else if (c) closeBtn.textContent = `✓ Close (last wall across, ${ft(c.length)})`;
    // Line up the wall being typed with the start, so the next one can go straight across.
    const L = editing && editing === last ? lineUp(ws, start) : null;
    lineBtn.hidden = !L || Math.abs(L - (last?.length ?? 0)) < 1 / 32;
    if (L) lineBtn.textContent = `Line up with the start: ${ft(L)}`;
    undoBtn.disabled = !ws.length;
    hint.textContent = !ws.length
      ? 'Drag a line for the first wall, the way you see it from the door. Any direction: it snaps straight.'
      : editing && !(editing.length > 0)
        ? `How long is wall ${editing.number}? Type it on the pad.`
        : c
          ? 'Draw the next wall, or close the room.'
          : 'Drag from the dot for the next wall. Tap a length to fix it.';
  };

  const tileFor = (w: Wall) =>
    toTileChoice(w, () => {
      o.changed();
      fit();
      paint();
    });
  const edit = (w: Wall | null) => {
    editing = w;
    lenRow.hidden = !w;
    howTo.hidden = !w;
    tileSlot.replaceChildren(...(w ? [tileFor(w)] : []));
    tileSlot.hidden = !w;
    if (w) {
      lenLabel.textContent = `Wall ${w.number}`;
      const tape = tapeLength(w);
      input.value = tape > 0 ? ft(tape) : '';
      readout.textContent = tape > 0 ? `= ${formatInches(tape, { feet: tape >= 24 })}` : '';
      input.placeholder = 'e.g. 8\' 6';
      // Inside the finger's own event, so the number pad comes up.
      input.focus();
    } else input.blur();
    paint();
  };

  input.addEventListener('input', () => {
    if (!editing) return;
    const v = parseInches(input.value);
    input.setAttribute('aria-invalid', String(input.value.trim() !== '' && v === null));
    readout.textContent = v !== null && v > 0 ? `= ${formatInches(v, { feet: v >= 24 })}` : '';
    if (v === null || v <= 0) return;
    setTape(editing, Math.round(v * 16) / 16);
    tileSlot.replaceChildren(tileFor(editing));
    o.changed();
    fit();
    paint();
  });
  input.addEventListener('blur', () => {
    // Done typing: fit the drawing to the new size (not while a finger is down).
    if (editing && editing.length > 0) {
      editing = null;
      lenRow.hidden = true;
      howTo.hidden = true;
      tileSlot.hidden = true;
      fit();
      paint();
    }
  });

  /* ---------- strokes ---------- */
  let stroke: { x: number; y: number; id: number; tag: string | null } | null = null;
  const toSvg = (cx: number, cy: number) => {
    const m = svg.getScreenCTM();
    if (!m) return { x: 0, y: 0 };
    const p = new DOMPoint(cx, cy).matrixTransform(m.inverse());
    return { x: p.x, y: p.y };
  };
  svg.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    // A drag is a wall wherever it starts (even on a length); a short tap on a length opens it.
    stroke = { x: e.clientX, y: e.clientY, id: e.pointerId, tag: (e.target as Element).closest('[data-wall]')?.getAttribute('data-wall') ?? null };
    svg.setPointerCapture?.(e.pointerId);
  });
  svg.addEventListener('pointermove', (e) => {
    if (!stroke || e.pointerId !== stroke.id) return;
    const a = toSvg(stroke.x, stroke.y);
    const b = toSvg(e.clientX, e.clientY);
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const hd = headingOf(dx, dy);
    const len = Math.max(Math.abs(dx), Math.abs(dy));
    const ws = walls();
    const { pts } = walkPath(ws, room.startHeading ?? 0);
    const end = pts[pts.length - 1]!;
    const v = vec(hd);
    const line = svg.querySelector('.sk-preview');
    if (!line) return;
    line.setAttribute('x1', String(end[0]));
    line.setAttribute('y1', String(end[1]));
    line.setAttribute('x2', String(end[0] + v[0] * len));
    line.setAttribute('y2', String(end[1] + v[1] * len));
    line.setAttribute('visibility', 'visible');
  });
  const endStroke = (e: PointerEvent) => {
    if (!stroke || e.pointerId !== stroke.id) return;
    const a = toSvg(stroke.x, stroke.y);
    const b = toSvg(e.clientX, e.clientY);
    const px = Math.hypot(e.clientX - stroke.x, e.clientY - stroke.y);
    const tag = stroke.tag;
    stroke = null;
    svg.querySelector('.sk-preview')?.setAttribute('visibility', 'hidden');
    if (e.type === 'pointercancel') return;
    if (px < 24) {
      // A tap on a length: fix that wall.
      const w = tag && walls().find((x) => x.id === tag);
      if (w) edit(w);
      return;
    }
    const ws = walls();
    const last = ws[ws.length - 1];
    if (last && !(last.length > 0)) {
      toast(`Type wall ${last.number}'s length first.`);
      edit(last);
      return;
    }
    const hd = headingOf(b.x - a.x, b.y - a.y);
    const rough = Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y));
    if (!ws.length) {
      room.startHeading = hd;
    } else {
      const prev = ((room.startHeading ?? 0) + ws.slice(0, -1).reduce((t, w) => t + w.turn, 0)) % 360;
      let turn = (((hd - prev) % 360) + 360) % 360;
      if (turn === 270) turn = -90;
      if (turn !== 90 && turn !== -90) {
        toast(turn === 0 ? 'That runs on from the last wall: make that wall longer instead (tap its length).' : 'That goes back along the last wall. Draw the next wall around the corner.');
        return;
      }
      last!.turn = turn;
    }
    const w = insertWall(doc, room.id);
    w.turn = 90;
    w.length = 0;
    o.changed();
    fit();
    edit(w);
    input.placeholder = `about ${ft(Math.max(6, Math.round(rough / 6) * 6))}`;
  };
  svg.addEventListener('pointerup', endStroke);
  svg.addEventListener('pointercancel', endStroke);
  undoBtn.addEventListener('click', () => {
    const ws = walls();
    const last = ws[ws.length - 1];
    if (!last) return;
    deleteWall(doc, last.id);
    if (ws.length === 1) delete room.startHeading;
    editing = null;
    lenRow.hidden = true;
    o.changed();
    fit();
    paint();
  });
  closeBtn.addEventListener('click', () => {
    const ws = walls();
    const st = room.startHeading ?? 0;
    const here = closeHere(ws, st);
    if (here) {
      const last = ws[ws.length - 1]!;
      last.length = here.length;
      last.turn = here.back;
      o.changed();
      leave();
      return;
    }
    const c = closing(ws, 1 / 16, st);
    if (!c) return;
    ws[ws.length - 1]!.turn = c.side === 'right' ? 90 : -90;
    const w = insertWall(doc, room.id);
    w.length = c.length;
    w.turn = c.back;
    o.changed();
    leave();
  });
  const leave = () => {
    offKeypad();
    input.blur();
    layer.remove();
    document.documentElement.classList.remove('sketching');
    o.done();
  };
  doneBtn.addEventListener('click', leave);
  window.addEventListener('hashchange', () => layer.isConnected && leave(), { once: true });

  requestAnimationFrame(() => {
    fit();
    paint();
  });
  paint();
}
