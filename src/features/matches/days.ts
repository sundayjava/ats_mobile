/**
 * Days, as the person's own calendar sees them. The backend is asked for a
 * `YYYY-MM-DD` date together with the phone's time zone, so "today" is the
 * phone's today and a late match isn't filed under the wrong day.
 */
const two = (n: number) => String(n).padStart(2, '0');

/** `YYYY-MM-DD` of a local date. */
export const dayKey = (date: Date) => `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;

export function addDays(date: Date, days: number): Date {
  const next = new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
  return next;
}

/** The strip of days around `center`: three before, the day, three after. */
export function dayStrip(center: Date, before = 3, after = 3): string[] {
  const keys: string[] = [];
  for (let i = -before; i <= after; i++) keys.push(dayKey(addDays(center, i)));
  return keys;
}

/** The local date a `YYYY-MM-DD` names (noon, so a time-zone shift can't move it a day). */
export function parseDay(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y!, (m ?? 1) - 1, d ?? 1, 12);
}
