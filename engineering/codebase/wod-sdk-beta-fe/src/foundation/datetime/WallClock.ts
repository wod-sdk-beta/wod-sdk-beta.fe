import { MillisecondsPerDay } from './TimeUnits';

/** The calendar fields read from a time zone's clocks. */
const ClockFields: Intl.DateTimeFormatOptions = {
  hourCycle: 'h23',
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  hour: 'numeric',
  minute: 'numeric',
  second: 'numeric',
};

/** One field reader per time zone, as building one costs far more than using it. */
const readers = new Map<string, Intl.DateTimeFormat>();

/** Returns what the zone's clocks show at an instant, as that reading in UTC milliseconds. */
function readingAt(time: number, timeZone: string) {
  let reader = readers.get(timeZone);
  if (!reader) readers.set(timeZone, (reader = new Intl.DateTimeFormat('en-US', { ...ClockFields, timeZone })));
  const fields: Partial<Record<Intl.DateTimeFormatPartTypes, number>> = {};
  for (const { type, value } of reader.formatToParts(time)) fields[type] = Number(value);
  const reading = new Date(0);
  reading.setUTCFullYear(fields.year!, fields.month! - 1, fields.day);
  reading.setUTCHours(fields.hour!, fields.minute, fields.second, new Date(time).getUTCMilliseconds());
  return reading.getTime();
}

/** Returns a `Date` whose local fields show the zone's clocks at `instant`, for calendar math only. */
export function wallClockIn(instant: Date, timeZone: string) {
  const reading = new Date(readingAt(instant.getTime(), timeZone));
  const local = new Date(0);
  local.setFullYear(reading.getUTCFullYear(), reading.getUTCMonth(), reading.getUTCDate());
  local.setHours(reading.getUTCHours(), reading.getUTCMinutes(), reading.getUTCSeconds(), reading.getUTCMilliseconds());
  return local;
}

/** Returns the instant the zone's clocks show the reading held in the UTC fields. */
export function instantAt(reading: Date, timeZone: string) {
  const wanted = reading.getTime();
  const offsetAt = (time: number) => readingAt(time, timeZone) - time;
  // A clock change within a day gives two offsets: a repeated hour is the earlier, a skipped one the gap.
  const before = wanted - offsetAt(wanted - MillisecondsPerDay);
  const after = wanted - offsetAt(wanted + MillisecondsPerDay);
  const shown = [before, after].filter((time) => readingAt(time, timeZone) === wanted);
  return new Date(shown.length ? Math.min(...shown) : before);
}
