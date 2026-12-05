/**
 * The key plan on a wall screen (owner, Dec 5, 2026: elevations "linked like the
 * plans are"): the room small, the wall you're on lit, an arrow showing which
 * way you face it. Each wall is a tap target (`data-wall`) to go to it.
 */
import type { Id, JobDoc } from '../data/model';
import { geometry, roomWalls } from './room';

const r1 = (v: number) => Math.round(v * 10) / 10;

export function keyPlanSvg(doc: JobDoc, roomId: Id, wallId: Id): string {
  const g = geometry(doc, roomId);
  const walls = roomWalls(doc, roomId);
  if (!g.walls.length) return '';
  const b = g.bounds;
  const span = Math.max(b.maxX - b.minX, b.maxY - b.minY, 1);
  // 100 units across, room in the middle 70.
  const k = 70 / span;
  const cx = (b.minX + b.maxX) / 2;
  const cy = (b.minY + b.maxY) / 2;
  const P = (p: { x: number; y: number }) => `${r1(50 + (p.x - cx) * k)} ${r1(50 + (p.y - cy) * k)}`;
  let s = `<path class="kp-room" d="M${g.inner.map(P).join('L')}${g.closed ? 'Z' : ''}"/>`;
  let lit = '';
  g.walls.forEach((w, i) => {
    const wall = walls[i];
    if (!wall) return;
    const on = wall.id === wallId;
    const d = `M${P(w.start)}L${P(w.end)}`;
    // A fat clear line to tap, the drawn line, and the wall's number outside it.
    s += `<path class="kp-hit" data-wall="${wall.id}" d="${d}"/>`;
    const mid = { x: (w.start.x + w.end.x) / 2, y: (w.start.y + w.end.y) / 2 };
    const out = { x: mid.x - w.dirV.x * (11 / k), y: mid.y - w.dirV.y * (11 / k) };
    s += `<text class="kp-n${on ? ' on' : ''}" x="${P(out).split(' ')[0]}" y="${r1(Number(P(out).split(' ')[1]) + 4)}" text-anchor="middle">${i + 1}</text>`;
    if (on) {
      lit = `<path class="kp-on" d="${d}"/>`;
      // Standing in the room, facing the wall.
      const from = { x: mid.x + w.dirV.x * (24 / k), y: mid.y + w.dirV.y * (24 / k) };
      const to = { x: mid.x + w.dirV.x * (6 / k), y: mid.y + w.dirV.y * (6 / k) };
      const [fx, fy] = P(from).split(' ').map(Number) as [number, number];
      const [tx, ty] = P(to).split(' ').map(Number) as [number, number];
      const ux = (tx - fx) / Math.hypot(tx - fx, ty - fy);
      const uy = (ty - fy) / Math.hypot(tx - fx, ty - fy);
      lit += `<path class="kp-arrow" d="M${fx} ${fy}L${tx} ${ty}M${r1(tx - ux * 6 - uy * 5)} ${r1(ty - uy * 6 + ux * 5)}L${tx} ${ty}L${r1(tx - ux * 6 + uy * 5)} ${r1(ty - uy * 6 - ux * 5)}"/>`;
    }
  });
  return `<svg class="key-plan" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${s}${lit}</svg>`;
}
