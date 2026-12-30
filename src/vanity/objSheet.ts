/**
 * The vanity's own things' fields, for a sheet on any screen (owner, Dec 22, docs/details-plan.md step 3b): the
 * vanity zone edits the mirror or medicine cabinet, the light, sconces, built-in cabinet and the vanity right there,
 * instead of sending you to the vanity builder ("if one wants to adjust the layout of the elevation, they should just
 * tap the vanity in plan > open vanity viewer > unlock viewer > edit > lock").
 *
 * The fields are the vanity builder's (`OBJECTS`, `FIELDS`); fields that live on the floor plan show read only here.
 */
import { h, icon, toast } from '../lib/dom';
import { formatInches, parseInches } from '../lib/inches';
import { keypadAttrs } from '../lib/keypad';
import { href } from '../router';
import type { Id, Item } from '../data/model';
import { pointDetailBox } from '../screens/pointDetails';
import { keepVanityOutlet, vanityOutletPoint, type VanityOutletKey } from './bind';
import { OBJECTS, type ObjKey } from './objects';
import { FIELDS, HAS, PRESETS, READ_ONLY, SECTIONS, STEPS, optsOf, txt, type ChoiceField, type Field, type NumField, type PicsField, type VanityD } from './settings';
import { solve, vOf, type VanityResult } from './solve';
import { canRelink, isVKey, linkedTo, relink, unlink } from './drag';
import { midway, refsFor, type Ref } from './wallItems';

const LOCK = 'M7 11V8a5 5 0 0 1 10 0v3M5 11h14v10H5z';
const UNLOCK = 'M7 11V8a5 5 0 0 1 9.5-2M5 11h14v10H5z';
const fmtN = (v: number) => formatInches(v, { mark: false });
/** The two things last picked to center each thing between, for the session. */
const centerPicks = new Map<string, [string, string]>();

export interface ObjSheetCtx {
  jobId: Id;
  wallId: Id;
  D: VanityD;
  /** Something changed: save and redraw; `structural` when the fields shown may change too. */
  changed: (structural: boolean) => void;
  /** The layout as worked out now, and the things added on the wall (for Link and Center between). */
  R?: VanityResult | null;
  wallItems?: Item[];
  /** Editing (not locked): Link / Unlink show only then. */
  build?: boolean;
}

/** The vanity builder's thing behind a vanity extra's id (`vx-<type>-n`), or the vanity itself. */
export function objOfExtra(id: string, it?: Item | null): ObjKey | null {
  if (it?.type === 'vanity') return 'vanity';
  if (id.startsWith('vx-mirror') || id.startsWith('vx-medicine-cabinet')) return 'mirror';
  if (id.startsWith('vx-vanity-light')) return 'light';
  if (id.startsWith('vx-sconce')) return 'sconce';
  if (id.startsWith('vx-storage-cabinet')) return 'cab';
  if (id.startsWith('vanity-outlet:')) return id.endsWith(':wo') ? 'wallout' : id.endsWith(':bid') ? 'bidet' : 'outlet';
  return null;
}

/** A row of picture buttons, one picked (the shower glass's look, `.glass-pics`). */
export function vanityPics(f: PicsField, current: string, onPick: (k: string) => void): HTMLElement {
  return h(
    'div',
    { class: `glass-pics vanity-pics${f.opts.length === 4 ? ' four' : ''}`, role: 'radiogroup', 'aria-label': f.label },
    f.opts.map(([k, label]) => {
      const b = h('button', { type: 'button', role: 'radio', 'aria-checked': String(k === current), [`data-${f.id}`]: k, onclick: () => onPick(k) });
      b.innerHTML = `${f.pic(k)}<span>${label}</span>`;
      return b;
    }),
  );
}

export const objTitle = (key: ObjKey, D: VanityD) => OBJECTS[key].title(D);
export const objIcon = (key: ObjKey) => OBJECTS[key].icon;

