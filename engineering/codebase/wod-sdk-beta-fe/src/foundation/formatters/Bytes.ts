/** Defines how a byte count is written. */
export interface FormatBytesOptions {
  /** Counts in 1024s with `KiB` units, not in 1000s with `KB`; off by default. */
  readonly isBinary?: boolean;

  /** The most fraction digits above bytes, 1 by default; trailing zeros are dropped. */
  readonly decimals?: number;

  /** Puts a space before the unit; on by default. */
  readonly hasSpace?: boolean;
}

/** The units of each base, smallest first. */
const SiUnits = ['B', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB', 'ZB', 'YB'] as const;
const IecUnits = ['B', 'KiB', 'MiB', 'GiB', 'TiB', 'PiB', 'EiB', 'ZiB', 'YiB'] as const;

/**
 * Writes a byte count in its largest whole unit, with fixed English unit names and a `.` decimal.
 *
 * @throws RangeError for a number that is not finite.
 */
export function formatBytes(bytes: number, options?: FormatBytesOptions): string {
  if (!Number.isFinite(bytes)) throw new RangeError(`formatBytes: expected a finite number, got ${bytes}`);

  const base = options?.isBinary === true ? 1024 : 1000;
  const units = options?.isBinary === true ? IecUnits : SiUnits;
  const decimals = options?.decimals ?? 1;
  const separator = options?.hasSpace === false ? '' : ' ';

  const sign = bytes < 0 ? '-' : '';
  const abs = Math.abs(bytes);

  if (abs < 1) return `${sign}${abs}${separator}B`;

  // The largest unit the value fills, within the table.
  let exponent = Math.min(Math.floor(Math.log(abs) / Math.log(base)), units.length - 1);
  // `Number` drops the trailing zeros `toFixed` writes.
  let rounded = Number((abs / base ** exponent).toFixed(exponent === 0 ? 0 : decimals));

  // Rounding can reach the base, as `999_960` does: one unit up writes `1 MB`.
  if (rounded >= base && exponent < units.length - 1) {
    exponent += 1;
    rounded = Number((abs / base ** exponent).toFixed(decimals));
  }

  return `${sign}${rounded}${separator}${units[exponent]}`;
}
