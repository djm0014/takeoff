/**
 * Simple / Detailed in a point's sheet (owner, Dec 9), the same on the floor
 * plan and the wall screens. Simple: just its name. Detailed: the owner's
 * choices for that kind (gangs and type, box and what it feeds, pipe size and
 * material, drain size, fan CFM and duct). Tap a picked choice again to clear it.
 */
import type { Item } from '../data/model';
import { h } from '../lib/dom';
import { keypadAttrs } from '../lib/keypad';
import { formatInches, parseInches } from '../lib/inches';
import { detailFields, detailOf, hasDetails, isDetailed, pointWords, rememberMode, setDetail, setDetailed } from '../plan/pointDetail';

export function pointDetailBox(it: Item, onChange: () => void): HTMLElement | null {
  if (!hasDetails(it)) return null;
  const box = h('div', { class: 'pd-box stack' });
  const words = h('p', { class: 'pd-words' });
  const paint = () => {
    const on = isDetailed(it);
    const d = detailOf(it);
    words.textContent = pointWords(it);
    const mode = h(
      'div',
      { class: 'rd-switch pd-mode', role: 'radiogroup', 'aria-label': 'Simple or detailed' },
      ([
        [false, 'Simple'],
        [true, 'Detailed'],
      ] as [boolean, string][]).map(([v, t]) =>
        h(
          'button',
          {
            type: 'button',
            role: 'radio',
            'aria-selected': String(on === v),
            'aria-checked': String(on === v),
            onclick: () => {
              if (on === v) return;
              setDetailed(it, v);
              rememberMode(it.status === 'new' ? 'new' : 'existing', v);
              paint();
              onChange();
            },
          },
          t,
        ),
      ),
    );
    const fields = on
      ? detailFields(it).map((f) => {
          if (f.options === 'inches') {
            const input = h('input', { type: 'text', autocomplete: 'off', value: d[f.key] ?? '', 'aria-label': f.label, placeholder: '8 1/4', ...keypadAttrs() });
            input.addEventListener('change', () => {
              const v = input.value.trim();
              const n = v === '' ? null : parseInches(v);
              const ok = v === '' || (n !== null && n > 0);
              input.setAttribute('aria-invalid', String(!ok));
              if (!ok) return;
              setDetail(it, f.key, n === null ? null : formatInches(n, { mark: false }));
              words.textContent = pointWords(it);
              onChange();
            });
            return h('label', { class: 'field pd-num' }, h('span', {}, f.label), input);
          }
          if (f.options === 'number') {
            const input = h('input', { type: 'text', autocomplete: 'off', value: d[f.key] ?? '', 'aria-label': f.label, placeholder: '80', ...keypadAttrs() });
            input.addEventListener('input', () => {
              const v = input.value.trim();
              const ok = v === '' || /^\d+$/.test(v);
              input.setAttribute('aria-invalid', String(!ok));
              if (!ok) return;
              setDetail(it, f.key, v || null);
              words.textContent = pointWords(it);
              onChange();
            });
            return h('label', { class: 'field pd-num' }, h('span', {}, f.label), input);
          }
          return h(
            'div',
            { class: 'field' },
            h('span', {}, f.label),
            h(
              'div',
              { class: 'chips', role: 'radiogroup', 'aria-label': f.label },
              f.options.map(([v, t]) =>
                h(
                  'button',
                  {
                    type: 'button',
                    role: 'radio',
                    'aria-checked': String(d[f.key] === v),
                    onclick: () => {
                      setDetail(it, f.key, d[f.key] === v ? null : v);
                      paint();
                      onChange();
                    },
                  },
                  t,
                ),
              ),
            ),
          );
        })
      : [];
    box.replaceChildren(mode, ...(on ? [words] : []), ...fields);
  };
  paint();
  return box;
}
