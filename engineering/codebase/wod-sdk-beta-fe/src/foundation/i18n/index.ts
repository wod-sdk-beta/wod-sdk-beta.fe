export * from './providers/LocaleContext';
export * from './LocaleFormatters';
export * from './ExactNumberFormatter';
export { toRelativeTimeParts, toEpochMs, type RelativeTimeParts } from './RelativeTimeParts';
export { formatRelativeTime } from './RelativeTimeFormatter';
export { monthName, weekdayName, formatMonthYear, type YearMonthLike } from './DateNames';
export { formatDay, formatDaySpan } from './DayFormatters';
export { DateNameStyle } from './enums/DateNameStyle';
export { RelativeUnit } from './enums/RelativeUnit';
export { RelativeNumeric } from './enums/RelativeNumeric';
export { NumberStyle } from './enums/NumberStyle';
export { CurrencyDisplay } from './enums/CurrencyDisplay';
export { CurrencySign } from './enums/CurrencySign';
export { SignDisplay } from './enums/SignDisplay';

// SFCs need named re-exports; `provideLocale` in `LocaleContext` serves a component that owns its locale.
export { default as LocaleProvider, type LocaleProviderProps } from './providers/LocaleProvider.vue';
export { FormattedRelative, type FormattedRelativeProps } from './formattedRelative';

export { createCollator, compareStrings } from './Compare';
export { useLocaleDefaults, type LocaleDefaultProps } from './UseLocaleDefaults';

export { RegionCodes, isRegionCode, regionName, regionFlag } from './RegionCodes';

export { UiLanguage, UiLanguageNames, isUiLanguage, primaryLanguageOf, type UiLanguageName } from './enums/UiLanguage';
export { createLanguageTexts, type LanguageTexts, type LanguageTextsSource } from './LanguageTexts';
export { createLoadedLanguage, bindLanguageChoice, type LoadedLanguage } from './LoadedLanguage';
export { createLanguagePreference, matchLanguage, type LanguagePreferenceOptions } from './LanguagePreference';
export { useDocumentLanguage } from './hooks/UseDocumentLanguage';

export { PluralForm } from './enums/PluralForm';
export { pluralFormOf, russianNoun, countEnglish, countRussian, countUzbek, uzbekOrdinal } from './PluralForms';
export { formatNumber, formatMoney } from './NumberFormatters';
export {
  formatClock,
  formatWhen,
  formatDate,
  formatDateTime,
  formatCalendarDay,
  formatDateRange,
  type DayWords,
} from './DateFormatters';
