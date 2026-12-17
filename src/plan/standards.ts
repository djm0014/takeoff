/**
 * Standard heights for things measured only along the wall so far (a vanity's top, a door's head…). Its own file so
 * the object library (`library.ts`) and the elevations (`elevation.ts`) can both read it without loading each other.
 */
export const EXISTING = { vanityTop: 32, doorHead: 80, windowSill: 36, windowHead: 72, tubRim: 15, toiletTank: 30, toiletSeat: 15 };
