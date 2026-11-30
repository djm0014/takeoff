/**
 * Parts to order (owner, Nov 30, 2026): one list per job, plus a running list
 * that isn't tied to a job, for quick thoughts before they're forgotten.
 * Each part is "Order today" or "Can wait" instead of more lists. Store
 * buttons open Home Depot, Lowe's or Amazon with the part's words in the
 * search. Prices aren't shown: the stores have no public price feed.
 *
 * Later (owner): the takeoff could feed a job's list.
 */
import { newId } from '../data/model';

export type When = 'today' | 'later';
export type StoreKey = 'homedepot' | 'lowes' | 'amazon';
/** Where an ordered part came from: a store, or "have it" (already on hand). */
export type Source = StoreKey | 'have' | null;

export interface Part {
  id: string;
  text: string;
  qty: number;
  note: string;
  when: When;
  addedAt: string;
  /** The last store button tapped for it, so checking it off can say where it was ordered. */
  tried?: StoreKey;
  ordered: { at: string; from: Source } | null;
}

export const STORES: { key: StoreKey; name: string; url: (q: string) => string }[] = [
  { key: 'homedepot', name: 'Home Depot', url: (q) => `https://www.homedepot.com/s/${encodeURIComponent(q)}` },
  { key: 'lowes', name: 'Lowe’s', url: (q) => `https://www.lowes.com/search?searchTerm=${encodeURIComponent(q)}` },
  { key: 'amazon', name: 'Amazon', url: (q) => `https://www.amazon.com/s?k=${encodeURIComponent(q)}` },
];

export const storeName = (k: Source): string => (k === 'have' ? 'have it' : (STORES.find((s) => s.key === k)?.name ?? ''));

/** The search for a part: its words only (the count and note stay out of the store's search). */
export const searchUrl = (store: StoreKey, p: Pick<Part, 'text'>): string => STORES.find((s) => s.key === store)!.url(p.text.trim());

export function newPart(text: string, fields: Partial<Omit<Part, 'id' | 'text'>> = {}): Part {
  return { id: newId(), text: text.trim(), qty: 1, note: '', when: 'today', addedAt: new Date().toISOString(), ordered: null, ...fields };
}

export function markOrdered(p: Part, from: Source = p.tried ?? null, at = new Date()): void {
  p.ordered = { at: at.toISOString(), from };
}

export interface Groups {
  today: Part[];
  later: Part[];
  ordered: Part[];
}

/** Order today, then can wait (oldest first, as they were thought of), then ordered (newest first). */
export function groupParts(parts: Part[]): Groups {
  const open = parts.filter((p) => !p.ordered);
  const byAdded = (a: Part, b: Part) => a.addedAt.localeCompare(b.addedAt);
  return {
    today: open.filter((p) => p.when === 'today').sort(byAdded),
    later: open.filter((p) => p.when === 'later').sort(byAdded),
    ordered: parts.filter((p) => p.ordered).sort((a, b) => b.ordered!.at.localeCompare(a.ordered!.at)),
  };
}

const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;

/** One line for a list: "5 parts · 2 to order today", or "Nothing to order". */
export function listLine(parts: Part[]): string {
  const g = groupParts(parts);
  const open = g.today.length + g.later.length;
  if (!open) return parts.length ? 'All ordered' : 'Nothing to order';
  return [plural(open, 'part'), g.today.length ? `${g.today.length} to order today` : ''].filter(Boolean).join(' · ');
}

/** Short day for an ordered part: "Today", "Mon", or "Nov 3" past a week. */
export function shortDay(iso: string, now = new Date()): string {
  const d = new Date(iso);
  const days = Math.floor((new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime() - new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()) / 86400000);
  if (days <= 0) return 'Today';
  if (days < 7) return d.toLocaleDateString('en-US', { weekday: 'short' });
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

const dateLine = (d: Date) => d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });

/**
 * The list as a text message (owner, Nov 30, 2026): a dash for each part
 * instead of a checkbox, Order today first. Ordered parts are left out.
 */
export function partsText(parts: Part[], title: string, now = new Date()): string {
  const g = groupParts(parts);
  const line = (p: Part) => `- ${p.text}${p.qty > 1 ? ` (×${p.qty})` : ''}${p.note ? ` - ${p.note}` : ''}`;
  const out = [`${title} · ${dateLine(now)}`];
  if (g.today.length) out.push('', 'ORDER TODAY', ...g.today.map(line));
  if (g.later.length) out.push('', 'CAN WAIT', ...g.later.map(line));
  if (!g.today.length && !g.later.length) out.push('', 'Nothing left to order.');
  return out.join('\n');
}
