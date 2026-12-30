import { instantOf } from '../datetime/IsoInstant';
import { MillisecondsPerSecond, MinutesPerDay, MinutesPerHour, SecondsPerMinute } from '../datetime/TimeUnits';

/** Defines the words of a span's units, each with its count. */
export interface SpanWords {
  /** Writes a count of minutes. */
  readonly minutes: (count: number) => string;
  /** Writes a count of hours. */
  readonly hours: (count: number) => string;
  /** Writes a count of days. */
  readonly days: (count: number) => string;
}

/** Defines the words of a span that can be shorter than a minute. */
export interface ElapsedWords extends SpanWords {
  /** Writes a count of seconds. */
  readonly seconds: (count: number) => string;
}

/** Writes minutes in their largest unit, `2 h 10 min`; the minutes past an hour show only on demand. */
export function formatSpan(minutes: number, words: SpanWords, isHourRemainderShown: boolean): string {
  if (minutes < MinutesPerHour) return words.minutes(minutes);
  if (minutes >= MinutesPerDay) return words.days(Math.floor(minutes / MinutesPerDay));
  const rest = minutes % MinutesPerHour;
  const hours = words.hours(Math.floor(minutes / MinutesPerHour));
  return isHourRemainderShown && rest ? `${hours} ${words.minutes(rest)}` : hours;
}

/** Writes the length between two values; `undefined` until both read, `0` when reversed. */
export function formatElapsed(
  startedAt: string | undefined,
  finishedAt: string | undefined,
  timeZone: string,
  words: ElapsedWords,
): string | undefined {
  const start = instantOf(startedAt, timeZone);
  const end = instantOf(finishedAt, timeZone);
  if (!start || !end) return undefined;
  const seconds = Math.max(0, Math.round((end.getTime() - start.getTime()) / MillisecondsPerSecond));
  return seconds < SecondsPerMinute
    ? words.seconds(seconds)
    : formatSpan(Math.round(seconds / SecondsPerMinute), words, true);
}
