// Predicates are `false` for an invalid date and a reversed range; bounds are never swapped.

import { startOfWeek } from './Boundaries';
import { cloneDate } from './Internals';
import { isValidDate } from './IsoDate';
import { Weekday } from './Weekday';

/** Defines whether a range test counts its bounds. */
export interface BetweenOptions {
  /** Counts `start` and `end` as inside; on by default. */
  readonly isInclusive?: boolean;
}

/** Checks that two dates fall on one local day. */
export function isSameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

/** Checks that two dates fall in one week, Monday first unless `weekStartsOn` says otherwise. */
export function isSameWeek(a: Date, b: Date, weekStartsOn: Weekday = Weekday.Monday): boolean {
  return startOfWeek(a, weekStartsOn).getTime() === startOfWeek(b, weekStartsOn).getTime();
}

/** Checks that two dates fall in one month of one year. */
export function isSameMonth(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();
}

/** Checks that two dates fall in one calendar year. */
export function isSameYear(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear();
}

/** Checks that `date` is earlier than `other`, to the millisecond. */
export function isBefore(date: Date, other: Date): boolean {
  return date.getTime() < other.getTime();
}

/** Checks that `date` is later than `other`, to the millisecond. */
export function isAfter(date: Date, other: Date): boolean {
  return date.getTime() > other.getTime();
}

/** Checks that `date` lies in `[start, end]`; `isInclusive: false` leaves the bounds out. */
export function isBetween(date: Date, start: Date, end: Date, options?: BetweenOptions): boolean {
  const value = date.getTime();
  const from = start.getTime();
  const to = end.getTime();
  if (Number.isNaN(value) || Number.isNaN(from) || Number.isNaN(to)) return false;
  if (from > to) return false;
  return options?.isInclusive === false ? value > from && value < to : value >= from && value <= to;
}

/** Checks that `date` falls on the local day of `now`, the current time by default. */
export function isToday(date: Date, now: Date = new Date()): boolean {
  return isSameDay(date, now);
}

/** Checks that `date` is before `now`, the current time by default. */
export function isPast(date: Date, now: Date = new Date()): boolean {
  return isBefore(date, now);
}

/** Checks that `date` is after `now`, the current time by default. */
export function isFuture(date: Date, now: Date = new Date()): boolean {
  return isAfter(date, now);
}

// Skips invalid dates; with none valid the first is returned, so one date always comes out.
function select(first: Date, rest: ReadonlyArray<Date>, keep: (candidate: number, best: number) => boolean): Date {
  const candidates = [first, ...rest].filter(isValidDate);
  let best = candidates.at(0) ?? first;
  for (const candidate of candidates) {
    if (keep(candidate.getTime(), best.getTime())) best = candidate;
  }
  return cloneDate(best);
}

/** Returns a copy of the earliest date, ignoring invalid ones. */
export function minDate(first: Date, ...rest: ReadonlyArray<Date>): Date {
  return select(first, rest, (candidate, best) => candidate < best);
}

/** Returns a copy of the latest date, ignoring invalid ones. */
export function maxDate(first: Date, ...rest: ReadonlyArray<Date>): Date {
  return select(first, rest, (candidate, best) => candidate > best);
}

/** Returns a copy of `date` within `[min, max]`; a missing bound is open and `max` wins a crossing. */
export function clampDate(date: Date, min?: Date | null, max?: Date | null): Date {
  let result = date;
  if (min != null && isBefore(result, min)) result = min;
  if (max != null && isAfter(result, max)) result = max;
  return cloneDate(result);
}
