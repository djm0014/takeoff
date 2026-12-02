/**
 * Drawings (owner, Dec 2, 2026; sketches 11–14 on the UI canvas): the job's
 * sheets, each viewed on the phone (fit to the screen, pinch to zoom, turn the
 * phone for more room) or as it prints on 8½×11, at a real scale with a scale
 * bar and a title block (filler for now). Print one sheet or all of them.
 * Notes on the drawings come next.
 */
import type { JobDoc } from '../data/model';
import { jobs } from '../data/storage';
import { h, icon, toast } from '../lib/dom';
import { fitSheet, jobSheets, viewBoxOf, type Fit, type Sheet } from '../drawings/sheets';
import { href } from '../router';
import { topbar } from './shell';
import { roomLine } from './jobSummary';

const PRINT = 'M6 9V3h12v6M6 18H4v-7h16v7h-2M7 14h10v7H7z';
const NEXT = 'M9 6l6 6-6 6';
const PREV = 'M15 6l-6 6 6 6';

const fitOf = (s: Sheet): Fit => {
  const [, , w, hh] = viewBoxOf(s.svg);
  return fitSheet(w, hh);
};

/** One printed page: the drawing at its scale, the sheet's name and scale bar, and the title block. */
function pageEl(doc: JobDoc, s: Sheet, i: number, n: number): HTMLElement {
  const f = fitOf(s);
  const draw = h('div', { class: `pp-svg ${s.wrap}`, style: `width:${f.w.toFixed(3)}in;height:${f.h.toFixed(3)}in` });
  draw.innerHTML = s.svg;
  // Scale bar: 0, 1′, 2′, 4′ at the sheet's scale.
  const ft = f.perFoot;
  const bar = h('div', { class: 'pp-bar' });
  bar.innerHTML = `<svg viewBox="0 0 48 4" width="${(4 * ft).toFixed(3)}in" height="0.1in" preserveAspectRatio="none"><rect x="0" y="0" width="12" height="4" fill="#111"/><rect x="12" y="0" width="12" height="4" fill="#fff" stroke="#111" stroke-width="0.4"/><rect x="24" y="0" width="24" height="4" fill="#111"/></svg>`;
  const marks = h('div', { class: 'pp-marks', style: `width:${(4 * ft).toFixed(3)}in` }, h('span', { style: 'left:0' }, '0'), h('span', { style: `left:${25}%` }, '1′'), h('span', { style: 'left:50%' }, '2′'), h('span', { style: 'left:100%' }, '4′'));
  const line = roomLine(doc);
  const today = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const tb = h(
    'div',
    { class: 'pp-tb' },
    h(
      'div',
      { class: 'pp-gen' },
      h('b', {}, 'GENERAL'),
      h('p', {}, 'Positions along a wall are from its left corner, as faced from inside the room. Heights are above the finished floor (AFF). Written dimensions govern: don’t scale a reprint.'),
    ),
    h(
      'div',
      { class: 'pp-id' },
      h('b', { class: 'pp-job' }, doc.job.name.toUpperCase()),
      h('span', {}, [doc.job.address, doc.job.client].filter(Boolean).join(' · ') || 'Address · Client'),
      line ? h('span', {}, line) : null,
      h('span', { class: 'pp-filler' }, doc.job.contractor || 'Company name · phone · license'),
      h('span', {}, today),
      h('span', { class: 'pp-sheetno' }, `${s.code} · sheet ${i + 1} of ${n}`),
    ),
  );
  const drawCol = h(
    'div',
    { class: 'pp-draw' },
    h('div', { class: 'pp-head' }, h('b', {}, s.code), ' ', s.title.toUpperCase()),
    h('div', { class: 'pp-art' }, draw),
    h('div', { class: 'pp-scale' }, h('div', {}, bar, marks), h('span', {}, `${f.label} on 8½×11 · print at Actual size (100%)`)),
  );
  return h('div', { class: `pp ${f.orientation}` }, h('div', { class: 'pp-in' }, h('div', { class: 'pp-frame' }, drawCol, tb)));
}

/** Print these sheets: letter pages in a print-only layer, then the phone's print screen. */
function printSheets(doc: JobDoc, list: Sheet[], all: Sheet[]) {
  document.getElementById('print-root')?.remove();
  const root = h('div', { id: 'print-root' }, list.map((s) => pageEl(doc, s, all.indexOf(s), all.length)));
  document.body.append(root);
  // Hidden on screen; cleared when leaving the screen (not on afterprint: some phones fire it before printing).
  window.addEventListener('hashchange', () => root.remove(), { once: true });
  try {
    window.print();
  } catch {
    toast('This phone wouldn’t open printing from the app. Open the site in Safari and print from there.', 'error');
  }
}

