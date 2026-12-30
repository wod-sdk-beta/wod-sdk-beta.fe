import { Temporal } from 'temporal-polyfill';
import { HoursPerDay, MinutesPerDay, MinutesPerHour, SecondsPerMinute } from '../../foundation/datetime/TimeUnits';

/* The wall-clock axis from one day's midnight in a zone, which the calendar's time grid and the schedule draw on. */

/** Nanoseconds in one minute. */
const NanosecondsPerMinute = 60_000_000_000;

/** Defines a stretch of time between two instants, its end exclusive. */
export interface TimeSpan {
  readonly start: Temporal.ZonedDateTime;
  readonly end: Temporal.ZonedDateTime;
}

/** Defines where a block starts and ends on the axis, in minutes from midnight. */
export interface DayPlacement {
  readonly start: number;
  readonly end: number;
}

/** Returns a calendar hour boundary; 24 and up is an hour of the following day, 24 its midnight. */
export function calendarHour(day: Temporal.PlainDate, hour: number, timeZone: string): Temporal.ZonedDateTime {
  return day.add({ days: Math.floor(hour / HoursPerDay) }).toZonedDateTime({
    timeZone,
    plainTime: new Temporal.PlainTime(hour % HoursPerDay),
  });
}

/**
 * Returns the hour range, else a complete day for an invalid one.
 *
 * @param canPassMidnight Whether the last hour may reach 24 past the first, on the following day.
 */
export function calendarHourRange(
  range: readonly [number, number],
  canPassMidnight = false,
): readonly [number, number] {
  const [start, end] = range;
  const latestEnd = canPassMidnight ? start + HoursPerDay : HoursPerDay;
  const isWhole = Number.isInteger(start) && Number.isInteger(end);
  const isOrdered = start >= 0 && start < HoursPerDay && start < end && end <= latestEnd;
  return isWhole && isOrdered ? [start, end] : [0, HoursPerDay];
}

/** Checks that a span touches a day of the displayed zone. */
export function intersectsCalendarDay(span: TimeSpan, day: Temporal.PlainDate, zone: string): boolean {
  const start = calendarHour(day, 0, zone);
  const end = calendarHour(day, HoursPerDay, zone);
  const compare = Temporal.ZonedDateTime.compare;
  if (compare(span.end, span.start) < 0) return false;
  if (compare(span.end, span.start) === 0) return compare(span.start, start) >= 0 && compare(span.start, end) < 0;
  return compare(span.start, end) < 0 && compare(span.end, start) > 0;
}

/**
 * Places a span on a day's axis, clipped to the hours shown; `null` when no part of it shows.
 *
 * @param minimumMinutes The shortest block, so a span that takes no time still reads.
 */
export function placeOnDay(
  span: TimeSpan,
  day: Temporal.PlainDate,
  zone: string,
  range: readonly [number, number],
  minimumMinutes: number,
): DayPlacement | null {
  const [first, last] = range;
  const lower = calendarHour(day, first, zone);
  const upper = calendarHour(day, last, zone);
  const compare = Temporal.ZonedDateTime.compare;
  const isShown =
    compare(span.end, span.start) >= 0 &&
    compare(span.start, upper) < 0 &&
    (compare(span.end, lower) > 0 || compare(span.start, lower) === 0);
  if (!isShown) return null;

  const start = Math.max(first * MinutesPerHour, minutesOnDay(span.start, day, zone));
  const clippedStart = compare(span.start, lower) < 0 ? lower : span.start;
  const clippedEnd = compare(span.end, upper) > 0 ? upper : span.end;
  const elapsed = Number(clippedEnd.epochNanoseconds - clippedStart.epochNanoseconds) / NanosecondsPerMinute;
  const wallEnd = minutesOnDay(span.end, day, zone);
  // A repeated hour can move the displayed clock backwards; the block then keeps the elapsed duration.
  const projectedEnd = wallEnd <= start ? start + elapsed : wallEnd;
  return { start, end: Math.min(last * MinutesPerHour, Math.max(start + minimumMinutes, projectedEnd)) };
}

/** @internal Returns the minutes the zone's clocks show from the midnight that starts `day`; 0 before it. */
function minutesOnDay(instant: Temporal.ZonedDateTime, day: Temporal.PlainDate, zone: string): number {
  const local = instant.withTimeZone(zone);
  const days = day.until(local.toPlainDate().withCalendar(day.calendarId)).days;
  if (days < 0) return 0;
  return days * MinutesPerDay + local.hour * MinutesPerHour + local.minute + local.second / SecondsPerMinute;
}
