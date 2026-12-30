import { ExactNumber, NumberFailureCode, NumberLimits, NumberRounding, type NumberFailure } from '../numbers';
import { ResultExtensions, type Result } from '../results';
import { CurrencyDisplay } from './enums/CurrencyDisplay';
import type { CurrencySign } from './enums/CurrencySign';
import { NumberStyle } from './enums/NumberStyle';
import { SignDisplay } from './enums/SignDisplay';
import { memoIntl } from './IntlCache';
import { numberFormatOf } from './IntlFormatters';

/** Defines how an exact number is written. */
export interface ExactNumberFormatOptions {
  /** The style; `decimal` by default. */
  readonly style?: NumberStyle;
  /** Required for currency style; its minor units supply the default minimum fraction digits. */
  readonly currency?: string;
  /** How the currency is named. */
  readonly currencyDisplay?: CurrencyDisplay;
  /** How a negative sum is signed. */
  readonly currencySign?: CurrencySign;
  /** Groups the integer digits; on by default. */
  readonly useGrouping?: boolean;
  /** Pads the fraction to at least this many digits. */
  readonly minimumFractionDigits?: number;
  /** Rounds to at most this many digits; without it nothing is rounded. */
  readonly maximumFractionDigits?: number;
  /** The rounding direction; half-even by default. */
  readonly rounding?: NumberRounding;
  /** When the sign shows. */
  readonly signDisplay?: SignDisplay;
}

/** Defines how exact money is written. */
export type ExactCurrencyFormatOptions = Omit<ExactNumberFormatOptions, 'style' | 'currency'>;

/** Defines how an exact percentage is written. */
export type ExactPercentFormatOptions = Omit<
  ExactNumberFormatOptions,
  'style' | 'currency' | 'currencyDisplay' | 'currencySign'
>;

/** The digits of a number on each side of the decimal mark. */
interface DecimalText {
  readonly integer: string;
  readonly fraction: string;
}
/** A locale's digits and decimal mark. */
interface LocaleDigits {
  readonly digits: ReadonlyArray<string>;
  readonly decimal: string;
}

/** Splits a JSON numeric token into sign, integer, fraction and exponent. */
const NumericToken = /^(-?)(0|[1-9]\d*)(?:\.(\d+))?(?:[eE]([+-]?\d+))?$/;

/** The failure of a number too long to display. */
function resourceFailure(): Result<never, NumberFailure> {
  return ResultExtensions.fail({
    code: NumberFailureCode.ResourceLimit,
    message: 'The formatted decimal exceeds the exact-number display budget.',
  });
}

/** Expands a token into digits without passing any through a native number. */
function expand(value: ExactNumber): Result<DecimalText, NumberFailure> {
  const match = NumericToken.exec(value.toString());
  if (!match) throw new Error('Exact number token invariant failed.');
  const coefficient = match[2]! + (match[3] ?? '');
  const decimalIndex = BigInt(match[2]!.length) + BigInt(match[4] ?? '0');
  const budget = BigInt(NumberLimits.maxArithmeticPlaces);
  if (decimalIndex > budget || decimalIndex < -budget) return resourceFailure();
  const index = Number(decimalIndex);
  const integer = index <= 0 ? '0' : coefficient.slice(0, index).padEnd(index, '0');
  const fraction = index <= 0 ? '0'.repeat(-index) + coefficient : coefficient.slice(index);
  if (integer.length + fraction.length > NumberLimits.maxArithmeticPlaces) return resourceFailure();
  return ResultExtensions.ok({ integer, fraction });
}

/** Scales by a hundred on the exponent, before rounding. */
function percentValue(value: ExactNumber): Result<ExactNumber, NumberFailure> {
  const match = NumericToken.exec(value.toString());
  if (!match) throw new Error('Exact number token invariant failed.');
  return ExactNumber.parse(
    `${match[1]}${match[2]}${match[3] === undefined ? '' : '.' + match[3]}e${BigInt(match[4] ?? '0') + 2n}`,
  );
}

/** Reads a locale's digits and decimal mark from `Intl`. */
function localeDigits(locale: string): LocaleDigits {
  return memoIntl(`exact-digits|${locale}`, () => {
    const formatter = numberFormatOf(locale, { useGrouping: false });
    return {
      digits: Array.from({ length: 10 }, (_, digit) =>
        formatter
          .formatToParts(digit)
          .filter((part) => part.type === 'integer')
          .map((part) => part.value)
          .join(''),
      ),
      decimal: formatter.formatToParts(1.1).find((part) => part.type === 'decimal')!.value,
    };
  });
}

