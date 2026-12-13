// Byte-size humanizing — the non-locale formatting `Intl` doesn't cover. `formatBytes(1536)` → `1.5 KB`.
// Decimal (SI, 1000) by default; binary (IEC, 1024 → KiB/MiB) opt-in. Pure and ENGLISH-ONLY: the unit names are
// fixed strings and the decimal separator is a plain `.`. For a localized number or unit use `LocaleFormatters`
// (`foundation/i18n`) and format the count yourself.

/** Tunes byte formatting. */
export interface FormatBytesOptions {
  /** Use 1024-based IEC units (`KiB`/`MiB`) instead of 1000-based SI units (`KB`/`MB`). Defaults to `false`. */
  readonly binary?: boolean;

  /** Maximum fraction digits for units above bytes (trailing zeros are trimmed). Defaults to `1`. */
  readonly decimals?: number;

  /** Insert a space between the number and the unit. Defaults to `true`. */
  readonly space?: boolean;
}

const SiUnits = ['B', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB', 'ZB', 'YB'] as const;
const IecUnits = ['B', 'KiB', 'MiB', 'GiB', 'TiB', 'PiB', 'EiB', 'ZiB', 'YiB'] as const;

/**
 * Formats a byte count as a human-readable size. Chooses the largest unit whose value is ≥ 1, rounds to
 * `decimals` fraction digits (trailing zeros trimmed; whole bytes never show decimals), and preserves sign.
 * Throws a `RangeError` on a non-finite input — formatting `NaN`/`Infinity` bytes is a caller bug. A value that rounds
 * up to the base moves to the next unit (`999_960` → `1 MB`, not `1000 KB`). English-only: see the file header.
 */
export function formatBytes(bytes: number, options?: FormatBytesOptions): string {
  if (!Number.isFinite(bytes)) throw new RangeError(`formatBytes: expected a finite number, got ${bytes}`);

  const base = options?.binary === true ? 1024 : 1000;
  const units = options?.binary === true ? IecUnits : SiUnits;
  const decimals = options?.decimals ?? 1;
  const separator = options?.space === false ? '' : ' ';

  const sign = bytes < 0 ? '-' : '';
  const abs = Math.abs(bytes);

  if (abs < 1) return `${sign}${abs}${separator}B`;

  // Largest unit index whose magnitude fits, clamped to the table.
  let exponent = Math.min(Math.floor(Math.log(abs) / Math.log(base)), units.length - 1);
  // `Number(toFixed())` rounds to `digits` then drops trailing zeros (`1.0` → `1`).
  let rounded = Number((abs / base ** exponent).toFixed(exponent === 0 ? 0 : decimals));

  // Rounding can reach the base (`999_960` → `1000 KB`): move up one unit and round again (`1 MB`).
  if (rounded >= base && exponent < units.length - 1) {
    exponent += 1;
    rounded = Number((abs / base ** exponent).toFixed(decimals));
  }

  return `${sign}${rounded}${separator}${units[exponent]}`;
}
