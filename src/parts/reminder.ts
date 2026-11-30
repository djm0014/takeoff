/**
 * The end-of-day order reminder (owner, Nov 30, 2026). For now it's a
 * repeating alert in the phone's calendar (an .ics file with an alarm): the
 * phone can't look at the list, so it goes off whether or not everything was
 * ordered. Text and email that skip a clean day need a server (Milestone 8).
 */

export interface Reminder {
  /** 24-hour "16:30". */
  time: string;
  /** 0 = Sunday … 6 = Saturday. */
  days: number[];
}

export const DEFAULT_REMINDER: Reminder = { time: '16:30', days: [1, 2, 3, 4, 5] };
const KEY = 'partsReminder';
const ICS_DAYS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
export const DAY_LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

/** The reminder saved on this phone, or null when none has been set. */
export function loadReminder(): Reminder | null {
  try {
    const r = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Reminder | null;
    return r && /^\d\d:\d\d$/.test(r.time) && Array.isArray(r.days) ? r : null;
  } catch {
    return null;
  }
}

export function saveReminder(r: Reminder | null): void {
  try {
    if (r) localStorage.setItem(KEY, JSON.stringify(r));
    else localStorage.removeItem(KEY);
  } catch {
    /* private browsing: the calendar alert still works */
  }
}

/** "4:30 PM", or "4:30" short. */
export function timeLabel(time: string, short = false): string {
  const [h, m] = time.split(':').map(Number) as [number, number];
  const h12 = h % 12 || 12;
  return `${h12}:${String(m).padStart(2, '0')}${short ? '' : h < 12 ? ' AM' : ' PM'}`;
}

/** "Weekdays", "Every day", or "M T W". */
export function daysLabel(days: number[]): string {
  const s = [...days].sort().join(',');
  if (s === '1,2,3,4,5') return 'Weekdays';
  if (s === '0,1,2,3,4,5,6') return 'Every day';
  return [...days].sort().map((d) => ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d]).join(' ');
}

/** Calendar files wrap lines past 75 bytes: the rest goes on the next line after a space. 60 characters keeps curly quotes under that. */
const fold = (line: string): string => {
  const parts: string[] = [];
  for (let i = 0; i < line.length; i += 60) parts.push(line.slice(i, i + 60));
  return parts.join('\r\n ');
};

const pad = (n: number) => String(n).padStart(2, '0');
const stamp = (d: Date) => `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`;

/**
 * A calendar file: a 10-minute event at the reminder time on the chosen days,
 * repeating weekly, with an alert when it starts. Times are the phone's own
 * (floating), so it follows the phone across time zones and daylight saving.
 */
export function reminderIcs(r: Reminder, appUrl: string, now = new Date()): string {
  const [h, m] = r.time.split(':').map(Number) as [number, number];
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m);
  const end = new Date(start.getTime() + 10 * 60000);
  const local = (d: Date) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
  const days = [...r.days].sort().map((d) => ICS_DAYS[d]).join(',');
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Bathroom Tools//Parts reminder//EN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:parts-reminder-${stamp(now)}@bathroom-tools`,
    `DTSTAMP:${stamp(now)}`,
    `DTSTART:${local(start)}`,
    `DTEND:${local(end)}`,
    `RRULE:FREQ=WEEKLY;BYDAY=${days}`,
    'SUMMARY:Order today’s parts',
    `DESCRIPTION:Anything marked Order today still not checked off? Open the parts list: ${appUrl}`,
    `URL:${appUrl}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    'DESCRIPTION:Order today’s parts',
    'TRIGGER:PT0M',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return lines.map(fold).join('\r\n') + '\r\n';
}
