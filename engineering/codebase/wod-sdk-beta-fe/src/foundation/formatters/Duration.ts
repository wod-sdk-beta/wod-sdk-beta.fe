import {
  MillisecondsPerDay,
  MillisecondsPerHour,
  MillisecondsPerMinute,
  MillisecondsPerSecond,
  SecondsPerHour,
  SecondsPerMinute,
} from '../datetime/TimeUnits';

/** Defines how a compact duration is written. */
export interface FormatDurationOptions {
  /** The most units shown, largest first, 2 by default (`1h 3m`). */
  readonly units?: number;

  /** Shows milliseconds past one second too; off by default. */
  readonly showMs?: boolean;
}

/** The length of each unit a compact duration shows, largest first (ms). */
const UnitLengths = {
  d: MillisecondsPerDay,
  h: MillisecondsPerHour,
  m: MillisecondsPerMinute,
  s: MillisecondsPerSecond,
} as const;

/**
 * Writes milliseconds compactly, as `1d 2h`, `3m 20s` or `500ms`, keeping the sign.
 *
 * @throws RangeError for a number that is not finite.
 */
export function formatDuration(milliseconds: number, options?: FormatDurationOptions): string {
  if (!Number.isFinite(milliseconds)) {
    throw new RangeError(`formatDuration: expected a finite number, got ${milliseconds}`);
  }

  const maxUnits = Math.max(1, options?.units ?? 2);
  const sign = milliseconds < 0 ? '-' : '';
  let remaining = Math.abs(milliseconds);

  const segments: Array<string> = [];
  for (const [unit, size] of Object.entries(UnitLengths)) {
    const amount = Math.floor(remaining / size);
    if (amount > 0) {
      segments.push(`${amount}${unit}`);
      remaining -= amount * size;
    }
  }

  const millis = Math.floor(remaining);
  // A sub-second total is always written in ms; `showMs` adds them to longer ones.
  if ((segments.length === 0 || options?.showMs === true) && millis > 0) segments.push(`${millis}ms`);

  if (segments.length === 0) return '0s';
  return `${sign}${segments.slice(0, maxUnits).join(' ')}`;
}

/** Defines the words of a measured duration's units, each with its count. */
export interface DurationWords {
  /** Writes a count of milliseconds. */
  readonly milliseconds: (count: number) => string;
  /** Takes whole seconds, or seconds already written to one decimal (`1.8`). */
  readonly seconds: (count: number | string) => string;
  /** Writes a count of minutes. */
  readonly minutes: (count: number) => string;
  /** Writes a count of hours. */
  readonly hours: (count: number) => string;
}

/** Writes a latency: milliseconds under a second, else seconds to one decimal. */
export function formatLatency(milliseconds: number, words: DurationWords): string {
  const rounded = Math.round(milliseconds);
  return rounded < MillisecondsPerSecond
    ? words.milliseconds(rounded)
    : words.seconds((milliseconds / MillisecondsPerSecond).toFixed(1));
}

/** Writes a media position as `m:ss`, or `h:mm:ss` from an hour on; a negative or unreadable one is `0:00`. */
export function formatTimecode(seconds: number): string {
  const total = Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : 0;
  const hours = Math.floor(total / SecondsPerHour);
  const minutes = Math.floor((total % SecondsPerHour) / SecondsPerMinute);
  const rest = String(total % SecondsPerMinute).padStart(2, '0');
  return hours > 0 ? `${hours}:${String(minutes).padStart(2, '0')}:${rest}` : `${minutes}:${rest}`;
}

/** The step of the seconds a latency shows (ms). */
const LatencyStepMs = MillisecondsPerSecond / 10;

/** Writes a measured duration: a latency under a minute, else two units such as `4m 0s`. */
export function formatMeasuredDuration(milliseconds: number, words: DurationWords): string {
  // Rounded first, so 59.96 s reads as a minute and never as `60.0s`.
  if (Math.round(milliseconds / LatencyStepMs) * LatencyStepMs < MillisecondsPerMinute)
    return formatLatency(Math.max(0, milliseconds), words);
  const seconds = Math.round(milliseconds / MillisecondsPerSecond);
  const hours = Math.floor(seconds / SecondsPerHour);
  const minutes = Math.floor((seconds % SecondsPerHour) / SecondsPerMinute);
  return hours
    ? `${words.hours(hours)} ${words.minutes(minutes)}`
    : `${words.minutes(minutes)} ${words.seconds(seconds % SecondsPerMinute)}`;
}
