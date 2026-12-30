import { CurrencyDisplay } from './enums/CurrencyDisplay';
import { primaryLanguageOf, UiLanguage } from './enums/UiLanguage';
import { NumberStyle } from './enums/NumberStyle';
import { writeNumber } from './IntlFormatters';

/** The languages that write a currency after the sum, with the names their readers know. @internal */
const CurrencyUnits: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  [UiLanguage.Russian]: { UZS: 'сум', USD: '$', EUR: '€', RUB: '₽' },
  [UiLanguage.Uzbek]: { UZS: "so'm", USD: '$', EUR: '€', RUB: '₽' },
};

/** A number with the separators of its language: `12,500.5` in English, `12 500,5` in Russian and Uzbek. */
export function formatNumber(value: number, locale: string, options?: Intl.NumberFormatOptions): string {
  return writeNumber(value, locale, options);
}

/** Writes a sum with its currency, as `$1,250`, `1 250 $` or `1 250 so'm`; whole by default. */
export function formatMoney(amount: number, currency: string, locale: string, maximumFractionDigits = 0): string {
  const units = CurrencyUnits[primaryLanguageOf(locale)];
  const digits = { maximumFractionDigits, minimumFractionDigits: 0 };
  if (units) return `${formatNumber(amount, locale, digits)}\u00a0${units[currency] ?? currency}`;
  const options = { ...digits, style: NumberStyle.Currency, currency, currencyDisplay: CurrencyDisplay.NarrowSymbol };
  return writeNumber(amount, locale, options);
}
