import { readIsoDate } from './IsoShapes';
import { IsoDateLength } from './TimeUnits';
import { instantAt } from './WallClock';

/** The day a value starts with: `2026-11-21`. */
const LeadingDayRegex = /^\d{4}-\d{2}-\d{2}/;

/** A day with no time: `2026-11-21`. */
const DayOnlyRegex = /^\d{4}-\d{2}-\d{2}$/;

/** A day and a time with no offset: `2026-11-21T09:30`. */
const OffsetlessRegex = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/;

/** Checks for a value that names a day and no time. */
export function isDayOnly(value?: string) {
  return DayOnlyRegex.test(value ?? '');
}

/** Returns the instant a value names; a day or an offsetless time is read on `timeZone`'s clocks. */
export function instantOf(value: string | undefined, timeZone: string): Date | undefined {
  if (!value) return undefined;
  // `Date` rolls `2026-02-30` over into March, so the slice's strict reader judges the day first.
  if (LeadingDayRegex.test(value) && readIsoDate(value.slice(0, IsoDateLength)) === null) return undefined;
  const isReading = isDayOnly(value) || OffsetlessRegex.test(value);
  const text = isDayOnly(value) ? `${value}T00:00:00` : value.replace(' ', 'T');
  const date = new Date(isReading ? `${text}Z` : value);
  if (Number.isNaN(date.getTime())) return undefined;
  return isReading ? instantAt(date, timeZone) : date;
}
