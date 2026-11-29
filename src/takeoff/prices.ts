/**
 * The owner's prices, kept on this phone for every job (localStorage). Not in
 * the job file: they're the business's prices, not the job's. Missing or
 * unreadable storage just means the sample prices show.
 */
import { PRODUCTS, type ProductKey } from './takeoff';

const KEY = 'takeoffPrices';

export function loadPrices(): Partial<Record<ProductKey, number>> {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Record<string, unknown>;
    const out: Partial<Record<ProductKey, number>> = {};
    for (const k of Object.keys(PRODUCTS) as ProductKey[]) if (typeof raw[k] === 'number' && Number.isFinite(raw[k])) out[k] = raw[k] as number;
    return out;
  } catch {
    return {};
  }
}

export function savePrices(p: Partial<Record<ProductKey, number>>): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    /* private mode or full: prices last until the app closes */
  }
}
