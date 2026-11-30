/**
 * The running list: parts not tied to a job. Kept on this phone (like the
 * owner's prices) until sync and accounts (Milestone 8) moves it to the server.
 */
import type { Part } from './parts';

const KEY = 'runningParts';

export function loadRunning(): Part[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '[]') as unknown;
    return Array.isArray(v) ? (v as Part[]) : [];
  } catch {
    return [];
  }
}

export function saveRunning(parts: Part[]): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(parts));
    return true;
  } catch {
    return false;
  }
}
