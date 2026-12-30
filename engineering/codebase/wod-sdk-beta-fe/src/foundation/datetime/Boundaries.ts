// Local first and last instants of a period; the end is its last millisecond, so ranges are closed.

import { addDays, subDays } from './Arithmetic';
import { cloneDate } from './Internals';
import { Weekday } from './Weekday';

/** Returns the first instant of the local day, 01:00 where a clock change skips midnight. */
export function startOfDay(date: Date): Date {
  const result = cloneDate(date);
  result.setHours(0, 0, 0, 0);
  return result;
}

/** Returns the last millisecond of the local day, the second 23:59 where a clock change repeats the hour. */
export function endOfDay(date: Date): Date {
  const result = startOfDay(addDays(date, 1));
  result.setTime(result.getTime() - 1);
  return result;
}

/** Returns the first instant of the week, Monday first as ISO 8601 unless told otherwise. */
export function startOfWeek(date: Date, weekStartsOn: Weekday = Weekday.Monday): Date {
  const offset = (date.getDay() - weekStartsOn + 7) % 7;
  return startOfDay(subDays(date, offset));
}

/** Returns the last millisecond of the week that `startOfWeek` opens. */
export function endOfWeek(date: Date, weekStartsOn: Weekday = Weekday.Monday): Date {
  return endOfDay(addDays(startOfWeek(date, weekStartsOn), 6));
}

/** Returns the first instant of the month. */
export function startOfMonth(date: Date): Date {
  const result = cloneDate(date);
  result.setDate(1);
  result.setHours(0, 0, 0, 0);
  return result;
}

/** Returns the last millisecond of the month. */
export function endOfMonth(date: Date): Date {
  const result = cloneDate(date);
  // Day 0 of the next month is the last of this one, and a 31st cannot overflow.
  result.setMonth(result.getMonth() + 1, 0);
  return endOfDay(result);
}

/** Returns the first instant of the year. */
export function startOfYear(date: Date): Date {
  const result = cloneDate(date);
  result.setMonth(0, 1);
  result.setHours(0, 0, 0, 0);
  return result;
}

/** Returns the last millisecond of the year. */
export function endOfYear(date: Date): Date {
  const result = cloneDate(date);
  result.setMonth(11, 31);
  return endOfDay(result);
}
