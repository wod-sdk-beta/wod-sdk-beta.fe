// Internal `Temporal` helpers of the date controls and views, not in the barrel; months are 1-12.

import { Temporal } from 'temporal-polyfill';
import { isIsoDateTime, readIsoDate } from './IsoShapes';

/** Returns today in the local time zone. */
export function today(): Temporal.PlainDate {
  return Temporal.Now.plainDateISO();
}

/** Checks that two dates are one day; `false` when either is missing. */
export function isSameDay(a: Temporal.PlainDate | null | undefined, b: Temporal.PlainDate | null | undefined): boolean {
  if (!a || !b) return false;
  return a.equals(b);
}

/** Checks that a date is today. */
export function isToday(d: Temporal.PlainDate): boolean {
  return d.equals(today());
}

/** Adds `n` months, clamped to the last day of the month. */
export function addMonths(d: Temporal.PlainDate, n: number): Temporal.PlainDate {
  return d.add({ months: n });
}

/** Adds `n` days. */
export function addDays(d: Temporal.PlainDate, n: number): Temporal.PlainDate {
  return d.add({ days: n });
}

/** Returns the first day of the month. */
export function startOfMonth(d: Temporal.PlainDate): Temporal.PlainDate {
  return d.with({ day: 1 });
}

/** Returns the length of a month. */
export function daysInMonth(year: number, month: number): number {
  return Temporal.PlainDate.from({ year, month, day: 1 }).daysInMonth;
}

/** Checks that two values, or two absences, name one moment; the objects are never `===`. */
export function isSameTemporal<T extends { equals(other: T): boolean }>(
  left: T | null | undefined,
  right: T | null | undefined,
): boolean {
  if (!left || !right) return !left && !right;
  return left.equals(right);
}

/** Writes `YYYY-MM-DD` for a native date input; `''` without a date. */
export function formatPlainDate(d: Temporal.PlainDate | null | undefined): string {
  if (!d) return '';
  return d.toString();
}

/** Reads `YYYY-MM-DD`; `null` for anything else. */
export function parsePlainDate(s: string | null | undefined): Temporal.PlainDate | null {
  if (!s) return null;
  const day = readIsoDate(s);
  return day === null ? null : new Temporal.PlainDate(day.year, day.month, day.day);
}

/** Checks for a time without seconds or a fraction. */
function isWholeMinute(t: Temporal.PlainTime | Temporal.PlainDateTime): boolean {
  return t.second === 0 && t.millisecond === 0 && t.microsecond === 0 && t.nanosecond === 0;
}

/** Writes `HH:MM`, with seconds only when it has them, for a native time input. */
export function formatPlainTime(t: Temporal.PlainTime | null | undefined): string {
  if (!t) return '';
  return isWholeMinute(t) ? t.toString({ smallestUnit: 'minute' }) : t.toString();
}

/** Writes `YYYY-MM-DDTHH:MM[:SS]` for a native `datetime-local` input. */
export function formatPlainDateTime(dt: Temporal.PlainDateTime | null | undefined): string {
  if (!dt) return '';
  return isWholeMinute(dt) ? dt.toString({ smallestUnit: 'minute' }) : dt.toString();
}

/** Reads `YYYY-MM-DDTHH:MM[:SS]`; `null` for anything else. */
export function parsePlainDateTime(s: string | null | undefined): Temporal.PlainDateTime | null {
  if (!s) return null;
  return isIsoDateTime(s, false) ? Temporal.PlainDateTime.from(s, { overflow: 'reject' }) : null;
}

/** Returns the date within its bounds. */
export function clampDate(
  d: Temporal.PlainDate,
  min?: Temporal.PlainDate | null,
  max?: Temporal.PlainDate | null,
): Temporal.PlainDate {
  if (min && Temporal.PlainDate.compare(d, min) < 0) return min;
  if (max && Temporal.PlainDate.compare(d, max) > 0) return max;
  return d;
}

