// One function per `Intl` formatter: a component that writes a count bundles no date table and no exact-number engine.

import { monthName, weekdayName } from './DateNames';
import { DateNameStyle } from './enums/DateNameStyle';
import { NumberStyle } from './enums/NumberStyle';
import { primaryLanguageOf, UiLanguage } from './enums/UiLanguage';
import { intlOptionsKey, memoIntl } from './IntlCache';
import { localeTableFor } from './LocaleTables';

/** The locale lending Uzbek its separators and the place of a currency. @internal */
const UzbekNumberLender = 'ru-RU';

/** The locale lending an Uzbek percentage: the same separators, and the sign unspaced. @internal */
const UzbekPercentLender = 'uk-UA';

/** The number a runtime is probed by, and how the root locale writes it. @internal */
const NumberProbe = 1234.5;
const RootNumberText = '1,234.5';

/** The options under which `Intl` writes words. @internal */
const CompactNotation = 'compact';
const UnitStyle = 'unit';
const CurrencyName = 'name';

/** How the root locale writes a month it has no name for, `M11`. @internal */
const RootMonthRegex = /^M(\d+)$/;

/** The English weekdays the root locale writes, Monday first, as each begins. @internal */
const RootWeekdays: ReadonlyArray<string> = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/** The `dateStyle` whose month is short. @internal */
const MediumDateStyle = 'medium';

/** The list type written by `va`, and the style that leaves it out. @internal */
const ConjunctionList = 'conjunction';
const NarrowList = 'narrow';

/** @internal Returns the locale a number is written by: a lender's where the runtime has no Uzbek separators. */
function numberLocaleOf(locale: string, options: Intl.NumberFormatOptions = {}): string {
  if (primaryLanguageOf(locale) !== UiLanguage.Uzbek) return locale;
  // A lender's words would read worse in Uzbek text than the root locale's.
  const { notation, style, currencyDisplay } = options;
  if (notation === CompactNotation || style === UnitStyle || currencyDisplay === CurrencyName) return locale;
  const isRoot = memoIntl(`np|${locale}`, () => new Intl.NumberFormat(locale).format(NumberProbe) === RootNumberText);
  if (!isRoot) return locale;
  return style === NumberStyle.Percent ? UzbekPercentLender : UzbekNumberLender;
}

/** @internal Returns the cached `Intl.NumberFormat`, with Uzbek separators where the runtime has none. */
export function numberFormatOf(locale: string, options?: Intl.NumberFormatOptions): Intl.NumberFormat {
  const written = numberLocaleOf(locale, options);
  return memoIntl(`n|${written}|${intlOptionsKey(options)}`, () => new Intl.NumberFormat(written, options));
}

/** @internal Writes a number, without the minus sign on a negative that rounds to zero. */
export function writeNumber(value: number, locale: string, options?: Intl.NumberFormatOptions): string {
  const format = numberFormatOf(locale, options);
  const text = format.format(value);
  const isNegative = value < 0 || Object.is(value, -0);
  return isNegative && text === format.format(-0) ? format.format(0) : text;
}

/** @internal Returns the SDK's word for a part the runtime wrote the root locale's stand-in for. */
function sdkDateName(
  part: Intl.DateTimeFormatPart,
  locale: string,
  { month, weekday, dateStyle }: Intl.DateTimeFormatOptions,
): string | undefined {
  if (part.type === 'month') {
    const number = RootMonthRegex.exec(part.value)?.[1];
    if (number === undefined) return undefined;
    const isShort = month === DateNameStyle.Short || dateStyle === MediumDateStyle;
    return monthName(Number(number), locale, isShort ? DateNameStyle.Short : DateNameStyle.Long);
  }
  if (part.type !== 'weekday') return undefined;
  const isoDay = RootWeekdays.findIndex((day) => part.value.startsWith(day)) + 1;
  // The root locale writes the short name under `dateStyle: 'full'` too, so the length asked for decides.
  const length = weekday === DateNameStyle.Short ? DateNameStyle.Short : DateNameStyle.Long;
  return isoDay === 0 ? undefined : weekdayName(isoDay, locale, length);
}

/** @internal Writes a date or a time by the fields asked for, with the SDK's words where the runtime has none. */
export function writeDate(value: Date | number, locale: string, options: Intl.DateTimeFormatOptions): string {
  const format = memoIntl(`d|${locale}|${intlOptionsKey(options)}`, () => new Intl.DateTimeFormat(locale, options));
  // Only a language with a table can lack words, so no other is read part by part.
  if (localeTableFor(locale) === undefined) return format.format(value);
  const parts = format.formatToParts(value);
  const names = parts.map((part) => sdkDateName(part, locale, options));
  if (names.every((name) => name === undefined)) return format.format(value);
  return parts.map((part, index) => names[index] ?? part.value).join('');
}

/** @internal Writes a list, such as `a, b, and c`; Uzbek's `a, b va v` where the runtime has no list data. */
export function writeList(items: Iterable<string>, locale: string, options?: Intl.ListFormatOptions): string {
  const format = memoIntl(`l|${locale}|${intlOptionsKey(options)}`, () => new Intl.ListFormat(locale, options));
  const table = localeTableFor(locale);
  const isWrittenByIntl =
    table === undefined ||
    (options?.type ?? ConjunctionList) !== ConjunctionList ||
    Intl.ListFormat.supportedLocalesOf(locale).length > 0;
  if (isWrittenByIntl) return format.format(items);
  const all = Array.from(items);
  const word = options?.style === NarrowList ? undefined : table.conjunction;
  if (word === undefined || all.length < 2) return all.join(', ');
  return `${all.slice(0, -1).join(', ')} ${word} ${all.at(-1)}`;
}

/** @internal Returns the plural category a count takes. */
export function pluralCategoryOf(
  value: number,
  locale: string,
  options?: Intl.PluralRulesOptions,
): Intl.LDMLPluralRule {
  return memoIntl(`p|${locale}|${intlOptionsKey(options)}`, () => new Intl.PluralRules(locale, options)).select(value);
}
