/**
 * Job home (UI pass, Nov 30, 2026): Job Planning Progress, the job's steps in
 * the order a job happens, with Continue to the next one; open checks; job
 * details behind the Details button. Details save automatically.
 */
import { jobFileName, toJobFile } from '../data/jobfile';
import { PRESET_LABELS, type Job, type JobDoc, type Preset } from '../data/model';
import { jobs } from '../data/storage';
import { downloadText, h, icon, ICONS, menuButton, toast } from '../lib/dom';
import { go, href } from '../router';
import { topbar } from './shell';
import { openChecks, roomLine } from './jobSummary';
import { jobSteps, nextPart, nextStep, type Step } from './jobSteps';
import { namedIcon } from '../plan/icons';
import { groupParts, listLine } from '../parts/parts';
import { groupPunch, punchLine } from '../parts/punch';

/** The job at a glance: the room in one line, then every screen's open checks. Filled in just after the page shows (tile walls take a moment to check). */
function summaryCard(doc: JobDoc): HTMLElement {
  const body = h('div', { class: 'stack' }, h('p', { class: 'small muted', style: 'margin:0' }, 'Checking…'));
  const count = h('span', { class: 'small muted' }, '');
  const card = h('section', { class: 'card stack summary' }, h('div', { class: 'row' }, h('h2', {}, 'Summary'), h('span', { class: 'spacer' }), count), body);
  setTimeout(() => {
    const groups = openChecks(doc);
    const bad = groups.reduce((n, g) => n + g.items.filter((i) => i[0] === 'bad').length, 0);
    const warn = groups.reduce((n, g) => n + g.items.filter((i) => i[0] === 'warn').length, 0);
    count.textContent = bad || warn ? [bad ? `${bad} to fix` : '', warn ? `${warn} to look at` : ''].filter(Boolean).join(' · ') : 'Nothing open';
    const line = roomLine(doc);
    body.replaceChildren(
      ...(line ? [h('p', { style: 'margin:0;font-weight:600' }, line)] : []),
      ...groups.map((g) =>
        h(
          'div',
          { class: 'sum-group' },
          h('a', { class: 'sum-head', href: g.link }, h('span', {}, g.title), g.note ? h('span', { class: 'small muted' }, g.note) : h('span', { class: 'small muted' }, `${g.items.length} open`)),
          g.items.length ? h('ul', { class: 'checks' }, g.items.map(([lvl, t]) => h('li', {}, h('i', { class: `dot ${lvl}` }), h('span', {}, t)))) : null,
        ),
      ),
    );
  }, 0);
  return card;
}

/** Parts to order for this job: one line, orange when something has to be ordered today. */
function partsCard(doc: JobDoc): HTMLElement {
  const today = groupParts(doc.parts ?? []).today.length;
  return h(
    'a',
    { class: `card parts-card${today ? ' hot' : ''}`, href: href({ name: 'parts', jobId: doc.job.id }) },
    h('span', { class: 'step-icon', 'aria-hidden': 'true' }, icon(ICONS.cart)),
    h('span', { class: 'step-body' }, h('b', {}, 'Parts to order'), h('span', {}, listLine(doc.parts ?? []))),
    icon(ICONS.chevron),
  );
}

/** The punch list: one line, blue when something is open. */
function punchCard(doc: JobDoc): HTMLElement {
  const open = groupPunch(doc.punch ?? []).open.length;
  return h(
    'a',
    { class: `card parts-card punch-card${open ? ' hot' : ''}`, href: href({ name: 'punch', jobId: doc.job.id }) },
    h('span', { class: 'step-body' }, h('b', {}, 'Punch list'), h('span', {}, punchLine(doc.punch ?? []))),
    icon(ICONS.chevron),
  );
}