/** Checks that a date is outside its bounds or refused by `isDisabled`. */
export function isDateDisabled(
  d: Temporal.PlainDate,
  options: {
    readonly min?: Temporal.PlainDate | null;
    readonly max?: Temporal.PlainDate | null;
    readonly isDisabled?: (d: Temporal.PlainDate) => boolean;
  },
): boolean {
  const { min, max, isDisabled } = options;
  if (min && Temporal.PlainDate.compare(d, min) < 0) return true;
  if (max && Temporal.PlainDate.compare(d, max) > 0) return true;
  if (isDisabled?.(d)) return true;
  return false;
}

/** Checks that a date lies between two days, given in either order. */
export function isInRange(
  d: Temporal.PlainDate,
  start: Temporal.PlainDate | null | undefined,
  end: Temporal.PlainDate | null | undefined,
): boolean {
  if (!start || !end) return false;
  const lo = Temporal.PlainDate.compare(start, end) <= 0 ? start : end;
  const hi = Temporal.PlainDate.compare(start, end) <= 0 ? end : start;
  return Temporal.PlainDate.compare(d, lo) >= 0 && Temporal.PlainDate.compare(d, hi) <= 0;
}

/** Returns the whole days from `a` to `b`. */
export function daysBetween(a: Temporal.PlainDate, b: Temporal.PlainDate): number {
  return a.until(b, { largestUnit: 'day' }).days;
}

/** Checks for a Saturday or a Sunday. */
export function isWeekend(d: Temporal.PlainDate): boolean {
  // `dayOfWeek` is 1 (Mon) to 7 (Sun).
  return d.dayOfWeek === 6 || d.dayOfWeek === 7;
}

// Zoned helpers of the time-slot grid; the calendar grid stays on `PlainDate`.

/** Returns now in the local time zone. */
export function nowZoned(): Temporal.ZonedDateTime {
  return Temporal.Now.zonedDateTimeISO();
}

/** Writes the time of day as `HH:MM` in the locale. */
export function formatZonedTime(z: Temporal.ZonedDateTime, locale?: string): string {
  return z.toLocaleString(locale, { hour: '2-digit', minute: '2-digit' });
}

/** Returns a whole step of 1 to 60 minutes, else 5. */
export function normalizeMinuteStep(step: number | undefined): number {
  return step !== undefined && Number.isInteger(step) && step >= 1 && step <= 60 ? step : 5;
}

/** Checks a time against inclusive bounds; reversed bounds admit nothing. */
export function isTimeInBounds(
  value: Temporal.PlainTime,
  min?: Temporal.PlainTime | null,
  max?: Temporal.PlainTime | null,
): boolean {
  return (!min || Temporal.PlainTime.compare(value, min) >= 0) && (!max || Temporal.PlainTime.compare(value, max) <= 0);
}

/** Returns the time within its bounds. */
export function clampTime(
  value: Temporal.PlainTime,
  min?: Temporal.PlainTime | null,
  max?: Temporal.PlainTime | null,
): Temporal.PlainTime {
  if (min && Temporal.PlainTime.compare(value, min) < 0) return min;
  if (max && Temporal.PlainTime.compare(value, max) > 0) return max;
  return value;
}

/** Checks a date-time against inclusive bounds. */
export function isDateTimeInBounds(
  value: Temporal.PlainDateTime,
  min?: Temporal.PlainDateTime | null,
  max?: Temporal.PlainDateTime | null,
): boolean {
  return (
    (!min || Temporal.PlainDateTime.compare(value, min) >= 0) &&
    (!max || Temporal.PlainDateTime.compare(value, max) <= 0)
  );
}

/** Returns the date-time within its bounds. */
export function clampDateTime(
  value: Temporal.PlainDateTime,
  min?: Temporal.PlainDateTime | null,
  max?: Temporal.PlainDateTime | null,
): Temporal.PlainDateTime {
  if (min && Temporal.PlainDateTime.compare(value, min) < 0) return min;
  if (max && Temporal.PlainDateTime.compare(value, max) > 0) return max;
  return value;
}
