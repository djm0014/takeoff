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
import { PRODUCTS, readSettings, takeoff, writeSettings, type Line, type ProductKey, type TakeoffSettings } from '../takeoff/takeoff';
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
  const prices = loadPrices();
  const open = new Set<string>();

  const savedNote = h('span', { class: 'saved-note', 'aria-live': 'polite' }, '');
  const saver = autosave(store, () => doc, (t) => (savedNote.textContent = t));
  const bar = topbar('Takeoff', { back: href({ name: 'job', jobId }), actions: [savedNote] });

  const totalEl = h('div', { class: 'stats' });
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

  function priceField(l: Line): HTMLElement {
    const input = h('input', { type: 'text', autocomplete: 'off', inputmode: 'decimal', value: l.sample ? '' : String(l.price), placeholder: String(PRODUCTS[l.key].price) });
    input.addEventListener('change', () => {
      const v = Number.parseFloat(input.value.replace(/[$,]/g, ''));
      if (input.value.trim() === '') delete prices[l.key];
      else if (Number.isFinite(v) && v >= 0) prices[l.key] = v;
      else {
        toast('Enter a price like 16.50', 'error');
        return;
      }
      savePrices(prices);
      refresh();
    });
    return h(
      'label',
      { class: 'field' },
      h('span', {}, `Your price per ${l.unit}`),
      input,
      h('small', { class: 'muted' }, l.sample ? `Sample price ${money(PRODUCTS[l.key].price)} until you set yours. Used on every job.` : 'Used on every job. Clear it to go back to the sample.'),
    );
  }

  function lineEl(l: Line): HTMLElement {
    const id = l.key + l.name;
    const d = h(
      'details',
      { class: 'card sec line', open: open.has(id) ? true : null },
      h(
        'summary',
        {},
        h('span', { class: 'line-name' }, l.name, l.sample ? h('small', { class: 'tag' }, 'sample price') : null),
        h('span', { class: 'line-qty' }, h('b', {}, String(l.qty)), ` ${l.unit}${l.qty === 1 ? '' : 's'}`, h('small', {}, money(l.cost))),
      ),
      h('div', { class: 'stack line-body' }, h('ul', { class: 'how' }, l.how.map((t) => h('li', {}, t))), h('p', { class: 'small muted', style: 'margin:0' }, `${l.qty} × ${money(l.price)} = ${money(l.cost)}`), priceField(l)),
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
              h('a', { class: 'btn', href: href({ name: 'plan', jobId }) }, 'Open the floor plan'),
            ),
          ]
        : []),
    );
    const sum = (keys: ProductKey[]) => t.lines.filter((l) => keys.includes(l.key)).reduce((n, l) => n + l.qty, 0);
    const anySample = t.lines.some((l) => l.sample);
    totalEl.replaceChildren(
      h('div', { class: 'stat' }, h('b', {}, money(t.total)), h('span', {}, anySample ? 'Total (some sample prices)' : 'Total')),
      h('div', { class: 'stat' }, h('b', {}, String(sum(['durock', 'denshield', 'wetOther']))), h('span', {}, 'Board sheets')),
      h('div', { class: 'stat' }, h('b', {}, String(sum(['drywall8', 'drywall12']))), h('span', {}, 'Drywall sheets')),
      h('div', { class: 'stat' }, h('b', {}, String(t.lines.length)), h('span', {}, 'Items')),
    );
    const groups = [...new Set(t.lines.map((l) => l.group))];
    linesEl.replaceChildren(...groups.flatMap((g) => [h('h2', { style: 'margin:12px 0 0' }, g), ...t.lines.filter((l) => l.group === g).map(lineEl)]));
    notesEl.replaceChildren(...t.notes.map((n) => h('li', {}, h('i', { class: 'dot ans' }), h('span', {}, n))));
    lastText = textOf(t.lines, t.total);
  }

  let lastText = '';
  const textOf = (lines: Line[], total: number) =>
    [`TAKEOFF · ${doc.job.name}`, ...lines.map((l) => `${l.qty} ${l.unit}${l.qty === 1 ? '' : 's'}  ${l.name}  ${money(l.cost)}`), `Total ${money(total)}`].join('\n');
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
    ),
    settings,
    linesEl,
    h('section', { class: 'card stack' }, h('h2', {}, 'How it’s figured'), notesEl),
  );
  root.replaceChildren(bar, main);
  refresh();
}