export async function renderJobHome(root: HTMLElement, jobId: string): Promise<void> {
  const store = jobs();
  let doc: JobDoc | null;
  try {
    doc = await store.get(jobId);
  } catch (err) {
    doc = null;
    toast(err instanceof Error ? err.message : 'Could not open that job.', 'error');
  }
  if (!doc) {
    root.replaceChildren(
      topbar('Job not found', { back: href({ name: 'jobs' }) }),
      h('main', {}, h('p', { class: 'empty' }, 'That job is not saved on this phone.')),
    );
    return;
  }
  let current: JobDoc = doc;

  const title = h('h1', {}, current.job.name);
  const savedNote = h('span', { class: 'saved-note', 'aria-live': 'polite' }, '');

  // Save shortly after typing stops, so every keystroke isn't a write.
  let timer: ReturnType<typeof setTimeout> | undefined;
  let pending: Promise<unknown> = Promise.resolve();
  function scheduleSave() {
    savedNote.textContent = 'Saving…';
    clearTimeout(timer);
    timer = setTimeout(() => {
      pending = store
        .save(current)
        .then((saved) => {
          current = saved;
          savedNote.textContent = 'Saved';
        })
        .catch(() => {
          savedNote.textContent = 'Not saved';
          toast('Could not save. Export the job file to keep a copy.', 'error');
        });
    }, 400);
  }
  // Flush a pending save if the user leaves the screen.
  window.addEventListener(
    'hashchange',
    () => {
      if (timer) {
        clearTimeout(timer);
        void pending.then(() => store.save(current));
      }
    },
    { once: true },
  );

  function textField(label: string, key: keyof Job, attrs: Record<string, string> = {}): HTMLElement {
    const input = h('input', { type: 'text', value: String(current.job[key] ?? ''), ...attrs });
    input.addEventListener('input', () => {
      (current.job[key] as string) = input.value;
      if (key === 'name') title.textContent = input.value || 'Untitled job';
      scheduleSave();
    });
    return h('label', { class: 'field' }, h('span', {}, label), input);
  }

  const presetSelect = h(
    'select',
    {},
    (Object.keys(PRESET_LABELS) as Preset[]).map((p) =>
      h('option', { value: p, selected: p === current.job.preset }, PRESET_LABELS[p]),
    ),
  );
  presetSelect.addEventListener('change', () => {
    current.job.preset = presetSelect.value as Preset;
    scheduleSave();
  });

  const notes = h('textarea', {}, current.job.notes);
  notes.addEventListener('input', () => {
    current.job.notes = notes.value;
    scheduleSave();
  });

  const more = menuButton('Job actions', [
    { label: 'Export file', run: () => downloadText(jobFileName(current), toJobFile(current)) },
    {
      label: 'Duplicate',
      run: async () => {
        await pending;
        const copy = await store.duplicate(current.job.id);
        go({ name: 'job', jobId: copy.job.id });
      },
    },
    {
      label: 'Delete',
      danger: true,
      run: async () => {
        if (!confirm(`Delete "${current.job.name}" from this phone?`)) return;
        clearTimeout(timer);
        timer = undefined;
        await store.remove(current.job.id);
        go({ name: 'jobs' });
      },
    },
  ]);

  const bar = topbar(current.job.name, { back: href({ name: 'jobs' }), actions: [more] });
  bar.querySelector('h1')?.replaceWith(title);

  // Job details live behind the Details button (owner, Nov 30).
  const details = h(
    'section',
    { class: 'card stack', hidden: true },
    h('div', { class: 'row' }, h('h2', {}, 'Job details'), h('span', { class: 'spacer' }), savedNote),
    h(
      'div',
      { class: 'form-grid' },
      textField('Job name', 'name', { autocomplete: 'off' }),
      textField('Client', 'client', { autocomplete: 'off' }),
      textField('Address', 'address', { autocomplete: 'street-address' }),
      textField('Contractor', 'contractor', { autocomplete: 'organization' }),
      textField('Date', 'date', { type: 'date' }),
      h('label', { class: 'field' }, h('span', {}, 'Who it is for'), presetSelect),
    ),
    h('label', { class: 'field' }, h('span', {}, 'Notes'), notes),
  );

  /* Job Planning Progress: the steps in job order. Tile and takeoff fill in just after the page shows. */
  const progressCount = h('span', { class: 'small muted' }, '');
  const progressBar = h('div', { class: 'progress-fill' });
  const stepsEl = h('div', { class: 'steps' });
  const continueBtn = h('a', { class: 'btn primary continue', href: '#' }, 'Continue');
  const detailsBtn = h(
    'button',
    {
      class: 'btn',
      type: 'button',
      'aria-expanded': 'false',
      onclick: () => {
        details.hidden = !details.hidden;
        detailsBtn.setAttribute('aria-expanded', String(!details.hidden));
        detailsBtn.textContent = details.hidden ? 'Details' : 'Hide details';
        if (!details.hidden) details.scrollIntoView({ block: 'start', behavior: 'smooth' });
      },
    },
    'Details',
  );
  const paintSteps = (steps: Step[]) => {
    const real = steps.filter((x) => !x.soon);
    const done = real.filter((x) => x.done).length;
    progressCount.textContent = `${done} of ${real.length} done`;
    progressBar.style.width = `${Math.round((done / real.length) * 100)}%`;
    const next = nextStep(steps);
    stepsEl.replaceChildren(
      ...steps.map((st, i) => {
        const mark = h('span', { class: 'step-mark', 'aria-hidden': 'true' }, st.done ? '' : String(i + 1));
        if (st.done) mark.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5 9-10"/></svg>';
        const icon = h('span', { class: 'step-icon', 'aria-hidden': 'true' });
        icon.innerHTML = namedIcon(st.icon);
        const body = h('span', { class: 'step-body' }, h('b', {}, st.title), h('span', {}, st.status));
        const cls = `step${st.done ? ' done' : ''}${st === next ? ' next' : ''}${st.soon ? ' soon' : ''}`;
        if (st.parts) {
          // A step with parts (Dec 3): the head opens the first part not done; each part is its own slim row.
          const head = st.link ? h('a', { class: 'step-head', href: st.link }, mark, body, icon) : h('div', { class: 'step-head' }, mark, body, icon);
          const rows = st.parts.map((p) => {
            const tick = h('span', { class: 'sp-mark', 'aria-hidden': 'true' });
            if (p.done) tick.innerHTML = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5 9-10"/></svg>';
            const pb = h('span', { class: 'sp-body' }, h('b', {}, p.title), h('span', {}, p.status));
            const pc = `step-part${p.done ? ' done' : ''}${st === next && p === nextPart(st) ? ' next' : ''}`;
            return p.link ? h('a', { class: pc, href: p.link }, tick, pb, h('span', { class: 'sp-go', 'aria-hidden': 'true' }, '›')) : h('div', { class: `${pc} off` }, tick, pb);
          });
          return h('div', { class: `${cls} group` }, head, h('div', { class: 'step-parts' }, ...rows));
        }
        return st.link ? h('a', { class: cls, href: st.link }, mark, body, icon) : h('div', { class: cls }, mark, body, icon);
      }),
    );
    const np = nextPart(next);
    continueBtn.textContent = np ? `Continue: ${np.title}` : 'All steps done';
    continueBtn.setAttribute('href', np?.link ?? '#');
    continueBtn.classList.toggle('disabled', !next);
  };
  paintSteps(jobSteps(current, false));
  setTimeout(() => paintSteps(jobSteps(current)), 0);

  const line = roomLine(current);
  const main = h(
    'main',
    { class: 'stack job-home' },
    line || current.job.client ? h('p', { class: 'small muted', style: 'margin:0' }, [line, current.job.client].filter(Boolean).join(' · ')) : null,
    h('div', { class: 'list-cards' }, partsCard(current), punchCard(current)),
    h(
      'section',
      { class: 'card stack' },
      h('div', { class: 'row' }, h('h2', {}, 'Job Planning Progress'), h('span', { class: 'spacer' }), progressCount),
      h('div', { class: 'progress' }, progressBar),
      stepsEl,
    ),
    summaryCard(current),
    details,
  );
  const actions = h('div', { class: 'bottom-actions' }, continueBtn, detailsBtn);

  root.replaceChildren(bar, main, actions);
}
