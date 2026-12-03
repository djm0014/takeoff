/**
 * Shortcuts (owner, Nov 30, 2026): a button beside the dark mode button on
 * every screen. It opens the job home and the lists: this job's parts to order
 * and punch list, and the running list, each with + to jot something down
 * right there. Meant to grow ("I'm sure it will grow to other items").
 */
import { jobs } from '../data/storage';
import { h, icon, ICONS } from '../lib/dom';
import { listLine, type When } from '../parts/parts';
import { punchLine } from '../parts/punch';
import { setQuick, type QuickKind } from '../parts/quick';
import { loadRunning } from '../parts/running';
import { href, parseRoute } from '../router';

export const BOLT = 'M13 2.5L4.5 13.5H11l-1 8 8.5-11H12z';
const ROW_ICONS: Record<'home' | 'notes' | QuickKind, string> = {
  notes: 'M12 3a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 8v4M12 15.5h.01',
  home: ICONS.home,
  parts: 'M3 4h2.5l2.2 11h10.6l2-8H7M9.5 20h.01M17 20h.01',
  punch: 'M9 4.5h6M9 3h6v3H9zM6 4.5H5v17h14v-17h-1M8.5 12l2 2 4-4.5M8.5 17.5h7',
  running: 'M6 3h9l3 3v15H6zM9 9h6M9 13h6M9 17h3',
};
const NAMES: Record<QuickKind, string> = { parts: 'Parts to order', punch: 'Punch list', running: 'Running list' };

/** The job the current screen belongs to, if any. */
function currentJobId(): string | undefined {
  const r = parseRoute(location.hash);
  return 'jobId' in r ? r.jobId : undefined;
}

/** Go to a list, even when it's the screen already showing (it re-opens and picks up the new item). */
function goTo(link: string) {
  if (location.hash === link) window.dispatchEvent(new HashChangeEvent('hashchange'));
  else location.hash = link;
}

export function shortcutsButton(): HTMLElement {
  const btn = h('button', { class: 'icon-btn shortcuts-btn', type: 'button', 'aria-label': 'Shortcuts', title: 'Shortcuts', 'aria-expanded': 'false' }, icon(BOLT));
  btn.addEventListener('click', () => openMenu(btn));
  return btn;
}

