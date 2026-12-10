/**
 * The key plan on a wall screen (owner, Dec 5, 2026: elevations "linked like the
 * plans are"): the room small, the wall you're on lit, an arrow showing which
 * way you face it. Each wall is a tap target (`data-wall`) to go to it.
 */
import type { Id, JobDoc } from '../data/model';
import { geometry, minorWall, roomWalls } from './room';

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
  // Numbers (owner, Dec 10: "the numbers are clustered together"): a small tag on each wall, as the plan's; a
  // partition's short end gets none.
  const placed: { x: number; y: number }[] = [];
  let tags = '';
  g.walls.forEach((w, i) => {
    const wall = walls[i];
    if (!wall) return;
    const on = wall.id === wallId;
    const d = `M${P(w.start)}L${P(w.end)}`;
    if (minorWall(doc, wall) && !on) return;
    // A fat clear line to tap, the drawn line, and the wall's number.
    s += `<path class="kp-hit" data-wall="${wall.id}" d="${d}"/>`;
    const mid = { x: (w.start.x + w.end.x) / 2, y: (w.start.y + w.end.y) / 2 };
    const at = (u: number) => {
      const [x, y] = P({ x: mid.x - w.dirV.x * (u / k), y: mid.y - w.dirV.y * (u / k) }).split(' ').map(Number) as [number, number];
      return { x, y };
    };
    // On the wall itself, as the plan's tags. One that would land on another (a partition's two sides) moves into
    // its own side of the room, then out.
    const clear = (p: { x: number; y: number }) => !placed.some((q) => Math.hypot(q.x - p.x, q.y - p.y) < 8);
    const spot = [0, -7, -12, 7].map(at).find(clear) ?? at(0);
    placed.push(spot);
    tags += `<g class="kp-tag${on ? ' on' : ''}"><rect x="${r1(spot.x - 3.5)}" y="${r1(spot.y - 3.5)}" width="7" height="7" rx="2"/><text class="kp-n${on ? ' on' : ''}" x="${r1(spot.x)}" y="${r1(spot.y + 1.8)}" text-anchor="middle">${i + 1}</text></g>`;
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
  return `<svg class="key-plan" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${s}${lit}${tags}</svg>`;
}
