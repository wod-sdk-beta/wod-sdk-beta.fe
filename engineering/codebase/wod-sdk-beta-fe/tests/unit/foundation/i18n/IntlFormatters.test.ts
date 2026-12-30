import { describe, expect, it } from 'vitest';
import {
  createLocaleFormatters,
  formatExactNumber,
  formatNumber,
  formatRelativeTime,
  NumberStyle,
} from '@src/foundation/i18n';
import { ExactNumber } from '@src/foundation/numbers';

/** A Tuesday, in UTC so the expected text reads the same clock. */
const moment = new Date(Date.UTC(2026, 10, 3, 14, 5));

const numberOptions: ReadonlyArray<Intl.NumberFormatOptions | undefined> = [
  undefined,
  { style: 'percent' },
  { style: 'currency', currency: 'USD' },
  { style: 'currency', currency: 'UZS', currencyDisplay: 'name' },
  { style: 'unit', unit: 'kilobyte' },
  { notation: 'compact' },
];
const dateOptions: ReadonlyArray<Intl.DateTimeFormatOptions> = [
  { dateStyle: 'medium' },
  { dateStyle: 'full', timeStyle: 'short' },
  { weekday: 'short', month: 'long', day: 'numeric', year: 'numeric' },
];
const listOptions: ReadonlyArray<Intl.ListFormatOptions | undefined> = [
  undefined,
  { style: 'short' },
  { style: 'narrow' },
  { type: 'disjunction' },
];

/** Writes every kind of value both ways: through the SDK, and as `Intl` alone does. */
function writings(locale: string): { readonly sdk: Array<string>; readonly intl: Array<string> } {
  const format = createLocaleFormatters(locale);
  const exact = ExactNumber.parse('1234567.5');
  if (!exact.ok) throw new Error('Invalid exact-number fixture.');
  const exactText = formatExactNumber(exact.value, locale, { style: NumberStyle.Decimal });
  const sdk: Array<string> = [exactText.ok ? exactText.value : '', formatRelativeTime(-1200, 'day', locale)];
  const intl: Array<string> = [
    new Intl.NumberFormat(locale).format(1234567.5),
    new Intl.RelativeTimeFormat(locale).format(-1200, 'day'),
  ];
  for (const options of numberOptions) {
    sdk.push(format.number(1234567.5, options), formatNumber(12.5, locale, options));
    const native = new Intl.NumberFormat(locale, options);
    intl.push(native.format(1234567.5), native.format(12.5));
  }
  for (const options of dateOptions) {
    sdk.push(format.date(moment, { ...options, timeZone: 'UTC' }));
    intl.push(new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' }).format(moment));
  }
  for (const options of listOptions) {
    sdk.push(format.list(['a', 'b'], options), format.list(['a', 'b', 'v'], options));
    const native = new Intl.ListFormat(locale, options);
    intl.push(native.format(['a', 'b']), native.format(['a', 'b', 'v']));
  }
  return { sdk, intl };
}

describe('the one-formatter writers', () => {
  it.each(['en', 'ru', 'de-DE', 'fr-CH', 'ar-EG'])('write %s byte for byte as `Intl` does', (locale) => {
    const { sdk, intl } = writings(locale);
    expect(sdk).toEqual(intl);
  });

  it.each(['uz', 'uz-Latn-UZ', 'uz-Cyrl'])('keep what a runtime with %s data writes', (locale) => {
    const { sdk, intl } = writings(locale);
    expect(sdk).toEqual(intl);
  });
});
