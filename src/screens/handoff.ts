/**
 * From the job home or New job to the floor plan, once (owner, Dec 7: the job
 * home only shows; placing something puts you in Build). The floor plan takes
 * it as it opens: draw the room by hand, or add a thing in Build with its
 * sheet open. Like `parts/quick.ts`, the screen that opens does the change, so
 * nothing writes over it.
 */
import type { PlanItemType } from '../plan/items';

export interface Handoff {
  jobId: string;
  /** Open Draw the room (New job: "More than four walls: draw by hand"). */
  sketch?: boolean;
  /** Add this in Build and open its sheet (the job home's "What's in the room now?"). */
  add?: PlanItemType;
}

let pending: Handoff | null = null;

export function setHandoff(h: Handoff): void {
  pending = h;
}

/** What's waiting for this job's floor plan, once. */
export function takeHandoff(jobId: string): Handoff | null {
  const p = pending;
  if (!p || p.jobId !== jobId) return null;
  pending = null;
  return p;
}
