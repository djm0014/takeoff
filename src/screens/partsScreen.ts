/**
 * Parts to order (owner, Nov 30, 2026; sketches 7–10 on the UI canvas): a
 * job's list (orange) or the running list (yellow, dashed, notepad icon; not
 * tied to a job). Order today on top, Can wait under it, Ordered at the bottom.
 * Tap a part for its store buttons and the rest; tap the box to check it off.
 * The bell sets the end-of-day reminder (a phone calendar alert for now).
 */
import type { JobDoc } from '../data/model';
import { jobs } from '../data/storage';
import { autosave } from '../lib/autosave';
import { downloadText, h, icon, ICONS, shareText, toast } from '../lib/dom';
import { groupParts, listLine, partsText, markOrdered, newPart, searchUrl, shortDay, storeName, STORES, type Part, type When } from '../parts/parts';
import { DAY_LETTERS, DEFAULT_REMINDER, daysLabel, loadReminder, reminderIcs, saveReminder, timeLabel, type Reminder } from '../parts/reminder';
import { takeQuick } from '../parts/quick';
import { loadRunning, saveRunning } from '../parts/running';
import { quickBanner } from './shortcuts';
import { href } from '../router';
import { topbar } from './shell';

const BELL = 'M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 20h4';
const CHECK = 'M5 12l5 5 9-10';
export const NOTEPAD = 'M6 3h9l3 3v15H6zM9 9h6M9 13h6M9 17h3';

