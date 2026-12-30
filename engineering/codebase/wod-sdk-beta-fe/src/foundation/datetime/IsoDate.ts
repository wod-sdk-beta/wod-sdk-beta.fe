import { isIsoDateTime, readIsoDate } from './IsoShapes';

/** Checks for a `Date` whose time is a number. */
export function isValidDate(value: unknown): value is Date {
  return value instanceof Date && !Number.isNaN(value.getTime());
}

/**
 * Parses `YYYY-MM-DD` or a date-time with `T`; `null` for anything else or an impossible date.
 *
 * @remarks A day alone is local midnight, not UTC as `new Date` reads it; no offset means local time.
 */
export function parseIsoDate(value: string): Date | null {
  if (typeof value !== 'string') return null;

  const text = value.trim();

  const dateOnly = readIsoDate(text);
  if (dateOnly !== null) {
    const result = new Date(2000, 0, 1, 12);
    // `setFullYear` keeps years 0-99; noon keeps a midnight clock change from moving the day.
    result.setFullYear(dateOnly.year, dateOnly.month - 1, dateOnly.day);
    result.setHours(0, 0, 0, 0);
    return result;
  }

  // The day and time are vetted, so `new Date` only judges the offset.
  if (!isIsoDateTime(text, true)) return null;
  const parsed = new Date(text);
  return isValidDate(parsed) ? parsed : null;
}

/**
 * Writes `YYYY-MM-DD` from the local fields, so the day never shifts as `toISOString` shifts it.
 *
 * @throws RangeError for an invalid date or a year outside `0000`-`9999`.
 */
export function toIsoDateString(date: Date): string {
  if (!isValidDate(date)) {
    throw new RangeError('toIsoDateString: expected a valid Date, got an invalid one');
  }

  const year = date.getFullYear();
  if (year < 0 || year > 9999) {
    throw new RangeError(`toIsoDateString: year ${year} is outside the representable range 0000-9999`);
  }

  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${String(year).padStart(4, '0')}-${month}-${day}`;
}
