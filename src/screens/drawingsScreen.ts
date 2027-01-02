/**
 * Drawings (owner, Dec 2, 2026; sketches 11–14 on the UI canvas): the job's
 * sheets, each viewed on the phone (fit to the screen, pinch to zoom, turn the
 * phone for more room) or as it prints (8½×11 up to 24×36, at a real scale
 * with a scale bar or to fit; Dec 11), with the title block from Settings. Printing goes through a PDF made on
 * the phone and the share sheet (iPhone won't print from a home-screen app).
 * Notes (Dec 2): tap + Note, then the spot; a numbered bubble pinned to the
 * room, resolved and archived like the punch list. Zoom is the app's own:
 * pinch, drag with one finger, double tap.
 */
import type { JobDoc } from '../data/model';
import { canShareFile, inApp, shareFile } from '../lib/shareFile';
import { jobs } from '../data/storage';
import { h, icon, toast, doneButton } from '../lib/dom';
import { autosave } from '../lib/autosave';
import { panZoom, type PanZoom } from '../lib/panzoom';
import { newPunch } from '../parts/punch';
import { pageSvg, previewSvg, fitOf } from '../drawings/page';
import { archiveResolved, bubblesSvg, fromDrawing, groupNotes, newNote, notesOf, onSpot, toDrawing, type DrawNote } from '../drawings/notes';
import { pagesToPdf } from '../drawings/pdf';
import { loadPaper, paperOf, PAPERS, SCALE_MODES, type PaperKey, type PaperSettings } from '../settings/paper';
import { inSet as isInSet, jobSheets, notesSheet, setInSet, viewBoxOf, type Sheet } from '../drawings/sheets';
import { href } from '../router';
import { topbar } from './shell';
import { roomLine } from './jobSummary';

const PRINT = 'M6 9V3h12v6M6 18H4v-7h16v7h-2M7 14h10v7H7z';
const NEXT = 'M9 6l6 6-6 6';
const PREV = 'M15 6l-6 6 6 6';

const SHARE = 'M12 15V3M7.5 7.5L12 3l4.5 4.5M5 12v8h14v-8';

/** The sheets, with the notes page when there are open notes. */
function allSheets(job: JobDoc): Sheet[] {
  const sheets = jobSheets(job);
  const n1 = notesSheet(sheets, groupNotes(notesOf(job)).open.length);
  return n1 ? [...sheets, n1] : sheets;
}

/** Where a note is, for the notes page: the sheet it shows on. */
const whereOf = (all: Sheet[]) => (x: DrawNote) =>
  all
    .filter((s) => (s.kind === 'plan' || s.wallId) && onSpot(x.anchor, s.frame.spot))
    .map((s) => s.code)
    .join(', ') || (x.anchor.on === 'plan' ? 'plan' : 'a wall');

/** Paper and scale for this set only (owner, Dec 11): starts from Settings, kept while the app is open. */
let forSet: { jobId: string; p: PaperSettings } | null = null;
const paperFor = (jobId: string): PaperSettings => (forSet?.jobId === jobId ? forSet.p : loadPaper());

/** Paper size and Standard scale / To fit, for this set. */
function paperPicker(jobId: string, onChange: () => void): HTMLElement {
  const p = paperFor(jobId);
  const set = (next: PaperSettings) => {
    forSet = { jobId, p: next };
    onChange();
  };
  const sel = h('select', { class: 'dw-paper-size', 'aria-label': 'Paper size' }, ...PAPERS.map((x) => h('option', { value: x.key, selected: x.key === p.paper }, x.label))) as HTMLSelectElement;
  sel.addEventListener('change', () => set({ ...p, paper: sel.value as PaperKey }));
  const seg = h(
    'div',
    { class: 'seg dw-paper-mode', role: 'group', 'aria-label': 'Scale' },
    ...SCALE_MODES.map((m) => h('button', { type: 'button', 'aria-pressed': String(p.mode === m.key), onclick: () => set({ ...p, mode: m.key }) }, m.label)),
  );
  const usual = loadPaper();
  const same = usual.paper === p.paper && usual.mode === p.mode;
  return h(
    'div',
    { class: 'dw-paper' },
    h('div', { class: 'row' }, sel, seg),
    h('p', { class: 'small muted', style: 'margin:4px 2px 0' }, same ? 'Your usual paper, from Settings. Change it here for this set only.' : 'For this set only. Your usual is set in Settings.'),
  );
}

