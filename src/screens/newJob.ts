/**
 * New job (owner, Dec 7, from the job home mock-up): asks about the room
 * first ("some may be perfect rectangles"). Length and width build a plain
 * rectangle ("Build it"); "More than four walls: draw by hand" opens Draw the
 * room. The name is optional and typed here, not in the browser's pop-up.
 */
import { createJob, type Project } from '../data/model';
import { jobs } from '../data/storage';
import { h, toast } from '../lib/dom';
import { keypadHeight, onKeypadChange } from '../lib/keypad';
import { ensureRoom, makeRectangle } from '../plan/room';
import { go } from '../router';
import { lengthField, TOO_SHORT } from './feetInches';
import { setHandoff } from './handoff';

/** `project`: start the job in that project (Home's "New job in this project"). */
export function openNewJob(opts: { project?: Project } = {}): void {
  let len = 0;
  let wid = 0;
  let busy = false;
  const name = h('input', { type: 'text', autocomplete: 'off', placeholder: 'New job', 'aria-label': 'Job name' });

  async function start(draw: boolean) {
    if (busy) return;
    if (!draw && !(len > 0 && wid > 0)) {
      toast('Enter the length and the width.', 'error');
      return;
    }
    if (!draw && (len < TOO_SHORT || wid < TOO_SHORT)) {
      toast("That’s under 2'. Tap ft after the feet: 8 ft 5 1/2.", 'error');
      return;
    }
    busy = true;
    try {
      const doc = createJob({ name: name.value.trim() || 'New job' });
      if (opts.project) doc.job.project = { ...opts.project };
      const room = ensureRoom(doc);
      if (!draw) makeRectangle(doc, room.id, len, wid);
      const saved = await jobs().save(doc);
      close();
      if (draw) {
        setHandoff({ jobId: saved.job.id, sketch: true });
        go({ name: 'plan', jobId: saved.job.id, view: 'existing' });
      } else go({ name: 'job', jobId: saved.job.id });
    } catch {
      busy = false;
      toast('Could not save the job. Private browsing can block saving on this phone.', 'error');
    }
  }

  const panel = h(
    'div',
    { class: 'nj-sheet', role: 'dialog', 'aria-label': 'New job' },
    h('div', { class: 'nj-grab', 'aria-hidden': 'true' }),
    h('div', { class: 'row' }, h('div', {}, h('h2', { style: 'margin:0' }, 'New job'), opts.project ? h('small', { class: 'muted' }, `In ${opts.project.name}`) : null), h('span', { class: 'spacer' }), h('button', { class: 'btn small-btn', type: 'button', onclick: () => close() }, 'Cancel')),
    h('label', { class: 'field' }, h('span', {}, 'Name (you can add it later)'), name),
    h('div', { class: 'nj-size' }, lengthField('Length', 0, (v) => (len = v)), lengthField('Width', 0, (v) => (wid = v))),
    h('button', { class: 'btn primary nj-build', type: 'button', onclick: () => void start(false) }, 'Build it'),
    h('button', { class: 'btn', type: 'button', onclick: () => void start(true) }, 'More than four walls: draw by hand'),
  );
  const layer = h('div', { class: 'nj-layer' }, panel);
  layer.addEventListener('click', (e) => {
    if (e.target === layer) close();
  });
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') close();
  };
  // Keep the sheet above the app's number pad.
  const paint = () => panel.style.setProperty('--kb', `${keypadHeight()}px`);
  const offKeypad = onKeypadChange(paint);
  function close() {
    offKeypad();
    document.removeEventListener('keydown', onKey);
    window.removeEventListener('hashchange', close);
    if (document.activeElement instanceof HTMLElement && layer.contains(document.activeElement)) document.activeElement.blur();
    layer.remove();
    document.documentElement.classList.remove('nj-open');
  }
  document.addEventListener('keydown', onKey);
  window.addEventListener('hashchange', close, { once: true });
  document.documentElement.classList.add('nj-open');
  document.body.append(layer);
  paint();
}
