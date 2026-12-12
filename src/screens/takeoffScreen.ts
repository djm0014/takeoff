/**
 * Takeoff: the job's materials with prices, figured from the record
 * (src/takeoff/takeoff.ts). Settings for this job at the top, then each line
 * with its quantity and cost; tap a line for how it was figured and to set
 * its price.
 */
import type { JobDoc } from '../data/model';
import { jobs } from '../data/storage';
import { autosave } from '../lib/autosave';
import { h, toast } from '../lib/dom';
import { formatInches, parseInches } from '../lib/inches';
import { keypadAttrs } from '../lib/keypad';
import { href } from '../router';
import { loadPrices, savePrices } from '../takeoff/prices';
import { GROUPS, unitPlural, readSettings, takeoff, writeSettings, type Line, type ProductKey, type TakeoffSettings } from '../takeoff/takeoff';
import { topbar } from './shell';

export const money = (v: number) => '$' + v.toLocaleString('en-US', { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 });

export async function renderTakeoff(root: HTMLElement, jobId: string): Promise<void> {
  const store = jobs();
  let loaded: JobDoc | null = null;
  try {
    loaded = await store.get(jobId);
  } catch {
    toast('Could not open that job.', 'error');
  }
  if (!loaded) {
    root.replaceChildren(
      topbar('Job not found', { back: href({ name: 'jobs' }) }),
      h('main', {}, h('p', { class: 'empty' }, 'That job is not saved on this phone.')),
    );
    return;
  }
  const doc: JobDoc = loaded;
  const S: TakeoffSettings = readSettings(doc);
  const prices: Partial<Record<string, number>> = loadPrices();
  const open = new Set<string>();

  const savedNote = h('span', { class: 'saved-note', 'aria-live': 'polite' }, '');
  const saver = autosave(store, () => doc, (t) => (savedNote.textContent = t));
  const bar = topbar('Takeoff', { back: href({ name: 'job', jobId }), job: doc.job.name, actions: [savedNote] });

  const totalEl = h('div', { class: 'stats' });
  const pricesNote = h('div', { class: 'prices-note', hidden: true });
  const linesEl = h('div', { class: 'stack' });
  const notesEl = h('ul', { class: 'checks' });
  const missingEl = h('div', {});

  const saveSettings = () => {
    writeSettings(doc, S);
    saver.schedule();
    refresh();
  };

  function chips<K extends keyof TakeoffSettings>(key: K, label: string, opts: [TakeoffSettings[K], string][], hint?: string): HTMLElement {
    const group = h('div', { class: 'chips', role: 'radiogroup', 'aria-label': label });
    const paint = () =>
      group.replaceChildren(
        ...opts.map(([v, l]) =>
          h(
            'button',
            {
              type: 'button',
              role: 'radio',
              'aria-checked': String(S[key] === v),
              onclick: () => {
                S[key] = v;
                paint();
                saveSettings();
              },
            },
            l,
          ),
        ),
      );
    paint();
    return h('div', { class: 'field wide' }, h('span', {}, label), group, hint ? h('small', { class: 'muted' }, hint) : null);
  }

  function numField(key: 'ardexTo' | 'ardexCoverage', label: string, hint: string, inches: boolean): HTMLElement {
    const input = h('input', {
      type: 'text',
      autocomplete: 'off',
      value: inches ? formatInches(S[key], { mark: false }) : String(S[key]),
      ...(inches ? keypadAttrs({ nudge: true }) : { inputmode: 'decimal' }),
    });
    input.addEventListener('input', () => {
      const v = inches ? parseInches(input.value) : Number.parseFloat(input.value);
      const ok = v !== null && Number.isFinite(v) && v > 0;
      input.setAttribute('aria-invalid', String(input.value.trim() !== '' && !ok));
      if (ok) {
        S[key] = v;
        saveSettings();
      }
    });
    return h('label', { class: 'field' }, h('span', {}, label), input, h('small', { class: 'muted' }, hint));
  }

  const jobTakeoff = () => (doc.takeoff ??= {});
  /** Prices: the phone's for every job (board, Ardex, thinset…), or this job's (its tile, niche parts). */
  function priceField(l: Line): HTMLElement {
    const input = h('input', { type: 'text', autocomplete: 'off', inputmode: 'decimal', value: l.sample ? '' : String(l.price), placeholder: String(l.samplePrice) });
    input.addEventListener('change', () => {
      const v = Number.parseFloat(input.value.replace(/[$,]/g, ''));
      const clear = input.value.trim() === '';
      if (!clear && !(Number.isFinite(v) && v >= 0)) {
        toast('Enter a price like 16.50', 'error');
        return;
      }
      if (l.scope === 'job') {
        const jp = (jobTakeoff().prices ??= {});
        if (clear) delete jp[l.key];
        else jp[l.key] = v;
        saver.schedule();
      } else {
        if (clear) delete prices[l.key];
        else prices[l.key] = v;
        savePrices(prices as Record<ProductKey, number>);
      }
      refresh();
    });
    const where = l.scope === 'job' ? 'This job only.' : 'Used on every job.';
    return h(
      'label',
      { class: 'field' },
      h('span', {}, `Your price per ${l.unit}`),
      input,
      h('small', { class: 'muted' }, l.sample ? `Sample price ${money(l.samplePrice)} until you set yours. ${where}` : `${where} Clear it to go back to the sample.`),
    );
  }

  /** Tile lines: square feet in a box, from the box label. */
  function boxField(l: Line): HTMLElement | null {
    const b = l.box;
    if (!b) return null;
    const input = h('input', { type: 'text', autocomplete: 'off', inputmode: 'decimal', value: b.assumed ? '' : String(b.sf), placeholder: String(b.sf) });
    input.addEventListener('change', () => {
      const v = Number.parseFloat(input.value);
      const bx = (jobTakeoff().boxes ??= {});
      if (input.value.trim() === '') delete bx[b.key];
      else if (Number.isFinite(v) && v > 0) bx[b.key] = v;
      else {
        toast('Enter the square feet on the box, like 10.76', 'error');
        return;
      }
      saver.schedule();
      refresh();
    });
    return h('label', { class: 'field' }, h('span', {}, 'Sq ft in a box'), input, h('small', { class: 'muted' }, b.assumed ? `Assumed ${b.sf} until you set it from the box. This job only.` : 'This job only.'));
  }

  function lineEl(l: Line): HTMLElement {
    const id = l.key + l.name;
    const d = h(
      'details',
      { class: 'card sec line', open: open.has(id) ? true : null },
      h(
        'summary',
        {},
        h('span', { class: 'line-name' }, l.name, l.sample ? h('small', { class: 'sample-mark', title: 'Sample price' }, '*') : null),
        h('span', { class: 'line-qty' }, h('b', {}, String(l.qty)), ` ${l.qty === 1 ? l.unit : unitPlural(l.unit)}`, h('small', {}, money(l.cost))),
      ),
      h('div', { class: 'stack line-body' }, h('ul', { class: 'how' }, l.how.map((t) => h('li', {}, t))), h('p', { class: 'small muted', style: 'margin:0' }, `${l.qty} × ${money(l.price)} = ${money(l.cost)}`), boxField(l), priceField(l)),
    );
    d.addEventListener('toggle', () => (d.open ? open.add(id) : open.delete(id)));
    return d;
  }

  function refresh() {
    const t = takeoff(doc, S, prices);
    missingEl.replaceChildren(
      ...(t.missing.length
        ? [
            h(
              'section',
              { class: 'card stack' },
              t.missing.map((m) => h('p', { class: 'note bad' }, m)),
              t.lines.length ? null : h('a', { class: 'btn', href: href({ name: 'plan', jobId }) }, 'Open the floor plan'),
            ),
          ]
        : []),
    );
    const sum = (keys: string[]) => t.lines.filter((l) => keys.includes(l.key)).reduce((n, l) => n + l.qty, 0);
    const tileBoxes = t.lines.filter((l) => l.key.startsWith('tile:')).reduce((n, l) => n + l.qty, 0);
    const anySample = t.lines.some((l) => l.sample);
    // One note instead of "sample price" on every line (UX review, Dec 2).
    const nSample = t.lines.filter((l) => l.sample).length;
    pricesNote.hidden = !nSample;
    pricesNote.replaceChildren(
      h('b', {}, `Set your prices once`),
      h('span', {}, `${nSample} line${nSample === 1 ? '' : 's'} (marked *) use${nSample === 1 ? 's' : ''} a sample price. Tap a line to put in yours: it's kept on this phone and used on every job.`),
    );
    totalEl.replaceChildren(
      h('div', { class: 'stat' }, h('b', {}, money(t.total)), h('span', {}, anySample ? 'Total (some sample prices)' : 'Total')),
      h('div', { class: 'stat' }, h('b', {}, String(sum(['durock', 'denshield', 'wetOther']))), h('span', {}, 'Board sheets')),
      h('div', { class: 'stat' }, h('b', {}, String(sum(['drywall8', 'drywall12']))), h('span', {}, 'Drywall sheets')),
      h('div', { class: 'stat' }, h('b', {}, String(tileBoxes)), h('span', {}, 'Tile boxes')),
    );
    const groups = GROUPS.filter((g) => t.lines.some((l) => l.group === g));
    linesEl.replaceChildren(...groups.flatMap((g) => [h('h2', { style: 'margin:12px 0 0' }, g), ...t.lines.filter((l) => l.group === g).map(lineEl)]));
    notesEl.replaceChildren(...t.notes.map((n) => h('li', {}, h('i', { class: 'dot ans' }), h('span', {}, n))));
    lastText = textOf(t.lines, t.total);
  }

  let lastText = '';
  const textOf = (lines: Line[], total: number) =>
    [`TAKEOFF · ${doc.job.name}`, ...lines.map((l) => `${l.qty} ${l.qty === 1 ? l.unit : unitPlural(l.unit)}  ${l.name}  ${money(l.cost)}`), `Total ${money(total)}`].join('\n');
  async function copy() {
    try {
      await navigator.clipboard.writeText(lastText);
      toast('Takeoff copied');
    } catch {
      toast('Could not copy on this device.', 'error');
    }
  }

  const settings = h(
    'details',
    { class: 'card sec' },
    h('summary', {}, h('h2', { style: 'margin:0' }, 'Settings for this job')),
    h(
      'div',
      { class: 'form-grid' },
      chips(
        'wetBoard',
        'Board around the tub or shower',
        [
          ['durock', 'Durock 36″ × 60″'],
          ['denshield', 'DensShield 32″ × 60″'],
          ['wetOther', 'Other 48″ × 96″'],
        ],
      ),
      chips('drywall', 'Drywall sheets', [
        ['drywall8', '48″ × 96″'],
        ['drywall12', '48″ × 144″'],
      ]),
      chips('ceiling', 'Ceiling', [
        [false, 'Keep the ceiling'],
        [true, 'Drywall the ceiling'],
      ]),
      numField('ardexTo', 'Ardex 8+9 up to (AFF)', 'On the wet walls, from the tub rim or pan up. Code: at least 72″ above the drain on shower walls (IRC R702.4)', true),
      chips('ardexCoats', 'Ardex coats', [
        [1, '1'],
        [2, '2'],
        [3, '3'],
      ]),
      numField('ardexCoverage', 'Ardex sq ft per kit, one coat', 'Assumed 100 until you set it from the product sheet', false),
      chips('tileExtra', 'Extra tile for breakage', [
        [0, 'None'],
        [5, '5%'],
        [10, '10%'],
        [15, '15%'],
      ]),
      chips('bandRoll', 'Kerdi-Band roll', [
        [16.4, '5 m roll'],
        [32.8, '10 m roll'],
      ]),
    ),
  );

  const main = h(
    'main',
    { class: 'stack' },
    missingEl,
    h(
      'section',
      { class: 'card stack' },
      h('div', { class: 'row' }, h('h2', {}, 'Summary'), h('span', { class: 'spacer' }), h('button', { class: 'btn small-btn', type: 'button', onclick: () => void copy() }, 'Copy')),
      totalEl,
      pricesNote,
    ),
    settings,
    linesEl,
    h('section', { class: 'card stack' }, h('h2', {}, 'How it’s figured'), notesEl),
  );
  root.replaceChildren(bar, main);
  refresh();
}
