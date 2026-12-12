/**
 * A job's punch list (owner, Nov 30, 2026): things to fix or finish, jotted
 * down as they're seen. Open on top, Done under it. Blue, so it doesn't read
 * as the parts list (orange) or the running list (yellow).
 */
import type { JobDoc } from '../data/model';
import { jobs } from '../data/storage';
import { autosave } from '../lib/autosave';
import { h, icon, ICONS, shareText, toast } from '../lib/dom';
import { newPart, shortDay } from '../parts/parts';
import { archiveDone, archiveText, doneText, groupPunch, newPunch, punchLine, punchText, type PunchItem } from '../parts/punch';
import { takeQuick } from '../parts/quick';
import { href } from '../router';
import { quickBanner } from './shortcuts';
import { topbar } from './shell';

const CHECK = 'M5 12l5 5 9-10';

export async function renderPunch(root: HTMLElement, jobId: string): Promise<void> {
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
  let items: PunchItem[] = (job.punch ??= []);
  const saver = autosave(store, () => job, () => {});
  const save = () => saver.schedule();

  const q = takeQuick('punch', jobId);
  if (q) {
    items.push(newPunch(q.text, { where: q.where ?? '' }));
    save();
  }

  const sendTitle = `Punch list · ${job.job.name}`;
  let openId: string | null = null;
  const sub = h('div', { class: 'parts-sub' });
  const listEl = h('div', { class: 'parts-list' });

  function card(it: PunchItem): HTMLElement {
    const done = !!it.done;
    const box = h('button', { class: 'part-check', type: 'button', 'aria-label': done ? `Not done: ${it.text}` : `Done: ${it.text}`, 'aria-pressed': String(done) });
    if (done) box.append(icon(CHECK));
    box.addEventListener('click', () => {
      it.done = it.done ? null : { at: new Date().toISOString() };
      if (openId === it.id) openId = null;
      save();
      paint();
    });
    const meta = [it.where, done ? `done ${shortDay(it.done!.at)}` : `found ${shortDay(it.addedAt)}`].filter(Boolean).join(' · ');
    const body = h('button', { class: 'part-body', type: 'button', 'aria-expanded': String(openId === it.id) }, h('b', {}, it.text), h('span', {}, meta));
    body.addEventListener('click', () => {
      openId = openId === it.id ? null : it.id;
      paint();
    });
    const c = h('div', { class: `part-card${done ? ' done' : ''}` }, h('div', { class: 'part-row' }, box, body));
    if (openId === it.id)
      c.append(
        h(
          'div',
          { class: 'part-more' },
          h(
            'div',
            { class: 'part-actions' },
            h('button', { class: 'btn small-btn', type: 'button', onclick: () => edit(it) }, 'Edit'),
            done
              ? null
              : h('button', {
                  class: 'btn small-btn',
                  type: 'button',
                  onclick: () => {
                    (job.parts ??= []).push(newPart(it.text, { note: it.where }));
                    save();
                    toast('Added to the parts list');
                  },
                }, 'Order a part for it'),
            h('button', { class: 'btn small-btn danger', type: 'button', onclick: () => { items.splice(items.indexOf(it), 1); openId = null; save(); paint(); } }, 'Delete'),
          ),
        ),
      );
    return c;
  }

  let archiveOpen = false;
  /** An archived item: tap for Put back or Delete. */
  function archivedRow(it: PunchItem): HTMLElement {
    const body = h(
      'button',
      { class: 'part-body', type: 'button', 'aria-expanded': String(openId === it.id), onclick: () => { openId = openId === it.id ? null : it.id; paint(); } },
      h('b', {}, it.text),
      h('span', {}, [it.where, it.done ? `done ${shortDay(it.done.at)}` : '', `archived ${shortDay(it.archived!)}`].filter(Boolean).join(' · ')),
    );
    const c = h('div', { class: 'part-card done archived' }, h('div', { class: 'part-row' }, body));
    if (openId === it.id)
      c.append(
        h(
          'div',
          { class: 'part-more' },
          h(
            'div',
            { class: 'part-actions' },
            h('button', { class: 'btn small-btn', type: 'button', onclick: () => { delete it.archived; openId = null; save(); paint(); } }, 'Put back on the list'),
            h('button', { class: 'btn small-btn danger', type: 'button', onclick: () => { if (!confirm(`Delete "${it.text}" for good?`)) return; items.splice(items.indexOf(it), 1); openId = null; save(); paint(); } }, 'Delete'),
          ),
        ),
      );
    return c;
  }

  function edit(it: PunchItem) {
    const text = prompt('Punch item', it.text);
    if (text === null || !text.trim()) return;
    const where = prompt('Where (optional)', it.where);
    it.text = text.trim();
    if (where !== null) it.where = where.trim();
    save();
    paint();
  }

  function paint() {
    const g = groupPunch(items);
    sub.textContent = punchLine(items);
    const head = (t: string, cls = '') => h('h2', { class: `parts-head ${cls}` }, t);
    const out: HTMLElement[] = [];
    if (!items.length) out.push(h('p', { class: 'empty' }, 'Nothing on the punch list. Tap Add to punch list when you see something to fix or finish.'));
    if (g.open.length) out.push(head('Open', 'hot'), ...g.open.map(card));
    // Done: send them, then archive them off the screen (owner, Dec 1: "share the completed tasks on the screen
    // before archiving and deleting from the screen").
    if (g.done.length)
      out.push(
        h(
          'div',
          { class: 'row parts-head-row' },
          head('Done'),
          h('span', { class: 'spacer' }),
          h('button', { class: 'btn small-btn', type: 'button', onclick: () => void shareText(`${sendTitle} done`, doneText(items, sendTitle)) }, icon(ICONS.send), 'Send done'),
          h(
            'button',
            {
              class: 'btn small-btn',
              type: 'button',
              onclick: () => {
                const n = archiveDone(items);
                openId = null;
                save();
                paint();
                toast(`${n} archived. They're in the archive at the bottom.`);
              },
            },
            'Archive',
          ),
        ),
        ...g.done.map(card),
      );
    // The archive: the job's master list of finished items.
    if (g.archived.length) {
      const arch = h(
        'details',
        { class: 'punch-archive', open: archiveOpen },
        h('summary', {}, h('span', {}, `Archive · ${g.archived.length}`), h('span', { class: 'small muted' }, 'the job’s finished items')),
        h(
          'div',
          { class: 'stack' },
          h('div', { class: 'row' }, h('button', { class: 'btn small-btn', type: 'button', onclick: () => void shareText(`${sendTitle} archive`, archiveText(items, sendTitle)) }, icon(ICONS.send), 'Send the archive')),
          ...g.archived.map(archivedRow),
        ),
      );
      arch.addEventListener('toggle', () => (archiveOpen = arch.open));
      out.push(arch);
    }
    listEl.replaceChildren(...out);
  }

  /* ---------- Add sheet (same as the parts list's) ---------- */
  const sheet = h('div', { class: 'parts-sheet', hidden: true, role: 'dialog' });
  const scrim = h('div', { class: 'parts-scrim', hidden: true, onclick: () => closeSheet() });
  const vv = window.visualViewport;
  const lift = () => {
    if (vv) sheet.style.bottom = `${Math.max(0, window.innerHeight - vv.height - vv.offsetTop)}px`;
  };
  vv?.addEventListener('resize', lift);
  vv?.addEventListener('scroll', lift);
  window.addEventListener('hashchange', () => { vv?.removeEventListener('resize', lift); vv?.removeEventListener('scroll', lift); }, { once: true });
  // Done (or a tap outside) adds what's typed first (owner, Dec 10: "I am tempted to tap “done” after typing the
  // item. but done closes the window and doesn't add the item").
  let pending: (() => void) | null = null;
  function closeSheet() {
    pending?.();
    pending = null;
    sheet.hidden = true;
    scrim.hidden = true;
    sheet.style.bottom = '';
  }
  function openAdd() {
    const text = h('input', { type: 'text', placeholder: 'What needs fixing, e.g. caulk tub to tile', enterkeyhint: 'enter', autocomplete: 'off', autocapitalize: 'sentences' });
    const where = h('input', { type: 'text', placeholder: 'where (optional), e.g. wall 2', autocomplete: 'off', enterkeyhint: 'enter' });
    const add = (keep = true) => {
      if (!text.value.trim()) return;
      const it = newPunch(text.value, { where: where.value.trim() });
      items.push(it);
      save();
      paint();
      toast(`Added: ${it.text}`);
      text.value = '';
      where.value = '';
      if (keep) text.focus();
    };
    pending = () => add(false);
    for (const el of [text, where])
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          add();
        }
      });
    sheet.replaceChildren(
      h('div', { class: 'sheet-grab' }),
      h('div', { class: 'sheet-head' }, h('h2', {}, 'Add to punch list'), h('span', { class: 'spacer' }), h('button', { class: 'btn link-btn done-btn', type: 'button', onclick: () => closeSheet() }, 'Done')),
      h('div', { class: 'stack add-part' }, text, where, h('button', { class: 'btn primary block', type: 'button', onclick: () => add() }, 'Add · keep going')),
    );
    sheet.hidden = false;
    scrim.hidden = false;
    lift();
    text.focus();
  }

  const bar = topbar('Punch list', { back: href({ name: 'job', jobId }), job: job.job.name });
  const main = h('main', { class: 'stack parts-main' }, q ? quickBanner(q) : null, h('div', { class: 'parts-sub-row' }, sub, h('span', { class: 'small muted' }, 'Just on this phone for now')), listEl);
  const addBar = h(
    'div',
    { class: 'bottom-actions' },
    h('button', { class: 'btn primary continue', type: 'button', onclick: () => openAdd() }, icon(ICONS.plus), 'Add to punch list'),
    h('button', { class: 'btn', type: 'button', onclick: () => void shareText(sendTitle, punchText(items, sendTitle)) }, icon(ICONS.send), 'Send'),
  );
  root.replaceChildren(h('div', { class: 'parts-screen punch' }, bar, main, addBar, scrim, sheet));
  paint();
}
