import type { ISODate } from './types';

const DAY_MS = 86_400_000;
const pad = (n: number) => String(n).padStart(2, '0');

/** Local calendar date of a Date object. */
export function toISODate(d: Date): ISODate {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Today's local date. In components use `useToday()` instead: it updates at midnight. */
export function todayISO(now: Date = new Date()): ISODate {
  return toISODate(now);
}

/** Current local time as 'HH:mm'. Call from event handlers, not during render. */
export function nowTime(now: Date = new Date()): string {
  return `${pad(now.getHours())}:${pad(now.getMinutes())}`;
}

export function isISODate(value: unknown): value is ISODate {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const t = Date.parse(`${value}T00:00:00Z`);
  return !Number.isNaN(t) && new Date(t).toISOString().slice(0, 10) === value;
}

// Date arithmetic runs in UTC so daylight-saving changes cannot shift a day.
const toUtc = (d: ISODate) => Date.parse(`${d}T00:00:00Z`);

export function addDays(date: ISODate, days: number): ISODate {
  return new Date(toUtc(date) + days * DAY_MS).toISOString().slice(0, 10);
}

/** Whole days from `from` to `to` (negative if `to` is earlier). */
export function daysBetween(from: ISODate, to: ISODate): number {
  return Math.round((toUtc(to) - toUtc(from)) / DAY_MS);
}

/** The `n` dates ending with `end`, oldest first. */
export function lastNDays(end: ISODate, n: number): ISODate[] {
  return Array.from({ length: n }, (_, i) => addDays(end, i - n + 1));
}

/** 'YYYY-MM' */
export const monthKey = (date: ISODate) => date.slice(0, 7);

/** 0 = Sunday … 6 = Saturday */
export const weekdayIndex = (date: ISODate) => new Date(toUtc(date)).getUTCDay();

/** '28 Dec' by default; pass Intl options for other shapes, e.g. `{ weekday: 'short' }`. */
export function formatDate(
  date: ISODate,
  options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' },
): string {
  return new Intl.DateTimeFormat('en-GB', { ...options, timeZone: 'UTC' }).format(toUtc(date));
}

/** 'Today', 'Tomorrow', 'Yesterday', 'in 5 days', '3 days ago'. */
export function relativeDay(date: ISODate, today: ISODate): string {
  const n = daysBetween(today, date);
  if (n === 0) return 'Today';
  if (n === 1) return 'Tomorrow';
  if (n === -1) return 'Yesterday';
  return n > 0 ? `in ${n} days` : `${-n} days ago`;
}

export function msUntilNextMidnight(now: Date = new Date()): number {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return next.getTime() - now.getTime();
}
