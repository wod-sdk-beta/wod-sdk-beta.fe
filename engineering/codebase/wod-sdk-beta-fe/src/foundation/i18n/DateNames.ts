import { DateNameStyle } from './enums/DateNameStyle';
import { intlOptionsKey, memoIntl } from './IntlCache';
import { localeTableFor } from './LocaleTables';

/** Defines anything with a year and a 1 to 12 month, such as a `Temporal.PlainYearMonth`. */
export interface YearMonthLike {
  readonly year: number;
  readonly month: number;
}

/** A November and a Wednesday, whose names no language with an SDK table spells as English does. */
const ProbeMonth = Date.UTC(2026, 10, 15);
const ProbeWeekday = Date.UTC(2024, 0, 3);

/** The root locale writes `M11` or a bare number for a language the runtime has no data for. */
const RootMonth = /^M?\d+$/;

/** Formats through a cached `Intl.DateTimeFormat`, pinned to UTC so no time zone shifts the calendar day. */
function format(locale: string, options: Intl.DateTimeFormatOptions, instant: number): string {
  return memoIntl(
    `dn|${locale}|${intlOptionsKey(options)}`,
    () => new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' }),
  ).format(instant);
}

/** Checks for an English name in another locale, which means the runtime fell back. */
function spelledAsEnglish(locale: string, options: Intl.DateTimeFormatOptions, instant: number): boolean {
  return format(locale, options, instant) === format('en', options, instant);
}

/** Checks whether the runtime has no month names for `locale`; probed once per locale. */
function lacksMonths(locale: string): boolean {
  return memoIntl(`dnm|${locale}`, () =>
    [DateNameStyle.Long, DateNameStyle.Short].some(
      (month) =>
        RootMonth.test(format(locale, { month }, ProbeMonth)) || spelledAsEnglish(locale, { month }, ProbeMonth),
    ),
  );
}

/** Checks whether the runtime has no weekday names for `locale`; probed once per locale. */
function lacksWeekdays(locale: string): boolean {
  return memoIntl(`dnw|${locale}`, () =>
    [DateNameStyle.Long, DateNameStyle.Short].some((weekday) => spelledAsEnglish(locale, { weekday }, ProbeWeekday)),
  );
}

/** Returns a table name's narrow form, its first letter capitalized. */
function initial(name: string): string {
  return (Array.from(name)[0] ?? '').toUpperCase();
}

/** Reads one name from a table's lists. */
function tableName(
  names: { readonly long: ReadonlyArray<string>; readonly short: ReadonlyArray<string> },
  style: DateNameStyle,
  index: number,
): string {
  return style === DateNameStyle.Narrow ? initial(names.long[index] ?? '') : (names[style][index] ?? '');
}

/** Throws a `RangeError` outside 1 to 12. */
function assertMonth(month: number): void {
  if (!Number.isInteger(month) || month < 1 || month > 12)
    throw new RangeError('month must be an integer from 1 to 12');
}

/**
 * Names a month for `locale`, such as `noyabr` in Uzbek even where the runtime has no Uzbek (DateNames.spec.md).
 *
 * @param month 1 to 12, January first; anything else throws a `RangeError`.
 */
export function monthName(month: number, locale: string, style: DateNameStyle = DateNameStyle.Long): string {
  assertMonth(month);
  const table = localeTableFor(locale);
  if (table !== undefined && lacksMonths(locale)) {
    return tableName(table.months, style, month - 1);
  }
  return format(locale, { month: style }, Date.UTC(2026, month - 1, 15));
}

/**
 * Names a weekday for `locale` by ISO 8601 number.
 *
 * @param isoDay Monday 1 to Sunday 7; anything else throws a `RangeError`.
 */
export function weekdayName(isoDay: number, locale: string, style: DateNameStyle = DateNameStyle.Long): string {
  if (!Number.isInteger(isoDay) || isoDay < 1 || isoDay > 7)
    throw new RangeError('isoDay must be an integer from 1 to 7');
  const table = localeTableFor(locale);
  if (table !== undefined && lacksWeekdays(locale)) {
    return tableName(table.weekdays, style, isoDay - 1);
  }
  // 1 January 2024 is a Monday, so the ISO day number is the day of that month.
  return format(locale, { weekday: style }, Date.UTC(2024, 0, isoDay));
}

/** Writes a month and year as a calendar title, such as `November 2026`. */
export function formatMonthYear(value: YearMonthLike, locale: string): string {
  assertMonth(value.month);
  const table = localeTableFor(locale);
  if (table !== undefined && lacksMonths(locale))
    return `${monthName(value.month, locale, DateNameStyle.Long)} ${value.year}`;
  // `setUTCFullYear` keeps years below 100 from landing in 1900-1999, which `Date.UTC` would do.
  const instant = new Date(0);
  instant.setUTCFullYear(value.year, value.month - 1, 1);
  return format(locale, { month: DateNameStyle.Long, year: 'numeric' }, instant.getTime());
}
