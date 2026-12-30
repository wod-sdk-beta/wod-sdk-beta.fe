import { MillisecondsPerSecond } from '../datetime/TimeUnits';

/** The header naming the wait, in lowercase as a browser sends it; another host may keep its own casing. */
const RetryAfterHeader = 'retry-after';

/** A whole number of seconds. */
const WholeSecondsRegex = /^\d+$/;

/** An HTTP date starts with its weekday; `Date.parse` also reads "-5" or "1.5" as a date. */
const WeekdayLedRegex = /^[a-z]/i;

/** A date that already names its zone. */
const ZonedRegex = /GMT$/i;

/** Reads the `Retry-After` of a header set (seconds or an HTTP date) as milliseconds; `undefined` when unreadable. */
export function readRetryAfterMs(headers: Readonly<Record<string, string>>): number | undefined {
  const name = Object.keys(headers).find((key) => key.toLowerCase() === RetryAfterHeader);
  const text = name === undefined ? undefined : headers[name]?.trim();
  if (!text) return undefined;
  if (WholeSecondsRegex.test(text)) return Number(text) * MillisecondsPerSecond;
  const at = WeekdayLedRegex.test(text) ? Date.parse(ZonedRegex.test(text) ? text : `${text} GMT`) : NaN;
  return Number.isNaN(at) ? undefined : Math.max(0, at - Date.now());
}
