// Signed `(from, to)` differences, positive when `to` is later, truncated toward zero.

import { addMonths } from './Arithmetic';
import { startOfDay } from './Boundaries';
import { MillisecondsPerDay, MillisecondsPerHour, MillisecondsPerMinute, MillisecondsPerSecond } from './TimeUnits';

/** Cuts a quotient toward zero, without the `-0` of `Math.trunc`. */
function truncate(value: number): number {
  return Math.trunc(value) + 0;
}

/** Returns the whole seconds from `from` to `to`. */
export function differenceInSeconds(from: Date, to: Date): number {
  return truncate((to.getTime() - from.getTime()) / MillisecondsPerSecond);
}

/** Returns the whole minutes from `from` to `to`. */
export function differenceInMinutes(from: Date, to: Date): number {
  return truncate((to.getTime() - from.getTime()) / MillisecondsPerMinute);
}

/** Returns the whole elapsed hours from `from` to `to`. */
export function differenceInHours(from: Date, to: Date): number {
  return truncate((to.getTime() - from.getTime()) / MillisecondsPerHour);
}

/** Returns the calendar days from `from` to `to`; a clock change never costs a day. */
export function differenceInDays(from: Date, to: Date): number {
  // Rounds, not truncates: a day with a clock change is 23 or 25 hours.
  return Math.round((startOfDay(to).getTime() - startOfDay(from).getTime()) / MillisecondsPerDay);
}

/** Returns the whole weeks of calendar days from `from` to `to`. */
export function differenceInWeeks(from: Date, to: Date): number {
  return truncate(differenceInDays(from, to) / 7);
}

/** Returns the whole calendar months from `from` to `to`; Jan 31 to Feb 28 is one. */
export function differenceInMonths(from: Date, to: Date): number {
  const target = to.getTime();
  let months = (to.getFullYear() - from.getFullYear()) * 12 + (to.getMonth() - from.getMonth());
  if (Number.isNaN(months) || Number.isNaN(target)) return NaN;

  // The field difference overshoots before the day or time of month is reached.
  if (months > 0 && addMonths(from, months).getTime() > target) months -= 1;
  else if (months < 0 && addMonths(from, months).getTime() < target) months += 1;
  return months;
}

/** Returns the whole calendar years from `from` to `to`, as an age is counted. */
export function differenceInYears(from: Date, to: Date): number {
  return truncate(differenceInMonths(from, to) / 12);
}
