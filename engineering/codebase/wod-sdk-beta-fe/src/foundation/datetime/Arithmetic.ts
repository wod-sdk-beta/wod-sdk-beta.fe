// Day and longer units keep the wall clock across a clock change; hour and shorter add elapsed time.

import { cloneDate, daysInMonth } from './Internals';
import { MillisecondsPerHour, MillisecondsPerMinute, MillisecondsPerSecond } from './TimeUnits';

/** Adds `amount` calendar days, keeping the wall-clock time. */
export function addDays(date: Date, amount: number): Date {
  const result = cloneDate(date);
  result.setDate(result.getDate() + amount);
  return result;
}

/** Subtracts `amount` calendar days, keeping the wall-clock time. */
export function subDays(date: Date, amount: number): Date {
  return addDays(date, -amount);
}

/** Adds `amount` weeks, keeping the wall-clock time. */
export function addWeeks(date: Date, amount: number): Date {
  return addDays(date, amount * 7);
}

/** Subtracts `amount` weeks, keeping the wall-clock time. */
export function subWeeks(date: Date, amount: number): Date {
  return addDays(date, -amount * 7);
}

/** Adds calendar months, clamping the day to the month: Jan 31 plus 1 is Feb 28 or 29. */
export function addMonths(date: Date, amount: number): Date {
  const result = cloneDate(date);
  const day = result.getDate();
  // Parked on the 1st so the shift cannot overflow, then the day is put back, clamped.
  result.setDate(1);
  result.setMonth(result.getMonth() + amount);
  result.setDate(Math.min(day, daysInMonth(result.getFullYear(), result.getMonth())));
  return result;
}

/** Subtracts calendar months, clamping the day to the month. */
export function subMonths(date: Date, amount: number): Date {
  return addMonths(date, -amount);
}

/** Adds calendar years, clamping Feb 29 outside a leap year. */
export function addYears(date: Date, amount: number): Date {
  return addMonths(date, amount * 12);
}

/** Subtracts calendar years, clamping Feb 29 outside a leap year. */
export function subYears(date: Date, amount: number): Date {
  return addMonths(date, -amount * 12);
}

/** Adds `amount` elapsed hours; the wall clock shifts across a clock change. */
export function addHours(date: Date, amount: number): Date {
  const result = cloneDate(date);
  result.setTime(result.getTime() + amount * MillisecondsPerHour);
  return result;
}

/** Subtracts `amount` elapsed hours. */
export function subHours(date: Date, amount: number): Date {
  return addHours(date, -amount);
}

/** Adds `amount` elapsed minutes. */
export function addMinutes(date: Date, amount: number): Date {
  const result = cloneDate(date);
  result.setTime(result.getTime() + amount * MillisecondsPerMinute);
  return result;
}

/** Subtracts `amount` elapsed minutes. */
export function subMinutes(date: Date, amount: number): Date {
  return addMinutes(date, -amount);
}

/** Adds `amount` elapsed seconds. */
export function addSeconds(date: Date, amount: number): Date {
  const result = cloneDate(date);
  result.setTime(result.getTime() + amount * MillisecondsPerSecond);
  return result;
}

/** Subtracts `amount` elapsed seconds. */
export function subSeconds(date: Date, amount: number): Date {
  return addSeconds(date, -amount);
}