export async function renderDrawings(root: HTMLElement, jobId: string, sheetCode?: string): Promise<void> {
  let doc: JobDoc | null = null;
  try {
    doc = await jobs().get(jobId);
  } catch {
    toast('Could not open that job.', 'error');
  }
  if (!doc) {
    root.replaceChildren(topbar('Job not found', { back: href({ name: 'jobs' }) }), h('main', {}, h('p', { class: 'empty' }, 'That job is not saved on this phone.')));
    return;
  }
  const job = doc;
  const sheets = jobSheets(job);

  /* ---------- the list ---------- */
  if (!sheetCode) {
    const cards = sheets.map((s) => {
      const thumb = h('span', { class: `dw-thumb ${s.wrap}` });
      thumb.innerHTML = s.svg;
      const f = fitOf(s);
      return h(
        'a',
        { class: 'dw-card', href: href({ name: 'drawings', jobId, sheet: s.code }) },
        thumb,
        h('span', { class: 'dw-body' }, h('b', { class: 'dw-code' }, s.code), h('b', {}, s.title), h('span', {}, `${s.sub} · ${f.label}, ${f.orientation}`)),
        icon(NEXT),
      );
    });
    const main = h(
      'main',
      { class: 'stack dw-main' },
      h('p', { class: 'small muted', style: 'margin:0' }, 'Made from the job as it stands, so they’re always up to date. Tap a sheet to see it full size.'),
      sheets.length ? h('div', { class: 'dw-list' }, cards) : h('p', { class: 'empty' }, 'Draw the room on the floor plan first. The plan and elevations show up here as you go.'),
      h('p', { class: 'small muted' }, 'Elevations come from every wall with a vanity or a finished tile layout. Notes on the drawings are coming next.'),
    );
    const bar = h(
      'div',
      { class: 'bottom-actions' },
      h('button', { class: 'btn primary continue', type: 'button', disabled: !sheets.length, onclick: () => printSheets(job, sheets, sheets) }, icon(PRINT), `Print all · 8½×11`),
    );
    root.replaceChildren(topbar('Drawings', { back: href({ name: 'job', jobId }) }), main, bar);
    return;
  }

  /* ---------- one sheet ---------- */
  const idx = sheets.findIndex((s) => s.code === sheetCode);
  const s = sheets[idx];
  if (!s) {
    root.replaceChildren(topbar('Sheet not found', { back: href({ name: 'drawings', jobId }) }), h('main', {}, h('p', { class: 'empty' }, 'That sheet isn’t in this job any more.')));
    return;
  }
  let paper = false;
  const view = h('div', { class: 'dw-view' });
  const seg = h('div', { class: 'seg dw-seg', role: 'group', 'aria-label': 'Show' });
  const paint = () => {
    seg.replaceChildren(
      h('button', { type: 'button', 'aria-pressed': String(!paper), onclick: () => { paper = false; paint(); } }, 'Screen'),
      h('button', { type: 'button', 'aria-pressed': String(paper), onclick: () => { paper = true; paint(); } }, 'Paper 8½×11'),
    );
    if (!paper) {
      const d = h('div', { class: `dw-screen ${s.wrap}` });
      d.innerHTML = s.svg;
      view.replaceChildren(d, h('p', { class: 'small muted', style: 'margin:6px 2px 0' }, 'Pinch to zoom. Turn the phone sideways for more room.'));
      return;
    }
    // The page as it prints, scaled down to the screen.
    const page = pageEl(job, s, idx, sheets.length);
    page.classList.add('preview');
    const holder = h('div', { class: 'pp-holder' }, page);
    view.replaceChildren(holder);
    requestAnimationFrame(() => {
      const land = page.classList.contains('landscape');
      const wPx = (land ? 11 : 8.5) * 96;
      const hPx = (land ? 8.5 : 11) * 96;
      const k = holder.clientWidth / wPx;
      page.style.transform = `scale(${k})`;
      holder.style.height = `${hPx * k}px`;
    });
  };
  paint();
  const nav = h(
    'div',
    { class: 'dw-nav' },
    idx > 0 ? h('a', { class: 'btn small-btn', href: href({ name: 'drawings', jobId, sheet: sheets[idx - 1]!.code }) }, icon(PREV), sheets[idx - 1]!.code) : h('span', {}),
    h('span', { class: 'small muted' }, `${idx + 1} of ${sheets.length}`),
    idx < sheets.length - 1 ? h('a', { class: 'btn small-btn', href: href({ name: 'drawings', jobId, sheet: sheets[idx + 1]!.code }) }, sheets[idx + 1]!.code, icon(NEXT)) : h('span', {}),
  );
  const main = h('main', { class: 'stack dw-main' }, seg, view, nav);
  const bar = h('div', { class: 'bottom-actions' }, h('button', { class: 'btn primary continue', type: 'button', onclick: () => printSheets(job, [s], sheets) }, icon(PRINT), 'Print this sheet'), h('button', { class: 'btn', type: 'button', onclick: () => printSheets(job, sheets, sheets) }, 'Print all'));
  root.replaceChildren(topbar(`${s.code} · ${s.title}`, { back: href({ name: 'drawings', jobId }), home: href({ name: 'job', jobId }) }), main, bar);
  window.addEventListener('resize', () => paper && paint(), { once: true });
}
