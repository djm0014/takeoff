/**
 * Small line icons for the floor plan's cards (Nov 29, 2026): one per kind of
 * item, drawn like its plan symbol, seen from above. Stroke in currentColor so
 * they follow light and dark. 24 × 24.
 */
import type { Item } from '../data/model';
import { isPoint, pointInfo } from './points';

const S = (inner: string) =>
  `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;

const ICONS: Record<string, string> = {
  // Tank against the wall, bowl in front.
  toilet: S('<rect x="6" y="2.5" width="12" height="5" rx="1"/><ellipse cx="12" cy="15" rx="5" ry="6.5"/>'),
  // Tub with its rounded basin and drain.
  tub: S('<rect x="2.5" y="5" width="19" height="14" rx="1"/><rect x="4.5" y="7" width="15" height="10" rx="4"/><circle cx="7" cy="12" r="0.9"/>'),
  // Shower: square pan, crossed, drain in the middle.
  shower: S('<rect x="3" y="3" width="18" height="18" rx="1"/><path d="M3 3l18 18M21 3L3 21"/><circle cx="12" cy="12" r="1.6"/>'),
  // Vanity with an oval basin.
  vanity: S('<rect x="2.5" y="5" width="19" height="14" rx="1"/><ellipse cx="12" cy="12.5" rx="5.5" ry="4"/>'),
  // Door: leaf and its swing.
  door: S('<path d="M3 21h4M17 21h4M7 21V7"/><path d="M7 7a14 14 0 0 1 14 14"/>'),
  // Window in the wall.
  window: S('<rect x="2.5" y="8" width="19" height="8"/><path d="M2.5 12h19M12 8v8"/>'),
  // Mirror, with a glint.
  mirror: S('<rect x="5" y="2.5" width="14" height="19" rx="1.5"/><path d="M9 7l-2 2M12 7l-5 5"/>'),
  // Medicine cabinet: two doors and pulls.
  'medicine-cabinet': S('<rect x="4" y="3" width="16" height="18" rx="1"/><path d="M12 3v18M10 12h0.01M14 12h0.01"/>'),
};

/** The icon for an item: its drawing, or for a plumbing or electrical point, its ring and letter. */
export function itemIcon(it: Item): string {
  if (isPoint(it)) {
    const info = pointInfo(it);
    const color = info.trade === 'electrical' ? '#b07d12' : '#2f6fb4';
    const size = info.tag.length > 1 ? 7.5 : 9;
    return `<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><circle cx="12" cy="12" r="9.5" fill="none" stroke="${color}" stroke-width="1.6"/><text x="12" y="12" text-anchor="middle" dominant-baseline="central" font-size="${size}" font-weight="700" fill="currentColor" font-family="inherit">${info.tag}</text></svg>`;
  }
  return ICONS[it.type] ?? S('<rect x="4" y="4" width="16" height="16" rx="2"/>');
}