/** Rewrites ASCII digits as the locale's. */
function localizeDigits(value: string, digits: ReadonlyArray<string>): string {
  return [...value].map((digit) => digits[Number(digit)]!).join('');
}

/** Throws a `RangeError` for a digit count outside the budget. */
function assertDigitOption(name: string, value: number | undefined): void {
  if (value !== undefined && (!Number.isInteger(value) || value < 0 || value > NumberLimits.maxDecimalPlaces))
    throw new RangeError(`${name} must be an integer from 0 to ${NumberLimits.maxDecimalPlaces}.`);
}

/** Writes an exact number, money or percentage; only `maximumFractionDigits` rounds. */
export function formatExactNumber(
  value: ExactNumber,
  locale: string,
  options: ExactNumberFormatOptions = {},
): Result<string, NumberFailure> {
  if (!ExactNumber.isExactNumber(value)) throw new TypeError('Expected an SDK ExactNumber.');
  assertDigitOption('minimumFractionDigits', options.minimumFractionDigits);
  assertDigitOption('maximumFractionDigits', options.maximumFractionDigits);
  if (
    options.minimumFractionDigits !== undefined &&
    options.maximumFractionDigits !== undefined &&
    options.minimumFractionDigits > options.maximumFractionDigits
  )
    throw new RangeError('minimumFractionDigits cannot exceed maximumFractionDigits.');
  if (options.currencyDisplay !== undefined && !Object.values(CurrencyDisplay).includes(options.currencyDisplay))
    throw new RangeError('Exact currency display supports symbol, code or narrowSymbol.');

  const style = options.style ?? NumberStyle.Decimal;
  const displayOptions: Intl.NumberFormatOptions = {
    style,
    ...(style === NumberStyle.Currency
      ? { currency: options.currency, currencyDisplay: options.currencyDisplay, currencySign: options.currencySign }
      : {}),
  };
  const defaults = numberFormatOf(locale, displayOptions).resolvedOptions();
  const minimumFractionDigits =
    options.minimumFractionDigits ??
    Math.min(defaults.minimumFractionDigits ?? 0, options.maximumFractionDigits ?? Infinity);
  const scaled = style === NumberStyle.Percent ? percentValue(value) : ResultExtensions.ok(value);
  if (!scaled.ok) return scaled;
  const rounded =
    options.maximumFractionDigits === undefined
      ? scaled
      : scaled.value.round({
          decimalPlaces: options.maximumFractionDigits,
          rounding: options.rounding ?? NumberRounding.HalfEven,
        });
  if (!rounded.ok) return rounded;
  const expanded = expand(rounded.value);
  if (!expanded.ok) return expanded;
  const fraction = expanded.value.fraction.padEnd(minimumFractionDigits, '0');
  if (expanded.value.integer.length + fraction.length > NumberLimits.maxArithmeticPlaces) return resourceFailure();
  const integer = numberFormatOf(locale, { useGrouping: options.useGrouping ?? true }).format(
    BigInt(expanded.value.integer),
  );
  const digits = localeDigits(locale);
  const numeric = integer + (fraction === '' ? '' : digits.decimal + localizeDigits(fraction, digits.digits));
  // `Intl` places the signs, parentheses, percent symbol and bidi marks around a sample.
  const sign = value.toString().startsWith('-') ? -1 : 1;
  const sample = sign * (rounded.value.isZero() ? 0 : 1);
  const parts = numberFormatOf(locale, {
    ...displayOptions,
    useGrouping: false,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
    signDisplay: options.signDisplay ?? SignDisplay.Auto,
  }).formatToParts(sample);
  let inserted = false;
  return ResultExtensions.ok(
    parts
      .map((part) => {
        if (['integer', 'group', 'decimal', 'fraction'].includes(part.type)) {
          if (inserted) return '';
          inserted = true;
          return numeric;
        }
        return part.value;
      })
      .join(''),
  );
}

/** Writes exact money, without rounding to the currency's minor unit. */
export function formatExactCurrency(
  value: ExactNumber,
  locale: string,
  currency: string,
  options: ExactCurrencyFormatOptions = {},
): Result<string, NumberFailure> {
  return formatExactNumber(value, locale, { ...options, style: NumberStyle.Currency, currency });
}

/** Writes an exact ratio as a percentage, scaled by 100 before any rounding. */
export function formatExactPercent(
  value: ExactNumber,
  locale: string,
  options: ExactPercentFormatOptions = {},
): Result<string, NumberFailure> {
  return formatExactNumber(value, locale, { ...options, style: NumberStyle.Percent });
}