function openMenu(btn: HTMLElement) {
  document.querySelector('.shortcuts')?.remove();
  const jobId = currentJobId();
  const panel = h('div', { class: 'shortcuts', role: 'dialog', 'aria-label': 'Shortcuts' });
  const scrim = h('div', { class: 'shortcuts-scrim', onclick: () => close() });
  const wrap = h('div', { class: 'shortcuts-wrap' }, scrim, panel);
  const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
  function close() {
    wrap.remove();
    btn.setAttribute('aria-expanded', 'false');
    document.removeEventListener('keydown', onKey);
    window.removeEventListener('hashchange', close);
  }
  document.addEventListener('keydown', onKey);
  window.addEventListener('hashchange', close);

  const lines: Partial<Record<QuickKind | 'notes', HTMLElement>> = {};
  const link = (kind: 'home' | 'notes' | QuickKind, title: string, to: string, plus = true) => {
    const line = h('span', {}, '');
    if (kind !== 'home') lines[kind] = line;
    return h(
      'div',
      { class: `sc-row sc-${kind}` },
      h('a', { class: 'sc-link', href: to, onclick: () => close() }, h('span', { class: 'sc-icon' }, icon(ROW_ICONS[kind])), h('span', { class: 'sc-body' }, h('b', {}, title), line)),
      plus && kind !== 'home' && kind !== 'notes' ? h('button', { class: 'sc-plus', type: 'button', 'aria-label': `Add to ${title}`, onclick: () => quickForm(kind) }, icon(ICONS.plus)) : null,
    );
  };

  function menu() {
    const rows: HTMLElement[] = [];
    if (jobId) {
      rows.push(link('home', 'Job home', href({ name: 'job', jobId })));
      rows.push(link('parts', NAMES.parts, href({ name: 'parts', jobId })));
      rows.push(link('punch', NAMES.punch, href({ name: 'punch', jobId })));
      // Notes on the drawings (UX review, Dec 2): the notes page if there are open notes, else the drawings.
      rows.push(link('notes', 'Notes on the drawings', href({ name: 'drawings', jobId }), false));
    }
    rows.push(link('running', NAMES.running, href({ name: 'parts' })));
    panel.replaceChildren(h('div', { class: 'sc-head' }, h('b', {}, 'Shortcuts')), ...rows, ...(jobId ? [] : [h('p', { class: 'sc-note' }, 'Open a job for its parts and punch lists.')]));
    lines.running!.textContent = listLine(loadRunning());
    if (jobId)
      void jobs()
        .get(jobId)
        .then((d) => {
          if (!d) return;
          lines.parts!.textContent = listLine(d.parts ?? []);
          lines.punch!.textContent = punchLine(d.punch ?? []);
          const open = (d.drawNotes ?? []).filter((x) => !x.resolved && !x.archived).length;
          lines.notes!.textContent = open ? `${open} open` : 'None open';
          if (open) panel.querySelector('.sc-notes a')?.setAttribute('href', href({ name: 'drawings', jobId, sheet: 'N-1' }));
        }, () => {});
  }

  /** Jot it down without leaving the menu: the field takes the keyboard inside this tap. */
  function quickForm(kind: QuickKind) {
    const text = h('input', { type: 'text', placeholder: kind === 'punch' ? 'What needs fixing?' : 'What do you need?', enterkeyhint: 'done', autocomplete: 'off', autocapitalize: 'sentences' });
    const where = kind === 'punch' ? h('input', { type: 'text', placeholder: 'where (optional)', autocomplete: 'off', enterkeyhint: 'done' }) : null;
    let when: When = 'today';
    const seg = kind === 'punch' ? null : h('div', { class: 'seg', role: 'group', 'aria-label': 'When' });
    const paintSeg = () =>
      seg?.replaceChildren(...(['today', 'later'] as When[]).map((w) => h('button', { type: 'button', 'aria-pressed': String(when === w), onclick: () => { when = w; paintSeg(); } }, w === 'today' ? 'Order today' : 'Can wait')));
    paintSeg();
    const add = () => {
      if (!text.value.trim()) return text.focus();
      setQuick({ kind, jobId: kind === 'running' ? undefined : jobId, text: text.value.trim(), when, where: where?.value.trim(), from: location.hash });
      close();
      goTo(kind === 'running' ? href({ name: 'parts' }) : kind === 'parts' ? href({ name: 'parts', jobId: jobId! }) : href({ name: 'punch', jobId: jobId! }));
    };
    for (const el of [text, where])
      el?.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          add();
        }
      });
    panel.replaceChildren(
      h('div', { class: 'sc-head' }, h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Back to shortcuts', onclick: () => menu() }, icon(ICONS.back)), h('b', {}, `Add to ${NAMES[kind].toLowerCase()}`)),
      h('div', { class: 'sc-form' }, text, where, seg, h('button', { class: 'btn primary block', type: 'button', onclick: add }, 'Add')),
    );
    text.focus();
  }

  menu();
  btn.setAttribute('aria-expanded', 'true');
  document.body.append(wrap);
}

/** Shown on a list opened from a shortcut's +: what was added, and the way back to where you were. */
export function quickBanner(item: { text: string; from?: string }): HTMLElement {
  return h(
    'div',
    { class: 'quick-banner', role: 'status' },
    h('span', {}, 'Added: ', h('b', {}, item.text)),
    item.from && item.from !== location.hash ? h('button', { class: 'btn small-btn', type: 'button', onclick: () => history.back() }, 'Go back') : null,
  );
}
