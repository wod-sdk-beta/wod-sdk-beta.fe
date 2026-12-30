// Calendar days as `Intl` writes them, with the SDK's month and weekday words where the runtime has no data.

import type { Temporal } from 'temporal-polyfill';
import { monthName, weekdayName } from './DateNames';
import { DateNameStyle } from './enums/DateNameStyle';
import { writeDate } from './IntlFormatters';
import { localeTableFor } from './LocaleTables';

/** @internal A day carries no zone, so it is read as UTC midnight and formatted in UTC. */
function utcMillis(day: Temporal.PlainDate): number {
  return day.toZonedDateTime('UTC').epochMilliseconds;
}

/* The SDK returns the runtime's own name where it has data, so a difference means `text` carries a stand-in. */
/** @internal Swaps the runtime's word for the SDK's. */
function swapName(text: string, runtime: string, sdk: string): string {
  return runtime === sdk || !text.includes(runtime) ? text : text.replace(runtime, () => sdk);
}

/** @internal Only long and short names are swapped: a one-letter name is too short to find in a date. */
function isSwappable(
  style: Intl.DateTimeFormatOptions['month'],
): style is typeof DateNameStyle.Long | typeof DateNameStyle.Short {
  return style === DateNameStyle.Long || style === DateNameStyle.Short;
}

/** Writes `day` as `Intl` does, with the SDK's month and weekday words; `options` take no `timeZone`. */
export function formatDay(day: Temporal.PlainDate, locale: string, options: Intl.DateTimeFormatOptions): string {
  const instant = utcMillis(day);
  const date = (extra: Intl.DateTimeFormatOptions): string => writeDate(instant, locale, { ...extra, timeZone: 'UTC' });
  let text = date(options);
  // Only a locale with a table can lack words; another one may count its months by a calendar of its own.
  if (localeTableFor(locale) === undefined) return text;
  const { month, weekday } = options;
  // The month of the instant, which is not `day.month` for a day of another calendar.
  const isoMonth = new Date(instant).getUTCMonth() + 1;
  if (isSwappable(month)) text = swapName(text, date({ month }), monthName(isoMonth, locale, month));
  if (isSwappable(weekday)) text = swapName(text, date({ weekday }), weekdayName(day.dayOfWeek, locale, weekday));
  return text;
}

/** Writes a compact date range, with both years when the span crosses a year. */
export function formatDaySpan(first: Temporal.PlainDate, last: Temporal.PlainDate, locale: string): string {
  const options: Intl.DateTimeFormatOptions = {
    month: 'short',
    day: 'numeric',
    year: first.year !== last.year ? 'numeric' : undefined,
  };
  return `${formatDay(first, locale, options)} – ${formatDay(last, locale, options)}`;
}
