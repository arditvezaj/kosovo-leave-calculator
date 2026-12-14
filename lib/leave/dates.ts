/**
 * Date helpers for the leave engine.
 *
 * Every date is an ISO string "YYYY-MM-DD" with no time zone. Arithmetic is
 * done in UTC so daylight-saving changes and the user's time zone never shift
 * a day.
 */

export type ISODate = string;

const DAY_MS = 86_400_000;

const ISO_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function isValidISO(value: string): boolean {
  const m = ISO_RE.exec(value);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const dt = new Date(Date.UTC(y, mo - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === mo - 1 &&
    dt.getUTCDate() === d
  );
}

function parts(iso: ISODate): [number, number, number] {
  const m = ISO_RE.exec(iso);
  if (!m) throw new Error(`Invalid ISO date: ${iso}`);
  return [Number(m[1]), Number(m[2]), Number(m[3])];
}

/** Days since 1970-01-01. */
export function toDayNumber(iso: ISODate): number {
  const [y, m, d] = parts(iso);
  return Math.round(Date.UTC(y, m - 1, d) / DAY_MS);
}

export function fromDayNumber(n: number): ISODate {
  const dt = new Date(n * DAY_MS);
  return makeISO(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
}

export function makeISO(y: number, m: number, d: number): ISODate {
  return `${String(y).padStart(4, "0")}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

export function yearOf(iso: ISODate): number {
  return parts(iso)[0];
}

export function addDays(iso: ISODate, days: number): ISODate {
  return fromDayNumber(toDayNumber(iso) + days);
}

/**
 * Adds calendar months. If the target month is too short, the day is clamped
 * to its last day (31.01 + 1 month = 28/29.02).
 */
export function addMonths(iso: ISODate, months: number): ISODate {
  const [y, m, d] = parts(iso);
  const total = y * 12 + (m - 1) + months;
  const ny = Math.floor(total / 12);
  const nm = (total % 12) + 1;
  const last = daysInMonth(ny, nm);
  return makeISO(ny, nm, Math.min(d, last));
}

export function addYears(iso: ISODate, years: number): ISODate {
  return addMonths(iso, years * 12);
}

export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/** 0 = Sunday … 6 = Saturday. */
export function dayOfWeek(iso: ISODate): number {
  // 1970-01-01 was a Thursday (4).
  return (((toDayNumber(iso) + 4) % 7) + 7) % 7;
}

export function compareISO(a: ISODate, b: ISODate): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

export function minISO(a: ISODate, b: ISODate): ISODate {
  return a <= b ? a : b;
}

export function maxISO(a: ISODate, b: ISODate): ISODate {
  return a >= b ? a : b;
}

/** Inclusive list of every date from start to end. */
export function eachDay(start: ISODate, end: ISODate): ISODate[] {
  const out: ISODate[] = [];
  const s = toDayNumber(start);
  const e = toDayNumber(end);
  for (let n = s; n <= e; n++) out.push(fromDayNumber(n));
  return out;
}

export function calendarDaysInclusive(start: ISODate, end: ISODate): number {
  return toDayNumber(end) - toDayNumber(start) + 1;
}

/**
 * Number of FULL months from `start` up to and including `end`.
 * Example: 15.03 → 14.04 is one full month.
 */
export function fullMonthsBetween(start: ISODate, endInclusive: ISODate): number {
  if (endInclusive < start) return 0;
  const [sy, sm] = parts(start);
  const [ey, em] = parts(endInclusive);
  let months = (ey - sy) * 12 + (em - sm) + 1;
  while (months > 0 && addMonths(start, months) > addDays(endInclusive, 1)) {
    months--;
  }
  return Math.max(0, months);
}

/** DD.MM.YYYY */
export function formatDMY(iso: ISODate): string {
  const [y, m, d] = parts(iso);
  return `${String(d).padStart(2, "0")}.${String(m).padStart(2, "0")}.${y}`;
}

/** Today's date as ISO in the user's local time zone. */
export function todayLocalISO(now: Date = new Date()): ISODate {
  return makeISO(now.getFullYear(), now.getMonth() + 1, now.getDate());
}
