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

/** Under 2′: almost surely feet typed without the ft key. */
export const TOO_SHORT = 24;

/**
 * A length in one field on the app's number pad (owner, Dec 7: "input feet,
 * inches and fractions in one field"): 8 ft 5 1/2 → 8′ 5 1/2. A line under it
 * reads the length back (8′-5 1/2″), or says to tap ft when it's under 2′.
 */
export function lengthField(label: string, value: number, onValue: (v: number) => void): HTMLElement {
  const input = h('input', {
    type: 'text',
    autocomplete: 'off',
    value: value > 0 ? formatInches(value, { feet: true, mark: false }).replace("'-", "' ") : '',
    placeholder: "8' 5 1/2",
    'aria-label': label,
    ...keypadAttrs(),
  });
  const read = h('span', { class: 'len-read small muted' }, '');
  const update = () => {
    const v = input.value.trim() === '' ? 0 : parseInches(input.value);
    const bad = v === null || v < 0;
    input.setAttribute('aria-invalid', String(bad));
    read.classList.toggle('warn', !bad && v! > 0 && v! < TOO_SHORT);
    read.textContent = bad ? 'Not a length' : !v ? '' : v < TOO_SHORT ? `${formatInches(v)}: tap ft after the feet` : formatInches(v, { feet: true });
    onValue(bad ? 0 : v!);
  };
  input.addEventListener('input', update);
  update();
  return h('label', { class: 'field len-field' }, h('span', {}, label), input, read);
}
