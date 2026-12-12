/**
 * The phone's swipe back in Build (owner, Dec 12): "swiping back in that mode essentially exits
 * build and then goes back to a page prior to the page prior to entering build mode." Build isn't
 * a page, so a swipe went past it. Now going into Build adds a step to the phone's history, on the
 * same screen: swiping back leaves Build and stays put, like Leave Build.
 *
 * Every history step is numbered so a swipe's direction is known. A Build step left behind (Build
 * left by its button, or by going to another screen) is skipped over in the direction of the swipe.
 */

type Step = { navI?: number; build?: true };

let leave: (() => void) | null = null;
let last = 0;
let counter = 0;

/** The screen in Build says how to leave it. One screen builds at a time; the newest wins. */
export function onLeaveBuild(fn: () => void): void {
  leave = fn;
}

const state = (): Step => (history.state && typeof history.state === 'object' ? (history.state as Step) : {});
const building = () => document.documentElement.classList.contains('build-mode');

function next(): number {
  try {
    counter = Math.max(counter, Number(sessionStorage.getItem('navI')) || 0) + 1;
    sessionStorage.setItem('navI', String(counter));
  } catch {
    counter += 1;
  }
  return counter;
}

/** A new step (a link, a typed hash): give it a number. */
function stamp() {
  const s = state();
  if (s.navI == null) history.replaceState({ ...s, navI: next() }, '');
  last = state().navI!;
}

export function startBuildHistory(): void {
  stamp();
  window.addEventListener('hashchange', stamp);
  window.addEventListener('popstate', () => {
    const s = state();
    if (s.navI == null) return stamp(); // a new step, not a swipe
    const back = s.navI < last;
    last = s.navI;
    if (s.build) {
      // A Build step whose Build is over: pass it by.
      if (back) history.back();
      else history.forward();
      return;
    }
    // Swiped back off this screen's Build step: same screen, so the hash didn't change. Leave Build.
    if (back && building()) leave?.();
  });

  new MutationObserver(() => {
    const on = building();
    const s = state();
    if (on && !s.build) history.pushState({ navI: next(), build: true }, '');
    else if (!on && s.build) history.back(); // left by its button: take the step back off
    if (on || s.build) last = state().navI ?? last;
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
}