/** One field of the vanity's settings as an input or chips; `onPlan` ones read only (they live on the floor plan). */
export function vanityFields(ctx: ObjSheetCtx, onPlan: (id: string) => boolean = () => false) {
  const { D } = ctx;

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
    if (f.t === 'pics') return picsField(f);
    if (f.t === 'note') {
      const hint = txt(f.hint, D);
      return h('div', { class: 'field', 'data-note': f.id }, h('span', {}, txt(f.label, D)), h('div', { class: 'readonly' }, f.value(D)), hint ? h('small', { class: 'muted' }, hint) : null);
    }
    return valueField(f as NumField | ChoiceField);
  }

  /** Picked from pictures, like the shower's glass (owner, Dec 30). */
  function picsField(f: PicsField): HTMLElement {
    const cur = f.get ? f.get(D) : (D[f.id] ?? '');
    return h(
      'div',
      { class: 'field wide' },
      h('span', {}, f.label),
      vanityPics(f, cur, (k) => {
        if (f.set) f.set(D, k);
        else D[f.id] = k;
        ctx.changed(true);
      }),
    );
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
  return { fieldEl, els };
}

/** The fields of one of the vanity's things, as a sheet's body. The vanity's sheet also has the faucet's. */
export function objSheetBody(ctx: ObjSheetCtx, key: ObjKey): HTMLElement {
  const { D } = ctx;
  const plan = (D._plan ?? '').split(',');
  // Where the vanity and toilet sit is typed in their own boxes (the screen's), not these.
  const { els } = vanityFields(ctx, (id) => READ_ONLY.has(id) || plan.includes(id) || OBJECTS[key].locked.includes(id));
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
    linkBox(ctx, key),
    fields.length ? h('div', { class: 'form-grid' }, fields) : null,
    centerRow(ctx, key),
    faucet.length ? h('h3', { class: 'small' }, 'Faucet') : null,
    faucet.length ? h('div', { class: 'form-grid' }, faucet) : null,
    key === 'outlet' ? outlet('rec') : key === 'bidet' ? outlet('bid') : key === 'wallout' ? outlet('wo') : null,
    more.length ? h('details', { class: 'more' }, h('summary', {}, 'More'), h('div', { class: 'form-grid' }, more)) : null,
    locked.length ? h('details', { class: 'more' }, h('summary', {}, 'On the floor plan'), h('div', { class: 'form-grid' }, locked)) : null,
  );
}

/**
 * Linked to another thing (owner, Dec 6): Unlink to drag it; Link again puts it back on the rule (centered on the
 * sink, over the mirror, beside them, past the toilet). Only while editing.
 */
function linkBox(ctx: ObjSheetCtx, key: ObjKey): HTMLElement | null {
  const { D, R } = ctx;
  if (!ctx.build || !R || !isVKey(key) || key === 'vanity' || key === 'toilet') return null;
  const to = linkedTo(D, R, key);
  if (!to && !canRelink(D, R, key)) return null;
  const btn = h('button', {
    class: 'btn small-btn',
    type: 'button',
    onclick: () => {
      if (to) {
        unlink(D, R, key);
        toast('Unlinked: it stays where you put it now');
      } else {
        relink(D, key);
        toast('Linked again');
      }
      ctx.changed(true);
    },
  }, to ? 'Unlink' : 'Link again');
  return h(
    'div',
    { class: `lock-box${to ? '' : ' unlocked'}` },
    h('div', { class: 'row' }, icon(to ? LOCK : UNLOCK), h('b', {}, to ? `Linked to ${to}` : 'Unlinked: placed by hand'), h('span', { class: 'spacer' }), btn),
    h('span', { class: 'small muted' }, to ? 'Unlink to drag it on the drawing.' : 'Drag it on the drawing, or type the numbers.'),
  );
}

