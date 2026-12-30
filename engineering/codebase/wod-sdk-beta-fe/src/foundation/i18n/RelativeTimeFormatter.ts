import { RelativeNumeric } from './enums/RelativeNumeric';
import type { RelativeUnit } from './enums/RelativeUnit';
import { intlOptionsKey, memoIntl } from './IntlCache';
import { writeNumber } from './IntlFormatters';
import { localeTableFor, type RelativePattern } from './LocaleTables';

/** The root locale writes `-4 h` and `+4 h` for a language the runtime has no data for. */
const BarePast = /^[-−]\s*\d/;
const BareFuture = /^\+\s*\d/;

/** Checks whether the runtime answers `locale` with the root fallback; probed once per locale. */
function lacksPatterns(locale: string): boolean {
  return memoIntl(`rp|${locale}`, () => {
    const probe = new Intl.RelativeTimeFormat(locale, { numeric: 'always', style: 'long' });
    return BarePast.test(probe.format(-1, 'day')) && BareFuture.test(probe.format(1, 'day'));
  });
}

/** Reads the singular of a unit: `Intl` takes both spellings, the SDK tables one. */
function singular(unit: Intl.RelativeTimeFormatUnit): RelativeUnit {
  return unit.replace(/s$/, '') as RelativeUnit;
}

/** Words a distance from an SDK pattern; `undefined` without one or for a non-finite value. */
function fromPattern(
  pattern: RelativePattern | undefined,
  value: number,
  locale: string,
  numeric: RelativeNumeric,
): string | undefined {
  if (pattern === undefined || !Number.isFinite(value)) return undefined;
  if (numeric === RelativeNumeric.Auto) {
    const word =
      value === 0 ? pattern.current : value === -1 ? pattern.previous : value === 1 ? pattern.next : undefined;
    if (word !== undefined) return word;
  }
  const count = writeNumber(Math.abs(value), locale);
  // `Intl` reads `-0` as the past, which keeps "0 seconds ago" apart from "in 0 seconds".
  return (value < 0 || Object.is(value, -0) ? pattern.past : pattern.future).replace('{n}', count);
}

/**
 * Writes a signed distance in one unit, such as "3 days ago", with the SDK's Uzbek where `Intl` has none.
 *
 * @param value Negative is the past, positive the future.
 */
export function formatRelativeTime(
  value: number,
  unit: Intl.RelativeTimeFormatUnit,
  locale: string,
  options?: Intl.RelativeTimeFormatOptions,
): string {
  // Built first, so a bad locale or option throws as `Intl` does whichever wording is used.
  const native = memoIntl(`r|${locale}|${intlOptionsKey(options)}`, () => new Intl.RelativeTimeFormat(locale, options));
  const table = localeTableFor(locale);
  if (table !== undefined && lacksPatterns(locale)) {
    const text = fromPattern(table.relative[singular(unit)], value, locale, options?.numeric ?? RelativeNumeric.Always);
    if (text !== undefined) return text;
  }
  return native.format(value, unit);
}
