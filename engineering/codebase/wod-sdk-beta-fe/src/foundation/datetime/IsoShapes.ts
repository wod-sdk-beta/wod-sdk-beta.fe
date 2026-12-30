// The one strict reader of ISO-8601 text; every parser of this folder asks it, and none trims.

import { daysInMonth } from './Internals';

/** `YYYY-MM-DD`. */
const DatePattern = /^(\d{4})-(\d{2})-(\d{2})$/;

/** `HH:MM`, with optional seconds and a fraction. */
const TimePattern = /^(\d{2}):(\d{2})(?::(\d{2})(?:\.\d{1,9})?)?$/;

/** A date, `T`, a time and an optional offset. */
const DateTimePattern = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2}(?::\d{2}(?:\.\d{1,9})?)?)(Z|[+-]\d{2}:?\d{2})?$/;

/** Defines the calendar fields of a real day. */
export interface IsoDateFields {
  /** The year. */
  readonly year: number;
  /** The month, 1 to 12. */
  readonly month: number;
  /** The day, 1 to the length of the month. */
  readonly day: number;
}

/** Reads `YYYY-MM-DD`; `null` for another shape or a day the calendar lacks, as `2026-02-30`. */
export function readIsoDate(text: string): IsoDateFields | null {
  const match = DatePattern.exec(text);
  if (match === null) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month - 1)) return null;
  return { year, month, day };
}

/** Checks for `HH:MM[:SS[.f]]` in range; `24:00` and a leap second are not times. */
function isIsoTime(text: string): boolean {
  const match = TimePattern.exec(text);
  if (match === null) return false;
  return Number(match[1]) <= 23 && Number(match[2]) <= 59 && (match[3] === undefined || Number(match[3]) <= 59);
}

/**
 * Checks for `YYYY-MM-DDTHH:MM[:SS[.f]]` that names a real day and time.
 *
 * @param allowOffset Whether `Z`, `±HH:MM` or `±HHMM` may follow.
 */
export function isIsoDateTime(text: string, allowOffset: boolean): boolean {
  const match = DateTimePattern.exec(text);
  if (match === null) return false;
  if (match[3] !== undefined && !allowOffset) return false;
  return readIsoDate(match[1]!) !== null && isIsoTime(match[2]!);
}