export async function renderParts(root: HTMLElement, jobId?: string): Promise<void> {
  const store = jobs();
  let doc: JobDoc | null = null;
  if (jobId) {
    try {
      doc = await store.get(jobId);
    } catch {
      toast('Could not open that job.', 'error');
    }
    if (!doc) {
      root.replaceChildren(topbar('Job not found', { back: href({ name: 'jobs' }) }), h('main', {}, h('p', { class: 'empty' }, 'That job is not saved on this phone.')));
      return;
    }
  }
  const job = doc;
  const running = !job;
  let parts: Part[] = job ? (job.parts ??= []) : loadRunning();
  const saver = job ? autosave(store, () => job, () => {}) : null;
  const save = () => {
    if (saver) saver.schedule();
    else if (!saveRunning(parts)) toast('Could not save the running list on this phone.', 'error');
  };

  const q = takeQuick(running ? 'running' : 'parts', jobId);
  if (q) {
    parts.push(newPart(q.text, { when: q.when ?? 'today' }));
    save();
  }

  let openId: string | null = null;
  const sub = h('div', { class: 'parts-sub' });
  const listEl = h('div', { class: 'parts-list' });
  const jobsNote = h('div', {});

  /* ---------- One part ---------- */
  function partCard(p: Part): HTMLElement {
    const done = !!p.ordered;
    const box = h('button', { class: 'part-check', type: 'button', 'aria-label': done ? `Not ordered yet: ${p.text}` : `Ordered: ${p.text}`, 'aria-pressed': String(done) });
    if (done) box.append(icon(CHECK));
    box.addEventListener('click', () => {
      if (p.ordered) p.ordered = null;
      else markOrdered(p);
      if (openId === p.id) openId = null;
      save();
      paint();
    });
    const meta = done
      ? [p.qty > 1 ? `× ${p.qty}` : '', p.note].filter(Boolean).join(' · ')
      : [`× ${p.qty}`, p.note || (running ? `added ${shortDay(p.addedAt)}` : '')].filter(Boolean).join(' · ');
    const body = h(
      'button',
      { class: 'part-body', type: 'button', 'aria-expanded': String(openId === p.id) },
      h('b', {}, p.text),
      meta ? h('span', {}, meta) : null,
    );
    body.addEventListener('click', () => {
      openId = openId === p.id ? null : p.id;
      paint();
    });
    const where = done ? h('span', { class: 'part-where' }, [storeName(p.ordered!.from), shortDay(p.ordered!.at)].filter(Boolean).join(' · ')) : null;
    const card = h('div', { class: `part-card${done ? ' done' : ''}${p.when === 'today' && !done ? ' today' : ''}` }, h('div', { class: 'part-row' }, box, body, where));
    if (openId === p.id) card.append(partMore(p));
    return card;
  }

  /** The opened part: store buttons, then today / can wait, count, and the rest. */
  function partMore(p: Part): HTMLElement {
    const stores = h(
      'div',
      { class: 'store-row' },
      STORES.map((s) =>
        h('a', { class: 'btn store-btn', href: searchUrl(s.key, p), target: '_blank', rel: 'noopener', onclick: () => { p.tried = s.key; save(); } }, s.name),
      ),
    );
    const whenSeg = h(
      'div',
      { class: 'seg', role: 'group', 'aria-label': 'When' },
      (['today', 'later'] as When[]).map((w) =>
        h('button', { type: 'button', 'aria-pressed': String(p.when === w), onclick: () => { p.when = w; save(); paint(); } }, w === 'today' ? 'Order today' : 'Can wait'),
      ),
    );
    const qty = h(
      'div',
      { class: 'qty' },
      h('button', { type: 'button', 'aria-label': 'One less', onclick: () => { p.qty = Math.max(1, p.qty - 1); save(); paint(); } }, '−'),
      h('span', {}, String(p.qty)),
      h('button', { type: 'button', 'aria-label': 'One more', onclick: () => { p.qty += 1; save(); paint(); } }, '+'),
    );
    const actions = h('div', { class: 'part-actions' });
    actions.append(
      h('button', { class: 'btn small-btn', type: 'button', onclick: () => editPart(p) }, 'Edit'),
    );
    if (!p.ordered) actions.append(h('button', { class: 'btn small-btn', type: 'button', onclick: () => { markOrdered(p, 'have'); openId = null; save(); paint(); } }, 'Have it'));
    if (running) actions.append(moveToJob(p));
    else actions.append(h('button', { class: 'btn small-btn', type: 'button', onclick: () => void moveToRunning(p) }, 'To running list'));
    actions.append(h('button', { class: 'btn small-btn danger', type: 'button', onclick: () => { parts.splice(parts.indexOf(p), 1); openId = null; save(); paint(); } }, 'Delete'));
    return h('div', { class: 'part-more' }, p.ordered ? null : stores, p.ordered ? null : h('div', { class: 'part-row2' }, whenSeg, qty), actions);
  }

  function editPart(p: Part) {
    const text = prompt('Part', p.text);
    if (text === null || !text.trim()) return;
    const note = prompt('Note (optional)', p.note);
    p.text = text.trim();
    if (note !== null) p.note = note.trim();
    save();
    paint();
  }

  /** A job picker: the select itself, so one tap opens the phone's own list. */
  function moveToJob(p: Part): HTMLElement {
    const sel = h('select', { class: 'mini-select move-select', 'aria-label': 'Move to a job' }, h('option', { value: '' }, 'Move to a job…'));
    void store.list().then((list) => sel.append(...list.map((j) => h('option', { value: j.id }, j.name))), () => {});
    sel.addEventListener('change', async () => {
      if (!sel.value) return;
      const target = await store.get(sel.value).catch(() => null);
      if (!target) return toast('Could not open that job.', 'error');
      (target.parts ??= []).push(p);
      await store.save(target);
      parts.splice(parts.indexOf(p), 1);
      save();
      openId = null;
      toast(`Moved to ${target.job.name}`);
      paint();
    });
    return sel;
  }

  async function moveToRunning(p: Part) {
    const list = loadRunning();
    list.push(p);
    if (!saveRunning(list)) return toast('Could not save the running list on this phone.', 'error');
    parts.splice(parts.indexOf(p), 1);
    save();
    openId = null;
    toast('Moved to the running list');
    paint();
  }

  /* ---------- The list ---------- */
  function paint() {
    const g = groupParts(parts);
    sub.textContent = listLine(parts);
    const head = (t: string, cls = '') => h('h2', { class: `parts-head ${cls}` }, t);
    const out: HTMLElement[] = [];
    if (!parts.length)
      out.push(h('p', { class: 'empty' }, running ? 'Nothing jotted down. Tap Jot it down for a part you need to grab, for any job or the truck.' : 'Nothing to order yet. Tap Add a part.'));
    if (g.today.length) out.push(head('Order today', 'hot'), ...g.today.map(partCard));
    if (g.later.length) out.push(head('Can wait'), ...g.later.map(partCard));
    if (g.ordered.length)
      out.push(
        h('div', { class: 'row parts-head-row' }, head('Ordered'), h('span', { class: 'spacer' }), h('button', { class: 'btn link-btn', type: 'button', onclick: () => { parts = parts.filter((p) => !p.ordered); if (job) job.parts = parts; save(); paint(); } }, 'Clear ordered')),
        ...g.ordered.map(partCard),
      );
    listEl.replaceChildren(...out);
    paintBell();
  }

  /* ---------- Running list: jobs with parts to order today ---------- */
  async function paintJobsNote() {
    if (!running) return;
    try {
      const list = await store.list();
      const rows: HTMLElement[] = [];
      for (const s of list) {
        const d = await store.get(s.id);
        const n = d?.parts ? groupParts(d.parts).today.length : 0;
        if (n) rows.push(h('a', { class: 'jobs-today', href: href({ name: 'parts', jobId: s.id }) }, h('b', {}, s.name), h('span', {}, `${n} to order today`)));
      }
      jobsNote.replaceChildren(...(rows.length ? [h('h2', { class: 'parts-head' }, 'On your jobs'), ...rows] : []));
    } catch {
      /* the running list still works */
    }
  }

  /* ---------- Bottom sheet: add a part, or the reminder ---------- */
  const sheet = h('div', { class: 'parts-sheet', hidden: true, role: 'dialog', 'aria-modal': 'false' });
  const scrim = h('div', { class: 'parts-scrim', hidden: true, onclick: () => closeSheet() });
  // Keep the sheet above the phone's keyboard (the visual viewport shrinks when it opens).
  const vv = window.visualViewport;
  const lift = () => {
    if (!vv) return;
    sheet.style.bottom = `${Math.max(0, window.innerHeight - vv.height - vv.offsetTop)}px`;
  };
  vv?.addEventListener('resize', lift);
  vv?.addEventListener('scroll', lift);
  window.addEventListener('hashchange', () => { vv?.removeEventListener('resize', lift); vv?.removeEventListener('scroll', lift); }, { once: true });

  // Done (or a tap outside) adds what's typed first (owner, Dec 10: "I am tempted to tap “done” after typing the
  // item. but done closes the window and doesn't add the item").
  let pending: (() => void) | null = null;
  function openSheet(title: string, body: HTMLElement) {
    pending = null;
    sheet.replaceChildren(
      h('div', { class: 'sheet-grab' }),
      h('div', { class: 'sheet-head' }, h('h2', {}, title), h('span', { class: 'spacer' }), h('button', { class: 'btn link-btn done-btn', type: 'button', onclick: () => closeSheet() }, 'Done')),
      body,
    );
    sheet.hidden = false;
    scrim.hidden = false;
    lift();
  }
  function closeSheet() {
    pending?.();
    pending = null;
    sheet.hidden = true;
    scrim.hidden = true;
    sheet.style.bottom = '';
  }

  // Remembered between adds: when, and (on a job) which list.
  let addWhen: When = 'today';
  let addRunning = running;
  function openAdd() {
    const text = h('input', { type: 'text', placeholder: running ? 'What do you need?' : 'Part, e.g. 3/4″ PEX elbows', enterkeyhint: 'enter', autocomplete: 'off', autocapitalize: 'sentences' });
    let qty = 1;
    const qtyEl = h('span', {}, '1');
    const note = h('input', { type: 'text', placeholder: 'note (optional)', autocomplete: 'off', enterkeyhint: 'enter' });
    const whenSeg = h('div', { class: 'seg', role: 'group', 'aria-label': 'When' });
    const paintWhen = () =>
      whenSeg.replaceChildren(
        ...(['today', 'later'] as When[]).map((w) => h('button', { type: 'button', 'aria-pressed': String(addWhen === w), onclick: () => { addWhen = w; paintWhen(); } }, w === 'today' ? 'Order today' : 'Can wait')),
      );
    paintWhen();
    const listSeg = h('div', { class: 'seg list-seg', role: 'group', 'aria-label': 'Which list' });
    const paintList = () =>
      listSeg.replaceChildren(
        h('button', { type: 'button', class: 'job-pick', 'aria-pressed': String(!addRunning), onclick: () => { addRunning = false; paintList(); } }, job?.job.name ?? 'This job'),
        h('button', { type: 'button', class: 'run-pick', 'aria-pressed': String(addRunning), onclick: () => { addRunning = true; paintList(); } }, 'Running list'),
      );
    paintList();
    const add = (keep = true) => {
      if (!text.value.trim()) return;
      const p = newPart(text.value, { qty, note: note.value.trim(), when: addWhen });
      if (running || !addRunning) {
        parts.push(p);
        save();
        paint();
      } else {
        const list = loadRunning();
        list.push(p);
        if (!saveRunning(list)) return toast('Could not save the running list on this phone.', 'error');
      }
      toast(`Added${!running && addRunning ? ' to the running list' : ''}: ${p.text}`);
      text.value = '';
      note.value = '';
      qty = 1;
      qtyEl.textContent = '1';
      // Still inside the tap (or Enter), so the phone keyboard stays up for the next one.
      if (keep) text.focus();
    };
    const onEnter = (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        add();
      }
    };
    text.addEventListener('keydown', onEnter);
    note.addEventListener('keydown', onEnter);
    const body = h(
      'div',
      { class: 'stack add-part' },
      text,
      h(
        'div',
        { class: 'row' },
        h('div', { class: 'qty' }, h('button', { type: 'button', 'aria-label': 'One less', onclick: () => { qty = Math.max(1, qty - 1); qtyEl.textContent = String(qty); } }, '−'), qtyEl, h('button', { type: 'button', 'aria-label': 'One more', onclick: () => { qty += 1; qtyEl.textContent = String(qty); } }, '+')),
        note,
      ),
      whenSeg,
      running ? null : listSeg,
      h('button', { class: 'btn primary block', type: 'button', onclick: () => add() }, 'Add · keep going'),
    );
    openSheet('Add a part', body);
    pending = () => add(false);
    // Focus inside the tap that opened the sheet (iPhone Safari only raises the keyboard then).
    text.focus();
  }

  /* ---------- The reminder ---------- */
  const bell = h('button', { class: 'bell', type: 'button', onclick: () => openReminder() });
  function paintBell() {
    const r = loadReminder();
    bell.replaceChildren(icon(BELL), r ? timeLabel(r.time, true) : '');
    bell.setAttribute('aria-label', r ? `Order reminder: ${timeLabel(r.time)} ${daysLabel(r.days)}` : 'Set an order reminder');
    bell.classList.toggle('set', !!r);
  }

  function openReminder() {
    const saved = loadReminder();
    const r: Reminder = structuredClone(saved ?? DEFAULT_REMINDER);
    const lead = h('p', { class: 'rem-lead' });
    const times = h('div', { class: 'seg time-seg', role: 'group', 'aria-label': 'Time' });
    const other = h('input', { type: 'time', class: 'time-other', value: r.time, 'aria-label': 'Other time' });
    other.addEventListener('change', () => {
      if (/^\d\d:\d\d$/.test(other.value)) r.time = other.value;
      paintRem();
    });
    const days = h('div', { class: 'day-row', role: 'group', 'aria-label': 'Days' });
    const paintRem = () => {
      lead.replaceChildren('Remind me at ', h('b', {}, timeLabel(r.time)), ` (${daysLabel(r.days).toLowerCase()}) to order anything marked `, h('b', {}, 'Order today'), ' that isn’t checked off.');
      times.replaceChildren(
        ...['15:00', '16:30', '18:00'].map((t) => h('button', { type: 'button', 'aria-pressed': String(r.time === t), onclick: () => { r.time = t; other.value = t; paintRem(); } }, timeLabel(t, true))),
      );
      days.replaceChildren(
        ...DAY_LETTERS.map((l, d) =>
          h('button', { type: 'button', 'aria-pressed': String(r.days.includes(d)), 'aria-label': ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][d], onclick: () => { r.days = r.days.includes(d) ? r.days.filter((x) => x !== d) : [...r.days, d]; paintRem(); } }, l),
        ),
      );
    };
    paintRem();
    const how = h(
      'div',
      { class: 'rem-how' },
      h('div', { class: 'rem-opt on' }, icon(CHECK), h('div', {}, h('b', {}, 'Phone calendar alert'), h('span', {}, 'Works now · a repeating alert in your calendar'))),
      h('div', { class: 'rem-opt off' }, h('i', {}), h('div', {}, h('b', {}, 'Text message'), h('span', {}, 'Later · needs accounts (Milestone 8)'))),
      h('div', { class: 'rem-opt off' }, h('i', {}), h('div', {}, h('b', {}, 'Email'), h('span', {}, 'Later · needs accounts (Milestone 8)'))),
    );
    const appUrl = `${location.origin}${location.pathname}#/parts`;
    const addBtn = h('button', {
      class: 'btn primary block',
      type: 'button',
      onclick: () => {
        if (!r.days.length) return toast('Pick at least one day.', 'error');
        downloadText('order-reminder.ics', reminderIcs(r, appUrl), 'text/calendar');
        saveReminder(r);
        paintBell();
        toast('Open the file to add it to your calendar');
      },
    }, saved ? 'Add the new time to my calendar' : 'Add to my calendar');
    const body = h(
      'div',
      { class: 'stack reminder' },
      lead,
      h('h3', { class: 'parts-head' }, 'Time'),
      h('div', { class: 'row' }, times, other),
      h('h3', { class: 'parts-head' }, 'Days'),
      days,
      h('h3', { class: 'parts-head' }, 'How'),
      how,
      h('p', { class: 'small muted rem-note' }, 'The calendar alert goes off at that time even on days you ordered everything: the phone can’t look at the list. Tapping the alert opens the running list, which shows any job with parts to order today. ', saved ? 'To change the time, add the new one, then delete the old “Order today’s parts” event in your calendar.' : ''),
      addBtn,
      saved ? h('button', { class: 'btn link-btn', type: 'button', onclick: () => { saveReminder(null); paintBell(); closeSheet(); toast('Reminder off here. Delete the “Order today’s parts” event in your calendar too.'); } }, 'Turn off the reminder') : null,
    );
    openSheet('Order reminder', body);
  }

  /* ---------- The screen ---------- */
  const title = running ? 'Running list' : 'Parts';
  const bar = topbar(title, { back: running ? href({ name: 'jobs' }) : href({ name: 'job', jobId: job!.job.id }), ...(running ? {} : { job: job!.job.name }), actions: [bell] });
  if (running) bar.querySelector('h1')?.before(h('span', { class: 'note-icon', 'aria-hidden': 'true' }, icon(NOTEPAD)));
  const main = h(
    'main',
    { class: 'stack parts-main' },
    q ? quickBanner(q) : null,
    h('div', { class: 'parts-sub-row' }, sub, running ? h('span', { class: 'small muted' }, 'Not tied to a job · quick thoughts') : null),
    listEl,
    jobsNote,
  );
  const sendTitle = running ? 'Running list' : `Parts to order · ${job!.job.name}`;
  const addBar = h(
    'div',
    { class: 'bottom-actions' },
    h('button', { class: 'btn primary continue', type: 'button', onclick: () => openAdd() }, icon(ICONS.plus), running ? 'Jot it down' : 'Add a part'),
    h('button', { class: 'btn', type: 'button', onclick: () => void shareText(sendTitle, partsText(parts, sendTitle)) }, icon(ICONS.send), 'Send'),
  );
  const screen = h('div', { class: `parts-screen ${running ? 'running' : 'job-parts'}` }, bar, main, addBar, scrim, sheet);
  root.replaceChildren(screen);
  paint();
  void paintJobsNote();
}
