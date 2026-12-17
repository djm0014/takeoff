/**
 * Small line icons (Nov 29–30, 2026): one per kind of item, plus the floor
 * plan's views. Toilet, vanity, mirror and faucet are drawn in elevation from
 * the owner's reference pictures (redrawn, not copied): toilet from the front,
 * vanity with doors and legs and no bowl, mirror with a frame, a short faucet
 * with low handles. Stroke in currentColor so they follow light and dark. 24 × 24.
 */
import type { Item } from '../data/model';
import { isPoint, pointInfo } from './points';

const S = (inner: string) =>
  `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;

const ICONS: Record<string, string> = {
  // Partition in plan: the back wall and a short wall coming off it into the room.
  // A box hanging from the ceiling along a wall: ceiling line, wall, the box dashed.
  bulkhead: S('<path d="M2.5 3.5h19M3.5 3.5v17"/><path d="M3.5 10h9V3.5" stroke-dasharray="2.2 1.6"/>'),
  // An L-shaped outline, dashed, against the ceiling line.
  bulkheadShape: S('<path d="M2.5 3.5h19"/><path d="M3.5 3.5v17h7v-9h10v-8" stroke-dasharray="2.2 1.6"/>'),
  // A section cut: the dash-dot line with its two bubbles and arrows.
  section: S('<path d="M5 12h14" stroke-dasharray="3 1.5 1 1.5"/><circle cx="4" cy="12" r="2.2"/><circle cx="20" cy="12" r="2.2"/><path d="M4 9.8V6M20 9.8V6M2.5 7.5 4 5.5 5.5 7.5M18.5 7.5 20 5.5 21.5 7.5"/>'),
  partition: S('<path d="M2.5 4.5h19"/><rect x="10" y="4.5" width="4" height="14"/>'),
  // From the front: tank and its handle, seat, bowl, base.
  toilet: S('<rect x="6" y="2.5" width="12" height="6" rx="1.2"/><path d="M8.5 5.5h2.5"/><rect x="5" y="9.5" width="14" height="2.3" rx="1"/><path d="M6 11.8c0 3.6 2.6 5.7 6 5.7s6-2.1 6-5.7"/><path d="M9.5 17.3v4h5v-4"/>'),
  // Tub with its rounded basin and drain.
  tub: S('<rect x="2.5" y="5" width="19" height="14" rx="1"/><rect x="4.5" y="7" width="15" height="10" rx="4"/><circle cx="7" cy="12" r="0.9"/>'),
  // Shower: square pan, crossed, drain in the middle.
  shower: S('<rect x="3" y="3" width="18" height="18" rx="1"/><path d="M3 3l18 18M21 3L3 21"/><circle cx="12" cy="12" r="1.6"/>'),
  // Vanity cabinet: two doors, pulls, legs (no bowl).
  vanity: S('<path d="M3 6.5h18"/><rect x="4" y="6.5" width="16" height="11.5"/><path d="M12 6.5V18M10.3 10.5v2.2M13.7 10.5v2.2M6 18v3M18 18v3"/>'),
  // Door: leaf and its swing.
  door: S('<path d="M3 21h4M17 21h4M7 21V7"/><path d="M7 7a14 14 0 0 1 14 14"/>'),
  // Window in the wall.
  window: S('<rect x="2.5" y="8" width="19" height="8"/><path d="M2.5 12h19M12 8v8"/>'),
  // Mirror in a frame, with glints.
  mirror: S('<rect x="4.5" y="2" width="15" height="20" rx="1.5"/><rect x="6.8" y="4.3" width="10.4" height="15.4"/><path d="M9 6.8l-1 1M14.5 9l-5.2 5.2M15.5 16.2l-1 1"/>'),
  // A short faucet with low handles.
  faucet: S('<path d="M12 18v-7.5a3 3 0 0 0-6 0v.5"/><path d="M4.5 14h4M15.5 14h4M6.5 14v2M17.5 14v2M4 18h16v2.5H4z"/>'),
  // The job's steps: a survey clipboard, a tile grid, the takeoff list, a drawing sheet.
  survey: S('<rect x="5" y="4" width="14" height="17" rx="1.5"/><path d="M9 4V2.8h6V4M8.5 10l1.5 1.5 3-3M8.5 16l1.5 1.5 3-3M14.5 11h1.5M14.5 17h1.5"/>'),
  tile: S('<rect x="3.5" y="3.5" width="17" height="17"/><path d="M3.5 9.2h17M3.5 14.8h17M9.2 3.5v5.7M14.8 3.5v5.7M6.4 9.2v5.6M12 9.2v5.6M17.6 9.2v5.6M9.2 14.8v5.7M14.8 14.8v5.7"/>'),
  takeoff: S('<path d="M8 6h11M8 12h11M8 18h11"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>'),
  drawings: S('<path d="M5 2.5h10l4 4v15H5z"/><path d="M15 2.5v4h4M8 11h8v6H8zM8 14h3"/>'),
  // Wall items on the elevation (Dec 1): light bar, towel bar and ring, TP holder, robe hook, grab bar.
  lightBar: S('<rect x="3" y="8" width="18" height="5" rx="2.5"/><circle cx="7.5" cy="10.5" r="1"/><circle cx="16.5" cy="10.5" r="1"/><path d="M12 13v2M9 17l-1 2M15 17l1 2M12 17.5v2"/>'),
  towelBar: S('<path d="M5 9h14"/><circle cx="4" cy="9" r="1.5"/><circle cx="20" cy="9" r="1.5"/><path d="M7 9v9h10V9"/>'),
  towelRing: S('<rect x="10" y="3" width="4" height="3" rx="1"/><circle cx="12" cy="13.5" r="6.5"/>'),
  tpHolder: S('<path d="M4 6h10"/><circle cx="14" cy="12" r="5"/><circle cx="14" cy="12" r="1.5"/><path d="M14 17v4"/>'),
  robeHook: S('<rect x="9" y="3" width="6" height="4" rx="1"/><path d="M12 7v9a3 3 0 0 0 6 0"/>'),
  grabBar: S('<path d="M5 12h14"/><circle cx="4" cy="12" r="2"/><circle cx="20" cy="12" r="2"/>'),
  outlet: S('<rect x="6" y="3" width="12" height="18" rx="2"/><path d="M10 7v2M14 7v2M10 14v2M14 14v2"/>'),
  switch: S('<rect x="6" y="3" width="12" height="18" rx="2"/><rect x="10.5" y="7" width="3" height="10" rx="1"/>'),
  // Medicine cabinet: two doors and pulls.
  'medicine-cabinet': S('<rect x="4" y="3" width="16" height="18" rx="1"/><path d="M12 3v18M10 12h0.01M14 12h0.01"/>'),
};

/** The floor plan's views (owner's references): framing a scene for Design, a wrecking ball for Demo, studs and blocking for Framing. */
export const VIEW_ICONS: Record<'existing' | 'demo' | 'framing' | 'design', string> = {
  existing: S('<rect x="4" y="4" width="16" height="16"/><path d="M8 4v6h8"/>'),
  demo: S('<path d="M8 21h11a2 2 0 0 0 0-4H8a2 2 0 0 0 0 4z"/><path d="M11 17v-4h5l2.5 2.5V17"/><path d="M11 13L5.5 4l1.8-.8L13 13"/><path d="M5.5 4v7"/><circle cx="5.5" cy="13.3" r="2.3"/>'),
  framing: S('<path d="M3 4h18M3 6.5h18M3 20h18M5 6.5V20M10 6.5V20M14 6.5V20M19 6.5V20M5 12h5M10 14h4M14 12h5"/>'),
  design: S('<path d="M12 4h7.5a1 1 0 0 1 1 1v7.5"/><path d="M16 4v5.5h4.5"/><path d="M12 20H4.5a1 1 0 0 1-1-1v-7.5"/><path d="M8 20v-5.5H3.5"/>'),
};

/** An icon by name, for screens that aren't about one item (the job home's steps). */
export const namedIcon = (name: string): string => ICONS[name] ?? VIEW_ICONS[name as keyof typeof VIEW_ICONS] ?? S('<rect x="4" y="4" width="16" height="16" rx="2"/>');

/** The icon for an item: its drawing, or for a plumbing or electrical point, its ring and letter. */
export function itemIcon(it: Item): string {
  if (isPoint(it)) {
    const info = pointInfo(it);
    const color = info.trade === 'electrical' ? '#b07d12' : info.trade === 'mechanical' ? '#2f8a57' : '#2f6fb4';
    const size = info.tag.length > 1 ? 7.5 : 9;
    return `<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><circle cx="12" cy="12" r="9.5" fill="none" stroke="${color}" stroke-width="1.6"/><text x="12" y="12" text-anchor="middle" dominant-baseline="central" font-size="${size}" font-weight="700" fill="currentColor" font-family="inherit">${info.tag}</text></svg>`;
  }
  if (it.type === 'accessory' && typeof it.props.kind === 'string' && ICONS[it.props.kind]) return ICONS[it.props.kind]!;
  return ICONS[it.type] ?? S('<rect x="4" y="4" width="16" height="16" rx="2"/>');
}
