// Count humanizers, English only; `foundation/i18n` holds the other languages and plural categories.

/** The step a count is abbreviated by. */
const Thousand = 1000;

/** Below this many thousands a count keeps one decimal. */
const RoundedThousandsLimit = 10;

/** A decimal part that is only zero. */
const TrailingZeroDecimalRegex = /\.0$/;

/** Writes a count short, `186`, `1.4k`, `12k`; `thousands` writes the abbreviated unit. */
export function formatShortCount(count: number, thousands: (value: string) => string): string {
  if (count < Thousand) return String(count);
  const value = count / Thousand;
  return thousands(
    value < RoundedThousandsLimit ? value.toFixed(1).replace(TrailingZeroDecimalRegex, '') : String(Math.round(value)),
  );
}

/** Returns `singular` for a count of 1 or -1, else `plural`, by default `singular` with an `s`. */
export function pluralize(count: number, singular: string, plural?: string): string {
  return Math.abs(count) === 1 ? singular : (plural ?? `${singular}s`);
}

/** Returns the English ordinal suffix of an integer; 11 to 13 take `th`. */
export function ordinalSuffix(value: number): string {
  const abs = Math.abs(Math.trunc(value));
  const lastTwo = abs % 100;
  if (lastTwo >= 11 && lastTwo <= 13) return 'th';
  switch (abs % 10) {
    case 1:
      return 'st';
    case 2:
      return 'nd';
    case 3:
      return 'rd';
    default:
      return 'th';
  }
}

/** Writes an integer with its English ordinal, as `1st` or `22nd`. */
export function ordinal(value: number): string {
  return `${Math.trunc(value)}${ordinalSuffix(value)}`;
}
