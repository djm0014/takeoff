/**
 * Site survey: the old Bathroom Site Survey rebuilt on the shared job record.
 * The same sections, flags, fan sizing and copyable report; answers the floor
 * plan already has (room size, existing fixtures) show here read-only, and the
 * job details and ceiling height are the same ones the other screens use.
 */
import type { JobDoc } from '../data/model';
import { jobs } from '../data/storage';
import { autosave } from '../lib/autosave';
import { h, toast } from '../lib/dom';
import { formatInches, parseInches } from '../lib/inches';
import { keypadAttrs } from '../lib/keypad';
import { roomWalls } from '../plan/room';
import { href } from '../router';
import { INCH_FIELDS, forCalc, fromPlan, readSurvey, startPlan, writeSurvey, type SurveySource } from '../survey/bind';
import { SECTIONS, calc, filled, flags, report, stats, type SField, type SurveyD } from '../survey/survey';
import { topbar } from './shell';

/** Where each floor-plan answer is changed, for the read-only note. */
const PLAN_NOTE: Record<string, string> = {
  len: 'From the floor plan',
  wid: 'From the floor plan',
  toilet: 'From the existing toilet in the floor plan',
  tubLen: 'From the existing tub or shower in the floor plan',
  drain: 'From the existing tub in the floor plan',
  vanity: 'From the existing vanity in the floor plan',
};

export interface SurveySummary {
  flags: ReturnType<typeof flags>;
  stats: [string, string][];
  answered: number;
  total: number;
}

/** The survey's numbers and flags for a job, as the survey screen shows them. */
export function surveySummary(doc: JobDoc): SurveySummary {
  const { D, src } = readSurvey(doc);
  const C = forCalc(D);
  const r = calc(C, src.shaped ? src.area : undefined);
  const fl = flags(C, r);
  let answered = 0;
  let total = 0;
  for (const s of SECTIONS) {
    answered += filled(D, s);
    total += s.fields.length;
  }
  return { flags: fl, stats: stats(r, fl), answered, total };
}