/** Center up and down between two lines picked from the wall: a snap, not a rule (owner: "it is a visual thing"). */
function centerRow(ctx: ObjSheetCtx, key: ObjKey): HTMLElement | null {
  const { D, R } = ctx;
  if (!ctx.build || !R || !OBJECTS[key].centerUp || (key === 'light' && D.lt !== 'bar')) return null;
  const refs: Ref[] = refsFor(D, R, ctx.wallItems ?? [], key).up;
  if (refs.length < 2) return null;
  const cur = key === 'mirror' ? (R.mirs[0] ? (R.mirs[0].b + R.mirs[0].t) / 2 : 60) : (R.lights[0]?.box ?? 80);
  const memo = `${ctx.wallId}:${key}`;
  const below = [...refs].reverse().find((x) => x.at < cur - 1 / 32) ?? refs[0]!;
  const above = refs.find((x) => x.at > cur + 1 / 32) ?? refs[refs.length - 1]!;
  const [k1, k2] = centerPicks.get(memo) ?? [below.key, above.key];
  const sel = (label: string, k: string) => h('select', { class: 'mini-select', 'aria-label': label }, refs.map((x) => h('option', { value: x.key, selected: x.key === k }, x.label)));
  const a = sel('Center up and down: first', k1);
  const b = sel('Center up and down: second', k2);
  const go = h('button', {
    class: 'btn small-btn',
    type: 'button',
    onclick: () => {
      const ra = refs.find((x) => x.key === a.value);
      const rb = refs.find((x) => x.key === b.value);
      if (!ra || !rb || ra.key === rb.key) return toast('Pick two different things to center between.', 'error');
      centerPicks.set(memo, [ra.key, rb.key]);
      const at = midway(ra.at, rb.at);
      if (key === 'mirror') {
        // Centered on the light box: hold the box where it is, or it would follow the mirror.
        if (rb.key === 'light' || ra.key === 'light') {
          if (D.lset !== 'aff' && R.lights[0]) {
            D.lset = 'aff';
            D.laff = fmtN(R.lights[0].box);
          }
        }
        D.place = 'bot';
        D.mb = fmtN(Math.round((at - vOf(D, 'mh') / 2) * 16) / 16);
      } else {
        D.lset = 'aff';
        D.laff = fmtN(at);
      }
      ctx.changed(true);
    },
  }, 'Center ↕');
  return h('div', { class: 'center-row' }, h('span', { class: 'center-label' }, 'Center up and down between'), h('div', { class: 'center-picks' }, a, b, go));
}

/** The vanity's setup questions, one step at a time (the vanity builder's, Dec 13): `go` moves between them. */
export function setupBody(ctx: ObjSheetCtx, qi: number, go: (to: 'back' | 'next' | 'done') => void): HTMLElement {
  const { D } = ctx;
  const { fieldEl } = vanityFields(ctx);
  const vs = STEPS.filter((st) => !st.show || st.show(D));
  const i = Math.max(0, Math.min(qi, vs.length - 1));
  const st = vs[i]!;
  const last = i === vs.length - 1;
  return h(
    'div',
    { class: 'stack setup-body' },
    h('p', { class: 'small muted', style: 'margin:0' }, `Vanity setup · step ${i + 1} of ${vs.length}`),
    h('h3', {}, st.t),
    st.p ? h('p', { class: 'muted', style: 'margin:0' }, txt(st.p, D)) : null,
    h('div', { class: 'form-grid' }, st.f.filter((id) => !st.when?.[id] || st.when[id]!(D)).map((id) => fieldEl(FIELDS[id]!)).filter((x): x is HTMLElement => !!x)),
    h(
      'div',
      { class: 'row' },
      h('button', { class: 'btn', type: 'button', disabled: i === 0, onclick: () => go('back') }, 'Back'),
      h('span', { class: 'spacer' }),
      h('button', { class: 'btn primary', type: 'button', onclick: () => go(last ? 'done' : 'next') }, last ? 'Finish setup' : 'Next'),
    ),
    last ? null : h('button', { class: 'btn', type: 'button', onclick: () => go('done') }, 'Skip the rest'),
  );
}
export const setupSteps = (D: VanityD) => STEPS.filter((st) => !st.show || st.show(D)).length;

/** Every vanity setting, in the vanity builder's sections (its full form), each folding. */
export function settingsBody(ctx: ObjSheetCtx, open: Map<number, boolean>): HTMLElement {
  const { D } = ctx;
  const plan = (D._plan ?? '').split(',');
  const { fieldEl } = vanityFields(ctx, (id) => READ_ONLY.has(id) || plan.includes(id));
  return h(
    'div',
    { class: 'stack' },
    SECTIONS.map((sec, i) => {
      if (sec.title === 'Toilet' && D.wc === 'none') return null;
      const fields = sec.fields.map(fieldEl).filter((x): x is HTMLElement => !!x);
      const d = h('details', { class: 'sec', open: open.get(i) ?? false }, h('summary', {}, h('b', {}, sec.title)), h('div', { class: 'form-grid' }, fields));
      d.addEventListener('toggle', () => open.set(i, d.open));
      return d;
    }).filter((x): x is HTMLDetailsElement => !!x),
  );
}
