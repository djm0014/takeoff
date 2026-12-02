/**
 * Drawings (owner, Dec 2, 2026; sketches 11–14 on the UI canvas): the job's
 * sheets, each viewed on the phone (fit to the screen, pinch to zoom, turn the
 * phone for more room) or as it prints on 8½×11, at a real scale with a scale
 * bar and a title block (filler for now). Printing goes through a PDF made on
 * the phone and the share sheet (iPhone won't print from a home-screen app).
 * Notes on the drawings come next.
 */
import type { JobDoc } from '../data/model';
import { jobs } from '../data/storage';
import { h, icon, toast } from '../lib/dom';
import { pageSvg, previewSvg, fitOf } from '../drawings/page';
import { pagesToPdf } from '../drawings/pdf';
import { jobSheets, type Sheet } from '../drawings/sheets';
import { href } from '../router';
import { topbar } from './shell';
import { roomLine } from './jobSummary';

const PRINT = 'M6 9V3h12v6M6 18H4v-7h16v7h-2M7 14h10v7H7z';
const NEXT = 'M9 6l6 6-6 6';
const PREV = 'M15 6l-6 6 6 6';

const SHARE = 'M12 15V3M7.5 7.5L12 3l4.5 4.5M5 12v8h14v-8';

/** The PDF of these sheets, made on the phone, then shared (Print is in the share sheet). */
function pdfFlow(job: JobDoc, list: Sheet[], all: Sheet[], bar: HTMLElement, restore: () => void) {
  const name = `${job.job.name || 'Drawings'}${list.length === 1 ? ` ${list[0]!.code}` : ''}.pdf`.replace(/[\\/:*?"<>|]/g, '-');
  const status = h('span', { class: 'small muted dw-status' }, 'Making the PDF…');
  bar.replaceChildren(status);
  const line = roomLine(job);
  const svgs = list.map((s) => pageSvg(job, s, all.indexOf(s), all.length, line));
  void pagesToPdf(svgs, (i) => (status.textContent = `Making the PDF… page ${i + 1} of ${svgs.length}`)).then(
    (blob) => {
      const file = new File([blob], name, { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const canShare = typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] });
      // A second tap shares it: the share sheet only opens straight from a tap.
      const share = canShare
        ? h('button', {
            class: 'btn primary continue',
            type: 'button',
            onclick: () => {
              navigator.share({ files: [file], title: name }).catch((err: Error) => {
                if (err?.name !== 'AbortError') toast('Couldn’t open the share sheet. Try Open the PDF.', 'error');
              });
            },
          }, icon(SHARE), 'Print or send the PDF')
        : null;
      const open = h('a', { class: `btn${share ? '' : ' primary continue'}`, href: url, download: name, target: '_blank', rel: 'noopener' }, share ? 'Open' : 'Open the PDF');
      const back = h('button', { class: 'btn', type: 'button', onclick: () => { URL.revokeObjectURL(url); restore(); } }, 'Done');
      bar.replaceChildren(...([share, open, back] as (HTMLElement | null)[]).filter((x): x is HTMLElement => !!x));
    },
    (err: Error) => {
      toast(err?.message || 'The PDF couldn’t be made.', 'error');
      restore();
    },
  );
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
    const bar = h('div', { class: 'bottom-actions' });
    const restore = () =>
      bar.replaceChildren(h('button', { class: 'btn primary continue', type: 'button', disabled: !sheets.length, onclick: () => pdfFlow(job, sheets, sheets, bar, restore) }, icon(PRINT), 'PDF of all · 8½×11'));
    restore();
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
    // The page as it prints, the way it reads (a landscape sheet is turned on the paper).
    const pv = previewSvg(job, s, idx, sheets.length, roomLine(job));
    const holder = h('div', { class: 'pp-holder' });
    holder.innerHTML = pv.svg;
    const svg = holder.querySelector('svg');
    svg?.setAttribute('width', '100%');
    svg?.removeAttribute('height');
    view.replaceChildren(holder, h('p', { class: 'small muted', style: 'margin:6px 2px 0' }, pv.landscape ? 'Prints sideways on the page.' : 'Prints upright on the page.'));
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
  const bar = h('div', { class: 'bottom-actions' });
  const restore = () =>
    bar.replaceChildren(
      h('button', { class: 'btn primary continue', type: 'button', onclick: () => pdfFlow(job, [s], sheets, bar, restore) }, icon(PRINT), 'PDF of this sheet'),
      h('button', { class: 'btn', type: 'button', onclick: () => pdfFlow(job, sheets, sheets, bar, restore) }, 'All'),
    );
  restore();
  root.replaceChildren(topbar(`${s.code} · ${s.title}`, { back: href({ name: 'drawings', jobId }), home: href({ name: 'job', jobId }) }), main, bar);
}
