/**
 * The vanity's own things' fields, for a sheet on any screen (owner, Dec 22, docs/details-plan.md step 3b): the
 * vanity zone edits the mirror or medicine cabinet, the light, sconces, built-in cabinet and the vanity right there,
 * instead of sending you to the vanity builder ("if one wants to adjust the layout of the elevation, they should just
 * tap the vanity in plan > open vanity viewer > unlock viewer > edit > lock").
 *
 * The fields are the vanity builder's (`OBJECTS`, `FIELDS`); fields that live on the floor plan show read only here.
 */
import { h } from '../lib/dom';
import { formatInches, parseInches } from '../lib/inches';
import { keypadAttrs } from '../lib/keypad';
import { href } from '../router';
import type { Id, Item } from '../data/model';
import { pointDetailBox } from '../screens/pointDetails';
import { keepVanityOutlet, vanityOutletPoint, type VanityOutletKey } from './bind';
import { OBJECTS, type ObjKey } from './objects';
import { FIELDS, HAS, PRESETS, READ_ONLY, optsOf, txt, type ChoiceField, type Field, type NumField, type VanityD } from './settings';
import { solve, vOf } from './solve';

export interface ObjSheetCtx {
  jobId: Id;
  wallId: Id;
  D: VanityD;
  /** Something changed: save and redraw; `structural` when the fields shown may change too. */
  changed: (structural: boolean) => void;
}

/** The vanity builder's thing behind a vanity extra's id (`vx-<type>-n`), or the vanity itself. */
export function objOfExtra(id: string, it?: Item | null): ObjKey | null {
  if (it?.type === 'vanity') return 'vanity';
  if (id.startsWith('vx-mirror') || id.startsWith('vx-medicine-cabinet')) return 'mirror';
  if (id.startsWith('vx-vanity-light')) return 'light';
  if (id.startsWith('vx-sconce')) return 'sconce';
  if (id.startsWith('vx-storage-cabinet')) return 'cab';
  return null;
}

export const objTitle = (key: ObjKey, D: VanityD) => OBJECTS[key].title(D);
export const objIcon = (key: ObjKey) => OBJECTS[key].icon;

/** The fields of one of the vanity's things, as a sheet's body. The vanity's sheet also has the faucet's. */
export function objSheetBody(ctx: ObjSheetCtx, key: ObjKey): HTMLElement {
  const { D } = ctx;
  const plan = (D._plan ?? '').split(',');
  const onPlan = (id: string) => READ_ONLY.has(id) || plan.includes(id) || OBJECTS[key].locked.includes(id);

  function chips(label: string, options: [string, string][], current: string, onPick: (v: string) => void) {
    return h(
      'div',
      { class: 'chips', role: 'radiogroup', 'aria-label': label },
      options.map(([k, l]) => h('button', { type: 'button', role: 'radio', 'aria-checked': String(k === current), onclick: () => onPick(k) }, l)),
    );
  }

  function fieldEl(f: Field): HTMLElement | null {
    if (f.show && !f.show(D)) return null;
    if (f.t === 'snap') {
      const snap = (where: 'L' | 'R' | 'A') => () => {
        const w = vOf(D, 'cabw');
        D.cabx = where === 'L' ? '0' : where === 'R' ? formatInches(Math.max(0, vOf(D, 'wall') - w), { mark: false }) : '';
        ctx.changed(true);
      };
      return h(
        'div',
        { class: 'field wide' },
        h('span', {}, f.label),
        h(
          'div',
          { class: 'chips' },
          h('button', { type: 'button', onclick: snap('L') }, 'Tight to left wall'),
          h('button', { type: 'button', onclick: snap('R') }, 'Tight to right wall'),
          h('button', { type: 'button', onclick: snap('A') }, '15″ past the toilet'),
        ),
      );
    }
    if (f.t === 'has') {
      return h(
        'div',
        { class: 'field wide' },
        h('span', {}, f.label),
        h(
          'div',
          { class: 'chips', role: 'group', 'aria-label': f.label },
          HAS.filter(([k]) => k !== 'bid' || D.wc !== 'none').map(([k, l, on, set]) =>
            h('button', { type: 'button', 'aria-pressed': String(on(D)), 'data-has': k, onclick: () => { set(D, !on(D)); ctx.changed(true); } }, l),
          ),
        ),
      );
    }
    return valueField(f as NumField | ChoiceField);
  }

  function valueField(f: NumField | ChoiceField): HTMLElement {
    const label = txt(f.label, D);
    const hint = txt(f.hint, D);
    if (f.t === 'num') {
      if (onPlan(f.id)) {
        // Where the vanity sits lives on the floor plan (a measurement lives in one place).
        return h(
          'div',
          { class: 'field' },
          h('span', {}, label),
          h('div', { class: 'readonly' }, formatInches(vOf(D, f.id))),
          h('small', { class: 'muted' }, h('a', { href: href({ name: 'plan', jobId: ctx.jobId }) }, 'Change it in the floor plan')),
        );
      }
      const input = h('input', { type: 'text', autocomplete: 'off', value: D[f.id] ?? '', ...keypadAttrs({ nudge: true }) });
      input.addEventListener('input', () => {
        D[f.id] = input.value;
        input.setAttribute('aria-invalid', String(input.value.trim() !== '' && parseInches(input.value) === null));
        ctx.changed(false);
      });
      return h('label', { class: 'field' }, h('span', {}, label), input, hint ? h('small', { class: 'muted' }, hint) : null);
    }
    return h(
      'div',
      { class: 'field wide' },
      h('span', {}, label),
      chips(label, optsOf(f.opts, D), D[f.id] ?? '', (k) => {
        D[f.id] = k;
        if (f.id === 'preset' && PRESETS[k]) Object.assign(D, PRESETS[k]);
        // Switching the light to its box height starts from where the box is now.
        if (f.id === 'lset' && k === 'aff' && !D.laff) {
          const box = solve(D).lights[0]?.box;
          if (box !== undefined) D.laff = formatInches(Math.round(box * 16) / 16, { mark: false });
        }
        ctx.changed(true);
      }),
      hint ? h('small', { class: 'muted' }, hint) : null,
    );
  }

  const els = (ids: string[]) => ids.map((k) => (FIELDS[k] ? fieldEl(FIELDS[k]!) : null)).filter((x): x is HTMLElement => !!x);
  const def = OBJECTS[key];
  const locked = els(def.locked.filter((k) => !['exdx', 'lbx', 'lbh'].includes(k) || plan.includes(k)));
  const fields = els(def.fields);
  const more = els(def.more);
  const outlet = (k: VanityOutletKey) => {
    const pt = vanityOutletPoint(D, ctx.wallId, k);
    return pt ? pointDetailBox(pt, () => { keepVanityOutlet(D, pt, k); ctx.changed(false); }) : null;
  };
  const faucet = key === 'vanity' ? els([...OBJECTS.faucet.fields]) : [];
  return h(
    'div',
    { class: 'stack' },
    fields.length ? h('div', { class: 'form-grid' }, fields) : null,
    faucet.length ? h('h3', { class: 'small' }, 'Faucet') : null,
    faucet.length ? h('div', { class: 'form-grid' }, faucet) : null,
    key === 'outlet' ? outlet('rec') : key === 'bidet' ? outlet('bid') : key === 'wallout' ? outlet('wo') : null,
    more.length ? h('details', { class: 'more' }, h('summary', {}, 'More'), h('div', { class: 'form-grid' }, more)) : null,
    locked.length ? h('details', { class: 'more' }, h('summary', {}, 'On the floor plan'), h('div', { class: 'form-grid' }, locked)) : null,
  );
}
