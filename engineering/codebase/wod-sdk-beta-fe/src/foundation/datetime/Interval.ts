import { addDays } from './Arithmetic';
import { startOfDay } from './Boundaries';
import { isBetween } from './Comparison';

/** Defines a date range with inclusive bounds; a reversed one is empty. */
export interface DateInterval {
  /** The lower bound. */
  readonly start: Date;

  /** The upper bound. */
  readonly end: Date;
}

/** Defines whether an overlap test counts a shared endpoint. */
export interface OverlapOptions {
  /** Reads both ranges as closed, so touching ones overlap; off by default. */
  readonly isInclusive?: boolean;
}

/** Returns each local day from `start` to `end`, both included; `[]` for a reversed range. */
export function eachDayOfInterval(start: Date, end: Date): Array<Date> {
  if (start.getTime() > end.getTime()) return [];
  const last = startOfDay(end).getTime();
  const days: Array<Date> = [];
  let cursor = startOfDay(start);

  while (cursor.getTime() <= last) {
    days.push(cursor);
    // Back to the start of the day: one without a midnight starts at 01:00, and the next must not.
    cursor = startOfDay(addDays(cursor, 1));
  }
  return days;
}

/** Checks that `date` lies in the range, bounds included, to the millisecond. */
export function isWithinInterval(date: Date, interval: DateInterval): boolean {
  return isBetween(date, interval.start, interval.end);
}

/**
 * Checks that two ranges share time.
 *
 * @remarks Half-open by default: touching ranges and zero-length ones never overlap.
 */
export function overlaps(a: DateInterval, b: DateInterval, options?: OverlapOptions): boolean {
  const aStart = a.start.getTime();
  const aEnd = a.end.getTime();
  const bStart = b.start.getTime();
  const bEnd = b.end.getTime();

  if (Number.isNaN(aStart) || Number.isNaN(aEnd) || Number.isNaN(bStart) || Number.isNaN(bEnd)) return false;
  if (aStart > aEnd || bStart > bEnd) return false;

  if (options?.isInclusive === true) return aStart <= bEnd && bStart <= aEnd;

  // A zero-length range spans no time, so under half-open bounds it meets nothing.
  if (aStart === aEnd || bStart === bEnd) return false;

  return aStart < bEnd && bStart < aEnd;
}
