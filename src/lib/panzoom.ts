/**
 * Zoom and move around a drawing with fingers (owner, Dec 2, 2026: "I figured
 * zooming in would re render at a zoomed in scale ... I had envisioned a single
 * tap and drag to move around a zoomed in object"). The SVG's viewBox changes,
 * so lines and text redraw sharp at every size instead of enlarging a picture.
 *
 * Two fingers: pinch to zoom. One finger: drag to move. Double tap: zoom in
 * there, or back out to the whole drawing. A plain tap is passed on (with the
 * point in drawing coordinates), for placing a note.
 *
 * Nothing is redrawn under a finger on pointerdown (iPhone rule): only the
 * viewBox attribute changes, on move.
 */

export interface PanZoom {
  /** Back to the whole drawing. */
  reset(): void;
  /** Stop listening (the drawing is going away). */
  destroy(): void;
  readonly zoomed: boolean;
}

type VB = [number, number, number, number];

export type ViewBox = [number, number, number, number];

/**
 * `start`: the zoom to begin at (a screen that redraws its drawing keeps the
 * zoom it had); `onChange` hears every zoom and pan, to keep it.
 */
export function panZoom(svg: SVGSVGElement, opts: { onTap?: (x: number, y: number) => void; maxZoom?: number; start?: ViewBox | null; onChange?: (vb: ViewBox) => void; oneFinger?: () => boolean } = {}): PanZoom {
  const vb0 = (svg.getAttribute('viewBox') ?? '0 0 100 100').trim().split(/[\s,]+/).map(Number) as VB;
  let vb: VB = [...vb0];
  const maxZoom = opts.maxZoom ?? 10;
  const pts = new Map<number, { x: number; y: number }>();
  let start: { vb: VB; mid: { x: number; y: number }; dist: number } | null = null;
  let down: { x: number; y: number; t: number; moved: boolean } | null = null;
  let lastTap = 0;

  svg.style.touchAction = 'none';
  const apply = () => {
    svg.setAttribute('viewBox', vb.map((v) => Math.round(v * 1000) / 1000).join(' '));
    opts.onChange?.([...vb]);
  };

  /** Screen point → drawing point, for the viewBox as it is now. */
  const toSvg = (cx: number, cy: number) => {
    const r = svg.getBoundingClientRect();
    // preserveAspectRatio xMidYMid meet: one scale, centered.
    const s = Math.min(r.width / vb[2], r.height / vb[3]);
    const ox = r.left + (r.width - vb[2] * s) / 2;
    const oy = r.top + (r.height - vb[3] * s) / 2;
    return { x: vb[0] + (cx - ox) / s, y: vb[1] + (cy - oy) / s, s };
  };

  /** Keep the drawing in view: zoom between whole and maxZoom, no panning off the edge. */
  const clamp = (v: VB): VB => {
    const w = Math.min(vb0[2], Math.max(vb0[2] / maxZoom, v[2]));
    const h = (w * vb0[3]) / vb0[2];
    const x = Math.min(vb0[0] + vb0[2] - w, Math.max(vb0[0], v[0]));
    const y = Math.min(vb0[1] + vb0[3] - h, Math.max(vb0[1], v[1]));
    return [x, y, w, h];
  };
  /** Zoom by k about a drawing point. */
  const zoomAt = (base: VB, px: number, py: number, k: number): VB => {
    const w = base[2] / k;
    const h = base[3] / k;
    return clamp([px - ((px - base[0]) / base[2]) * w, py - ((py - base[1]) / base[3]) * h, w, h]);
  };

  const mid = () => {
    const a = [...pts.values()];
    return { x: (a[0]!.x + a[1]!.x) / 2, y: (a[0]!.y + a[1]!.y) / 2, d: Math.hypot(a[0]!.x - a[1]!.x, a[0]!.y - a[1]!.y) };
  };

  // A tap waiting for its click: the click is the event the phone trusts for raising the keyboard.
  let pendingTap: { x: number; y: number; t: number } | null = null;
  const onDown = (e: PointerEvent) => {
    // No mouse events after a touch: they'd take focus off a field the tap opens.
    e.preventDefault();
    svg.setPointerCapture?.(e.pointerId);
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 1) {
      down = { x: e.clientX, y: e.clientY, t: Date.now(), moved: false };
      start = { vb: [...vb], mid: { x: e.clientX, y: e.clientY }, dist: 0 };
    } else if (pts.size === 2) {
      const m = mid();
      start = { vb: [...vb], mid: { x: m.x, y: m.y }, dist: m.d };
      if (down) down.moved = true;
    }
  };
  const onMove = (e: PointerEvent) => {
    if (!pts.has(e.pointerId) || !start) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const r = svg.getBoundingClientRect();
    const s = Math.min(r.width / start.vb[2], r.height / start.vb[3]);
    if (pts.size >= 2) {
      const m = mid();
      const k = start.dist > 0 ? m.d / start.dist : 1;
      // Zoom about where the fingers started, then follow the fingers as they move.
      vb = start.vb;
      const p = toSvg(start.mid.x, start.mid.y);
      const z = zoomAt(start.vb, p.x, p.y, k);
      const s2 = Math.min(r.width / z[2], r.height / z[3]);
      vb = clamp([z[0] - (m.x - start.mid.x) / s2, z[1] - (m.y - start.mid.y) / s2, z[2], z[3]]);
    } else {
      // One finger can be someone else's (Measure aims with it): then only a pinch moves the drawing.
      if (opts.oneFinger && !opts.oneFinger()) return;
      const dx = e.clientX - start.mid.x;
      const dy = e.clientY - start.mid.y;
      if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) down.moved = true;
      if (!down?.moved) return;
      vb = clamp([start.vb[0] - dx / s, start.vb[1] - dy / s, start.vb[2], start.vb[3]]);
    }
    apply();
  };
  const onUp = (e: PointerEvent) => {
    pts.delete(e.pointerId);
    if (pts.size === 1) {
      // One finger left after a pinch: carry on dragging from here.
      const [p] = [...pts.values()];
      start = { vb: [...vb], mid: { x: p!.x, y: p!.y }, dist: 0 };
      return;
    }
    if (pts.size > 0) return;
    const d = down;
    start = null;
    down = null;
    if (!d || d.moved || Date.now() - d.t > 400) return;
    const now = Date.now();
    const p = toSvg(e.clientX, e.clientY);
    if (now - lastTap < 300) {
      // Double tap: in 2.5× there, or back to the whole drawing.
      lastTap = 0;
      vb = vb[2] < vb0[2] * 0.98 ? [...vb0] : zoomAt(vb, p.x, p.y, 2.5);
      apply();
      return;
    }
    lastTap = now;
    pendingTap = { x: p.x, y: p.y, t: now };
  };
  const onClick = () => {
    const t = pendingTap;
    pendingTap = null;
    if (t && Date.now() - t.t < 600) opts.onTap?.(t.x, t.y);
  };
  const onCancel = (e: PointerEvent) => {
    pts.delete(e.pointerId);
    if (!pts.size) {
      start = null;
      down = null;
    }
  };
  if (opts.start) {
    vb = clamp(opts.start);
    svg.setAttribute('viewBox', vb.map((v) => Math.round(v * 1000) / 1000).join(' '));
  }
  svg.addEventListener('pointerdown', onDown);
  svg.addEventListener('pointermove', onMove);
  svg.addEventListener('pointerup', onUp);
  svg.addEventListener('pointercancel', onCancel);
  svg.addEventListener('click', onClick);
  return {
    reset() {
      vb = [...vb0];
      apply();
    },
    destroy() {
      svg.removeEventListener('pointerdown', onDown);
      svg.removeEventListener('pointermove', onMove);
      svg.removeEventListener('pointerup', onUp);
      svg.removeEventListener('pointercancel', onCancel);
      svg.removeEventListener('click', onClick);
    },
    get zoomed() {
      return vb[2] < vb0[2] * 0.98;
    },
  };
}
