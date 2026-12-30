import { computed, type ComputedRef } from 'vue';

import type { ExactNumber, NumberFailure } from '../numbers';
import type { Result } from '../results';
import {
  formatExactNumber,
  formatExactCurrency,
  formatExactPercent,
  type ExactNumberFormatOptions,
  type ExactCurrencyFormatOptions,
  type ExactPercentFormatOptions,
} from './ExactNumberFormatter';
import { NumberStyle } from './enums/NumberStyle';
import type { DateNameStyle } from './enums/DateNameStyle';
import { formatMonthYear, monthName, weekdayName, type YearMonthLike } from './DateNames';
import { formatRelativeTime } from './RelativeTimeFormatter';
import { pluralCategoryOf, writeDate, writeList, writeNumber } from './IntlFormatters';
import { useLocale } from './providers/LocaleContext';

/** Defines every formatter of one locale; one function of `IntlFormatters.ts` serves a component that needs one. */
export interface LocaleFormatters {
  /** The BCP 47 locale of these formatters. */
  readonly locale: string;
  number(value: number, options?: Intl.NumberFormatOptions): string;
  exactNumber(value: ExactNumber, options?: ExactNumberFormatOptions): Result<string, NumberFailure>;
  exactCurrency(
    value: ExactNumber,
    currency: string,
    options?: ExactCurrencyFormatOptions,
  ): Result<string, NumberFailure>;
  exactPercent(value: ExactNumber, options?: ExactPercentFormatOptions): Result<string, NumberFailure>;
  currency(value: number, currency: string, options?: Intl.NumberFormatOptions): string;
  percent(value: number, options?: Intl.NumberFormatOptions): string;
  date(value: Date | number, options?: Intl.DateTimeFormatOptions): string;
  time(value: Date | number, options?: Intl.DateTimeFormatOptions): string;
  /** Relative time, such as "3 days ago", through `formatRelativeTime`. */
  relativeTime(value: number, unit: Intl.RelativeTimeFormatUnit, options?: Intl.RelativeTimeFormatOptions): string;
  /** A month's name, 1 to 12. */
  monthName(month: number, style?: DateNameStyle): string;
  /** A weekday's name by ISO number, Monday 1. */
  weekdayName(isoDay: number, style?: DateNameStyle): string;
  /** A month and year as a title. */
  monthYear(value: YearMonthLike): string;
  list(items: Iterable<string>, options?: Intl.ListFormatOptions): string;
  plural(value: number, options?: Intl.PluralRulesOptions): Intl.LDMLPluralRule;
}

/** Builds the formatters of a locale, without Vue. */
export function createLocaleFormatters(locale: string): LocaleFormatters {
  return {
    locale,
    number: (value, options) => writeNumber(value, locale, options),
    exactNumber: (value, options) => formatExactNumber(value, locale, options),
    exactCurrency: (value, currency, options) => formatExactCurrency(value, locale, currency, options),
    exactPercent: (value, options) => formatExactPercent(value, locale, options),
    currency: (value, currency, options) =>
      writeNumber(value, locale, { ...options, style: NumberStyle.Currency, currency }),
    percent: (value, options) => writeNumber(value, locale, { ...options, style: NumberStyle.Percent }),
    date: (value, options) => writeDate(value, locale, options ?? { dateStyle: 'medium' }),
    time: (value, options) => writeDate(value, locale, options ?? { timeStyle: 'short' }),
    relativeTime: (value, unit, options) => formatRelativeTime(value, unit, locale, options),
    monthName: (month, style) => monthName(month, locale, style),
    weekdayName: (isoDay, style) => weekdayName(isoDay, locale, style),
    monthYear: (value) => formatMonthYear(value, locale),
    list: (items, options) => writeList(items, locale, options),
    plural: (value, options) => pluralCategoryOf(value, locale, options),
  };
}

/** Returns the active locale's formatters, rebuilt when it changes. */
export function useLocaleFormatters(): ComputedRef<LocaleFormatters> {
  const { locale } = useLocale();
  return computed(() => createLocaleFormatters(locale.value));
}
