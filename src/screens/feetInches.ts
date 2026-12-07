/** A length as feet and inches, on the app's number pad (the floor plan's room form, New job). */
import { formatInches, parseInches } from '../lib/inches';
import { keypadAttrs } from '../lib/keypad';
import { h } from '../lib/dom';

export function feetInches(label: string, value: number, onValue: (v: number) => void): HTMLElement {
  const ft = value > 0 ? Math.floor(value / 12 + 1e-9) : 0;
  const inch = value > 0 ? value - ft * 12 : 0;
  const ftIn = h('input', {
    type: 'text',
    autocomplete: 'off',
    value: value > 0 ? String(ft) : '',
    'aria-label': `${label} feet`,
    ...keypadAttrs({ unit: 'ft' }),
  });
  const inIn = h('input', {
    type: 'text',
    autocomplete: 'off',
    value: value > 0 && inch > 0 ? formatInches(inch, { mark: false }) : '',
    'aria-label': `${label} inches`,
    ...keypadAttrs(),
  });
  const update = () => {
    const f = ftIn.value.trim() === '' ? 0 : Number(ftIn.value);
    const i = inIn.value.trim() === '' ? 0 : parseInches(inIn.value);
    const badF = !Number.isFinite(f) || f < 0;
    const badI = i === null || i < 0;
    ftIn.setAttribute('aria-invalid', String(badF));
    inIn.setAttribute('aria-invalid', String(badI));
    if (!badF && !badI) onValue(f * 12 + (i ?? 0));
  };
  ftIn.addEventListener('input', update);
  inIn.addEventListener('input', update);
  return h(
    'div',
    { class: 'field' },
    h('span', {}, label),
    h('div', { class: 'ftin' }, ftIn, h('span', { class: 'unit' }, 'ft'), inIn, h('span', { class: 'unit' }, 'in')),
  );
}
