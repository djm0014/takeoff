/**
 * Doors (owner, Dec 15): "show or hide door casings. that can be a helpful feature when designing in tight
 * spaces. so the settings would show and hide and set a default width for placing doors that can be
 * adjusted in the door object itself." Kept on this phone, for every job.
 */
export interface DoorSettings {
  /** Draw the casing around doors (plan, elevations, sheets). */
  casing: boolean;
  /** Casing width a new door starts with, inches. */
  width: number;
}

export const DOOR_STANDARD: DoorSettings = { casing: true, width: 2.25 };
const KEY = 'doorSettings';

export function loadDoors(): DoorSettings {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<DoorSettings> | null;
    const w = Number(v?.width);
    return { casing: v?.casing !== false, width: w >= 0 && w <= 12 ? w : DOOR_STANDARD.width };
  } catch {
    return { ...DOOR_STANDARD };
  }
}

export function saveDoors(s: DoorSettings): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* private mode */
  }
}