export async function renderSurvey(root: HTMLElement, jobId: string): Promise<void> {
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
  const { D, src } = readSurvey(doc) as { D: SurveyD; src: SurveySource };

  const savedNote = h('span', { class: 'saved-note', 'aria-live': 'polite' }, '');
  const saver = autosave(store, () => doc, (t) => (savedNote.textContent = t));
  const bar = topbar('Site survey', { back: href({ name: 'job', jobId }), job: doc.job.name, actions: [savedNote] });

  const statsEl = h('div', { class: 'stats' });
  const flagsEl = h('ul', { class: 'checks' });
  const reportEl = h('pre', { class: 'report' });
  const counts = new Map<number, HTMLElement>();

  const save = () => {
    writeSurvey(doc, D, src);
    saver.schedule();
    refresh();
  };

  function refresh() {
    const C = forCalc(D);
    const r = calc(C, src.shaped ? src.area : undefined);
    const fl = flags(C, r);
    statsEl.replaceChildren(...stats(r, fl).map(([k, v]) => h('div', { class: 'stat' }, h('b', {}, v), h('span', {}, k))));
    flagsEl.replaceChildren(
      ...(fl.length
        ? fl.map(([lvl, t]) => h('li', {}, h('i', { class: `dot ${lvl}` }), h('span', {}, t)))
        : [h('li', {}, h('i', { class: 'dot ok' }), h('span', {}, 'No flags yet. They show up here as you fill in the survey.'))]),
    );
    reportEl.textContent = report(C, r, fl);
    SECTIONS.forEach((s, i) => {
      const c = counts.get(i);
      if (c) c.textContent = `${filled(D, s)}/${s.fields.length}`;
    });
  }

  function readOnly(f: SField): HTMLElement {
    const v = D[f.id];
    const shown = f.opts ? (f.opts.find((o) => o[0] === v)?.[1] ?? String(v ?? '')) : INCH_FIELDS.has(f.id) ? formatInches(parseInches(String(v)) ?? 0) : String(v ?? '');
    return h(
      'div',
      { class: 'field' },
      h('span', {}, f.label),
      h('div', { class: 'readonly' }, shown || '—'),
      h('small', { class: 'muted' }, h('a', { href: href({ name: 'plan', jobId }) }, PLAN_NOTE[f.id] ?? 'From the floor plan')),
    );
  }

  function fieldEl(f: SField): HTMLElement {
    if (fromPlan(src, f.id)) return readOnly(f);
    const hint = f.hint ? h('small', { class: 'muted' }, f.hint) : null;
    if (f.t === 'choice' || f.t === 'multi') {
      const group = h('div', { class: 'chips', role: f.t === 'choice' ? 'radiogroup' : 'group', 'aria-label': f.label });
      const paint = () => {
        const v = D[f.id];
        group.replaceChildren(
          ...(f.opts ?? []).map(([k, l]) => {
            const on = Array.isArray(v) ? v.includes(k) : v === k;
            return h(
              'button',
              {
                type: 'button',
                role: f.t === 'choice' ? 'radio' : 'checkbox',
                'aria-checked': String(on),
                onclick: () => {
                  if (f.t === 'choice') D[f.id] = on ? '' : k;
                  else {
                    const cur = Array.isArray(D[f.id]) ? (D[f.id] as string[]) : [];
                    D[f.id] = on ? cur.filter((x) => x !== k) : [...cur, k];
                  }
                  paint();
                  save();
                },
              },
              l,
            );
          }),
        );
      };
      paint();
      return h('div', { class: 'field wide' }, h('span', {}, f.label), group, hint);
    }
    if (f.t === 'area') {
      const ta = h('textarea', {}, String(D[f.id] ?? ''));
      ta.addEventListener('input', () => {
        D[f.id] = ta.value;
        save();
      });
      return h('label', { class: 'field wide' }, h('span', {}, f.label), ta, hint);
    }
    const inch = INCH_FIELDS.has(f.id);
    const attrs: Record<string, string> =
      f.id === 'date' ? { type: 'date' } : inch ? { type: 'text', ...keypadAttrs({ nudge: true }) } : f.t === 'num' ? { type: 'text', inputmode: 'decimal' } : { type: 'text' };
    const input = h('input', { autocomplete: 'off', value: String(D[f.id] ?? ''), ...attrs });
    input.addEventListener('input', () => {
      D[f.id] = input.value;
      if (inch) input.setAttribute('aria-invalid', String(input.value.trim() !== '' && parseInches(input.value) === null));
      save();
    });
    return h('label', { class: `field${f.wide ? ' wide' : ''}` }, h('span', {}, f.label), input, hint);
  }

  /** Under Room size: where the size comes from, or a button to start the floor plan from it. */
  function roomNote(): HTMLElement | null {
    const room = doc.rooms[0];
    if (src.plan) {
      return h(
        'p',
        { class: 'note', style: 'grid-column:1/-1' },
        src.shaped
          ? `The floor plan's room isn't a plain rectangle: length and width are its overall size; floor area and fan size use its real floor area (${(src.area ?? 0).toFixed(1)} sq ft).`
          : 'Length and width come from the floor plan. Change them there.',
      );
    }
    const drawn = room ? roomWalls(doc, room.id).some((w) => w.length > 0) : false;
    if (drawn) return h('p', { class: 'note', style: 'grid-column:1/-1' }, "The floor plan is started but the room isn't closed yet; once it is, its size shows here.");
    const btn = h(
      'button',
      {
        class: 'btn',
        type: 'button',
        onclick: async () => {
          if (!startPlan(doc, forCalc(D))) {
            toast('Fill in the length and width first.', 'error');
            return;
          }
          writeSurvey(doc, D, src);
          await saver.flush();
          await store.save(doc);
          location.hash = href({ name: 'plan', jobId });
        },
      },
      'Start the floor plan from this size',
    );
    return h('div', { class: 'stack', style: 'grid-column:1/-1' }, btn, h('p', { class: 'small muted', style: 'margin:0' }, 'Draws a rectangle room in the floor plan; from then on the floor plan keeps the size.'));
  }

  const sections = SECTIONS.map((s, i) => {
    const count = h('span', { class: 'small muted', 'data-count': '' }, '');
    counts.set(i, count);
    const grid = h('div', { class: 'form-grid' }, s.fields.map(fieldEl), s.title === 'Room size' ? roomNote() : null);
    return h('details', { class: 'card sec', open: i < 2 ? true : null }, h('summary', {}, h('h2', { style: 'margin:0' }, s.title), count), grid);
  });

  async function copyReport() {
    try {
      await navigator.clipboard.writeText(reportEl.textContent ?? '');
      toast('Report copied');
    } catch {
      toast('Could not copy. Press and hold the report to select it.', 'error');
    }
  }

  const main = h(
    'main',
    { class: 'stack' },
    h('section', { class: 'card stack' }, h('h2', {}, 'Summary'), statsEl, flagsEl),
    sections,
    h(
      'section',
      { class: 'card stack' },
      h('div', { class: 'row' }, h('h2', {}, 'Report'), h('span', { class: 'spacer' }), h('button', { class: 'btn small-btn', type: 'button', onclick: () => void copyReport() }, 'Copy')),
      reportEl,
    ),
  );
  root.replaceChildren(bar, main);
  refresh();
}