/** The PDF of these sheets, made on the phone, then shared (Print is in the share sheet). */
function pdfFlow(job: JobDoc, list: Sheet[], all: Sheet[], bar: HTMLElement, restore: () => void) {
  const name = `${job.job.name || 'Drawings'}${list.length === 1 ? ` ${list[0]!.code}` : ''}.pdf`.replace(/[\\/:*?"<>|]/g, '-');
  const line = roomLine(job);
  const notes = notesOf(job);
  const where = whereOf(all);
  const paper = paperFor(job.job.id);
  const svgs = list.map((s) => pageSvg(job, s, all.indexOf(s), all.length, line, new Date(), notes, where, { paper }));
  offerPdf(svgs, name, bar, restore);
}

/** Page SVGs made into a PDF, then the bar's buttons to print or send it (also the line weights test sheet). */
export function offerPdf(svgs: string[], name: string, bar: HTMLElement, restore: () => void): void {
  const status = h('span', { class: 'small muted dw-status' }, 'Making the PDF…');
  bar.replaceChildren(status);
  void pagesToPdf(svgs, (i) => (status.textContent = `Making the PDF… page ${i + 1} of ${svgs.length}`)).then(
    (blob) => {
      const file = new File([blob], name, { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const app = inApp();
      // A second tap shares it: the share sheet only opens straight from a tap. In the iPhone app, iPhone's own
      // share sheet (Print, Save to Files, Mail, AirDrop).
      const share = canShareFile(file)
        ? h('button', {
            class: 'btn primary continue',
            type: 'button',
            onclick: () => {
              shareFile(name, blob, 'application/pdf').catch(() => toast(app ? 'Couldn’t open the share sheet. Try again.' : 'Couldn’t open the share sheet. Try Open the PDF.', 'error'));
            },
          }, icon(SHARE), 'Print or send the PDF')
        : null;
      // Open: a new tab on the web; the app has no tabs, so its share sheet does it (Quick Look, Print).
      const open = app ? null : h('a', { class: `btn${share ? '' : ' primary continue'}`, href: url, download: name, target: '_blank', rel: 'noopener' }, share ? 'Open' : 'Open the PDF');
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
  const store = jobs();
  let doc: JobDoc | null = null;
  try {
    doc = await store.get(jobId);
  } catch {
    toast('Could not open that job.', 'error');
  }
  if (!doc) {
    root.replaceChildren(topbar('Job not found', { back: href({ name: 'jobs' }) }), h('main', {}, h('p', { class: 'empty' }, 'That job is not saved on this phone.')));
    return;
  }
  const job = doc;
  const sheets = allSheets(job);
  const notes = notesOf(job);

  /* ---------- the list ---------- */
  if (!sheetCode) {
    // Sheets left out of the printed set (owner, Dec 2: the sketch's "turn any off you don't need").
    // Sheets with nothing on them start left out (focus.md step 6, Dec 8).
    const inSet = () => sheets.filter((s) => isInSet(job, s));
    const saver = autosave(store, () => job, () => {});
    const cards = sheets.map((s) => {
      const toggle = h('button', { class: 'dw-in', type: 'button' });
      const paintToggle = () => {
        const isIn = isInSet(job, s);
        toggle.textContent = isIn ? 'In the set' : s.empty ? 'Left out · empty' : 'Left out';
        toggle.setAttribute('aria-pressed', String(isIn));
        toggle.closest('.dw-card')?.classList.toggle('out', !isIn);
      };
      toggle.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        setInSet(job, s, !isInSet(job, s));
        saver.schedule();
        void saver.flush();
        paintToggle();
        restore();
      });
      queueMicrotask(paintToggle);
      const thumb = h('span', { class: `dw-thumb ${s.wrap}` });
      thumb.innerHTML = s.svg;
      const count = s.kind === 'notes' || s.kind === 'section' ? 0 : groupNotes(notes).open.filter((x) => onSpot(x.anchor, s.frame.spot)).length;
      const f = fitOf(s, undefined, count > 0, paperFor(jobId));
      return h(
        'a',
        { class: 'dw-card', href: href({ name: 'drawings', jobId, sheet: s.code }) },
        thumb,
        h('span', { class: 'dw-body' }, h('b', { class: 'dw-code' }, s.code), h('b', {}, s.title), h('span', {}, s.kind === 'notes' ? s.sub : `${s.sub} · ${f.label}, ${f.orientation}${count ? ` · ${count} note${count === 1 ? '' : 's'}` : ''}`)),
        toggle,
      );
    });
    const main = h(
      'main',
      { class: 'stack dw-main' },
      h('p', { class: 'small muted', style: 'margin:0' }, 'Made from the job as it stands, so they’re always up to date. Tap a sheet to see it full size and add notes.'),
      sheets.length ? paperPicker(jobId, () => void renderDrawings(root, jobId)) : null,
      sheets.length ? h('div', { class: 'dw-list' }, cards) : h('p', { class: 'empty' }, 'Draw the room on the floor plan first. The plan and elevations show up here as you go.'),
      h('p', { class: 'small muted' }, 'Elevations come from every wall with a vanity or a finished tile layout. The notes page shows up when there are open notes.'),
    );
    const bar = h('div', { class: 'bottom-actions' });
    const restore = () => {
      const set = inSet();
      bar.replaceChildren(h('button', { class: 'btn primary continue', type: 'button', disabled: !set.length, onclick: () => pdfFlow(job, set, set, bar, restore) }, icon(PRINT), `PDF of the set · ${set.length} sheet${set.length === 1 ? '' : 's'}`));
    };
    restore();
    root.replaceChildren(topbar('Drawings', { back: href({ name: 'job', jobId }), job: doc!.job.name }), main, bar);
    return;
  }

  /* ---------- one sheet ---------- */
  const idx = sheets.findIndex((s) => s.code === sheetCode);
  const s0 = sheets[idx];
  if (!s0) {
    root.replaceChildren(topbar('Sheet not found', { back: href({ name: 'drawings', jobId }) }), h('main', {}, h('p', { class: 'empty' }, 'That sheet isn’t in this job any more.')));
    return;
  }
  const s: Sheet = s0;
  const saver = autosave(store, () => job, () => {});
  const setNow = () => {
    const set = sheets.filter((x) => isInSet(job, x));
    return set.includes(s) ? set : [...set, s];
  };
  const isNotesPage = s.kind === 'notes';
  // A section has no notes of its own yet (they're pinned to the plan or a wall).
  const isSection = s.kind === 'section';
  const [, , vbw, vbh] = viewBoxOf(s.svg);
  const size = Math.max(vbw, vbh);
  const mineAll = () => (isSection ? [] : notes.filter((x) => !x.archived && (isNotesPage || onSpot(x.anchor, s.frame.spot))));

  let paper = false;
  let placing = false;
  let activeId: string | null = null;
  let pz: PanZoom | null = null;
  let layer: SVGGElement | null = null;
  const view = h('div', { class: 'dw-view' });
  const seg = h('div', { class: 'seg dw-seg', role: 'group', 'aria-label': 'Show' });
  const tools = h('div', { class: 'dw-tools' });
  const listEl = h('div', { class: 'stack dw-notes' });

  /** The bubbles only: the drawing (and its zoom) stays as it is. */
  const paintBubbles = () => {
    if (layer) layer.innerHTML = bubblesSvg(mineAll().filter((x) => isNotesPage ? x.anchor.on === 'plan' : true), s.frame, size, { activeId });
  };
  const paintTools = () => {
    tools.replaceChildren(
      paper || isNotesPage || isSection
        ? h('span', {})
        : h(
            'button',
            { class: `btn small-btn${placing ? ' placing' : ''}`, type: 'button', onclick: () => { placing = !placing; paintTools(); } },
            placing ? 'Tap the spot for the note · Cancel' : '＋ Note',
          ),
      h('button', { class: 'btn small-btn', type: 'button', onclick: () => pz?.reset() }, 'Whole drawing'),
    );
    view.classList.toggle('placing', placing);
  };

  const onTap = (x: number, y: number) => {
    if (paper) return;
    if (placing) {
      placing = false;
      paintTools();
      const nt = newNote(job, fromDrawing(x, y, s.frame));
      saver.schedule();
      activeId = nt.id;
      paintBubbles();
      paintList();
      openEditor(nt);
      return;
    }
    // A bubble tapped: its note.
    const r = Math.max(2.2, size / 42) * 1.8;
    const hit = mineAll().find((nt) => {
      const p = toDrawing(nt.anchor, s.frame);
      return p && Math.hypot(p[0] - x, p[1] - y) <= r;
    });
    if (hit) openEditor(hit);
  };

  const paint = () => {
    pz?.destroy();
    pz = null;
    layer = null;
    seg.replaceChildren(
      h('button', { type: 'button', 'aria-pressed': String(!paper), onclick: () => { paper = false; paint(); } }, 'Screen'),
      h('button', { type: 'button', 'aria-pressed': String(paper), onclick: () => { paper = true; placing = false; paint(); } }, `Paper ${paperOf(paperFor(jobId).paper).label}`),
    );
    paintTools();
    if (!paper) {
      // Walls, details and sections on screen with the wall screens' lines: the same width however big the drawing
      // or how far it's zoomed (owner, Dec 31: "the 'screen' views show odd line weights on some drawings").
      const wrap = s.wrap === 'ex-wrap' ? 'plan-svg ex-plan ex-wrap' : s.wrap === 'sc-wrap' ? 'plan-svg sc-wrap' : s.wrap;
      const d = h('div', { class: `dw-screen ${wrap}` });
      d.innerHTML = s.svg;
      const svg = d.querySelector('svg')!;
      layer = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      layer.setAttribute('class', 'nb-layer');
      svg.append(layer);
      paintBubbles();
      view.replaceChildren(d, h('p', { class: 'small muted', style: 'margin:6px 2px 0' }, isNotesPage ? 'The key plan. Each sheet’s notes are on that sheet.' : 'Pinch to zoom, drag to move, double tap to zoom in or out.'));
      pz = panZoom(svg, { onTap });
      return;
    }
    // The page as it prints, the way it reads (a landscape sheet is turned on the paper).
    const pv = previewSvg(job, s, idx, sheets.length, roomLine(job), notes, whereOf(sheets), { paper: paperFor(jobId) });
    const holder = h('div', { class: 'pp-holder' });
    holder.innerHTML = pv.svg;
    const svg = holder.querySelector('svg')!;
    svg.setAttribute('width', '100%');
    svg.removeAttribute('height');
    view.replaceChildren(paperPicker(jobId, paint), holder, h('p', { class: 'small muted', style: 'margin:6px 2px 0' }, pv.landscape ? 'Prints sideways on the page. Pinch to zoom.' : 'Prints upright on the page. Pinch to zoom.'));
    pz = panZoom(svg, { maxZoom: 6 });
  };

  /* ---------- the notes on this sheet, like the punch list ---------- */
  let archiveOpen = false;
  function noteRow(nt: DrawNote): HTMLElement {
    const done = !!nt.resolved;
    const box = h('button', { class: 'part-check', type: 'button', 'aria-label': done ? `Not resolved: note ${nt.n}` : `Resolved: note ${nt.n}`, 'aria-pressed': String(done) });
    if (done) box.append(icon('M5 12l5 5 9-10'));
    box.addEventListener('click', () => {
      nt.resolved = nt.resolved ? null : { at: new Date().toISOString() };
      saver.schedule();
      paintBubbles();
      paintList();
    });
    const where = isNotesPage ? whereOf(sheets)(nt) : '';
    const body = h('button', { class: 'part-body', type: 'button', onclick: () => openEditor(nt) }, h('b', {}, h('span', { class: `note-num${done ? ' done' : ''}` }, String(nt.n)), nt.text || 'No words yet: tap to write it'), where ? h('span', {}, where) : null);
    return h('div', { class: `part-card${done ? ' done' : ''}` }, h('div', { class: 'part-row' }, box, body));
  }
  function paintList() {
    const g = groupNotes(isNotesPage ? notes : isSection ? [] : notes.filter((x) => onSpot(x.anchor, s.frame.spot)));
    const out: HTMLElement[] = [];
    const head = (t: string, cls = '') => h('h2', { class: `parts-head ${cls}` }, t);
    if (!g.open.length && !g.resolved.length && !g.archived.length) out.push(h('p', { class: 'small muted', style: 'margin:0' }, isNotesPage ? 'No open notes.' : isSection ? 'Notes go on the plan or a wall for now.' : 'No notes on this sheet. Tap + Note, then the spot.'));
    if (g.open.length) out.push(head('Notes', 'hot'), ...g.open.map(noteRow));
    if (g.resolved.length)
      out.push(
        h(
          'div',
          { class: 'row parts-head-row' },
          head('Resolved'),
          h('span', { class: 'spacer' }),
          h('button', {
            class: 'btn small-btn',
            type: 'button',
            onclick: () => {
              const k = archiveResolved(notes);
              saver.schedule();
              paintBubbles();
              paintList();
              toast(`${k} archived.`);
            },
          }, 'Archive'),
        ),
        ...g.resolved.map(noteRow),
      );
    if (g.archived.length) {
      const arch = h(
        'details',
        { class: 'punch-archive', open: archiveOpen },
        h('summary', {}, h('span', {}, `Archive · ${g.archived.length}`), h('span', { class: 'small muted' }, 'resolved notes')),
        h(
          'div',
          { class: 'stack' },
          ...g.archived.map((nt) =>
            h(
              'div',
              { class: 'part-card done archived' },
              h(
                'div',
                { class: 'part-row' },
                h('span', { class: 'part-body' }, h('b', {}, `${nt.n}. ${nt.text}`), h('span', {}, nt.resolved ? `resolved ${new Date(nt.resolved.at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}` : '')),
                h('button', { class: 'btn small-btn', type: 'button', onclick: () => { delete nt.archived; saver.schedule(); paintBubbles(); paintList(); } }, 'Put back'),
              ),
            ),
          ),
        ),
      );
      arch.addEventListener('toggle', () => (archiveOpen = arch.open));
      out.push(arch);
    }
    listEl.replaceChildren(...out);
  }

  /* ---------- a note's sheet: its words, resolve, punch list, delete ---------- */
  const sheetEl = h('div', { class: 'parts-sheet note-sheet', hidden: true, role: 'dialog' });
  const vv = window.visualViewport;
  const lift = () => {
    if (vv && !sheetEl.hidden) sheetEl.style.bottom = `${Math.max(0, window.innerHeight - vv.height - vv.offsetTop)}px`;
  };
  vv?.addEventListener('resize', lift);
  vv?.addEventListener('scroll', lift);
  window.addEventListener('hashchange', () => { vv?.removeEventListener('resize', lift); vv?.removeEventListener('scroll', lift); pz?.destroy(); }, { once: true });
  function closeEditor() {
    sheetEl.hidden = true;
    sheetEl.style.bottom = '';
    activeId = null;
    paintBubbles();
    paintList();
  }
  function openEditor(nt: DrawNote) {
    activeId = nt.id;
    paintBubbles();
    const ta = h('textarea', { rows: 3, placeholder: 'What’s the note? e.g. move the vanity 5″ left; client wants a 36″ vanity if it fits' }) as HTMLTextAreaElement;
    ta.value = nt.text;
    ta.addEventListener('input', () => {
      nt.text = ta.value;
      saver.schedule();
    });
    sheetEl.replaceChildren(
      h('div', { class: 'sheet-grab' }),
      h('div', { class: 'sheet-head' }, h('span', { class: 'note-num big' }, String(nt.n)), h('h2', {}, `Note ${nt.n}`), h('span', { class: 'spacer' }), doneButton(closeEditor)),
      h(
        'div',
        { class: 'stack' },
        ta,
        h(
          'div',
          { class: 'part-actions' },
          h('button', {
            class: 'btn small-btn',
            type: 'button',
            onclick: () => {
              nt.resolved = nt.resolved ? null : { at: new Date().toISOString() };
              saver.schedule();
              closeEditor();
            },
          }, nt.resolved ? 'Not resolved' : 'Resolved'),
          h('button', {
            class: 'btn small-btn',
            type: 'button',
            onclick: () => {
              if (!nt.text.trim()) return toast('Write the note first.', 'error');
              (job.punch ??= []).push(newPunch(nt.text, { where: `note ${nt.n}, ${whereOf(sheets)(nt)}` }));
              saver.schedule();
              toast('Added to the punch list');
            },
          }, 'Also add to punch list'),
          h('button', {
            class: 'btn small-btn danger',
            type: 'button',
            onclick: () => {
              if (nt.text.trim() && !confirm(`Delete note ${nt.n}?`)) return;
              notes.splice(notes.indexOf(nt), 1);
              saver.schedule();
              closeEditor();
            },
          }, 'Delete'),
        ),
        h('p', { class: 'small muted', style: 'margin:0' }, 'Pinned to that spot in the room, so it stays put if the drawing changes. It shows on every drawing of that spot.'),
      ),
    );
    sheetEl.hidden = false;
    lift();
    // Focus inside the tap that opened it (iPhone raises the keyboard only then).
    ta.focus();
  }

  paint();
  paintList();
  const nav = h(
    'div',
    { class: 'dw-nav' },
    idx > 0 ? h('a', { class: 'btn small-btn', href: href({ name: 'drawings', jobId, sheet: sheets[idx - 1]!.code }) }, icon(PREV), sheets[idx - 1]!.code) : h('span', {}),
    h('span', { class: 'small muted' }, `${idx + 1} of ${sheets.length}`),
    idx < sheets.length - 1 ? h('a', { class: 'btn small-btn', href: href({ name: 'drawings', jobId, sheet: sheets[idx + 1]!.code }) }, sheets[idx + 1]!.code, icon(NEXT)) : h('span', {}),
  );
  const main = h('main', { class: 'stack dw-main' }, seg, tools, view, nav, listEl);
  const bar = h('div', { class: 'bottom-actions' });
  const restore = () =>
    bar.replaceChildren(
      h('button', { class: 'btn primary continue', type: 'button', onclick: () => pdfFlow(job, [s], setNow(), bar, restore) }, icon(PRINT), 'PDF of this sheet'),
      h('button', { class: 'btn', type: 'button', onclick: () => pdfFlow(job, setNow(), setNow(), bar, restore) }, 'The set'),
    );
  restore();
  root.replaceChildren(topbar(`${s.code} · ${s.title}`, { back: href({ name: 'drawings', jobId }), job: doc!.job.name }), main, bar, sheetEl);
}
