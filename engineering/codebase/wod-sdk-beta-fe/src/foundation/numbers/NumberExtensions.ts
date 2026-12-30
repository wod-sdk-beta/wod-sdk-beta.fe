/** The grid {@link NumberExtensions.snap} rounds a value onto. */
export interface NumberGrid {
  /** The lower bound, which is also where the grid starts. */
  readonly min: number;

  /** The upper bound. */
  readonly max: number;

  /** The distance between two grid points. A non-positive or non-finite step only clamps the value. */
  readonly step: number;
}

/** @internal Clamps as `NumberExtensions.clamp` does; alone, it leaves the step arithmetic out of a bundle. */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** @internal Clamps as `NumberExtensions.clampFraction` does; alone, it leaves the step arithmetic out of a bundle. */
export function clampFraction(value: number): number {
  return clamp(value, 0, 1);
}

/** Extends `number` with bounding and step arithmetic. */
export const NumberExtensions = {
  /** @internal The negative exponent of a number written in scientific notation. */
  ExponentRegex: /e-(\d+)$/,

  /** @internal The most decimal places `Number.prototype.toFixed` accepts. */
  MaxDecimals: 100,

  /** Keeps a value inside `[min, max]`; `max` wins when the bounds cross. */
  clamp,

  /** Keeps a ratio inside `[0, 1]`. */
  clampFraction,

  /** Counts the decimal places a number is written with. */
  decimalsOf(value: number): number {
    const text = String(value);
    const exponent = Number(NumberExtensions.ExponentRegex.exec(text)?.[1] ?? 0);
    const fraction = /\.(\d+)/.exec(text)?.[1]?.length ?? 0;
    return fraction + exponent;
  },

  /** Rounds a value to a number of decimal places, dropping floating-point residue and the sign of zero. */
  round(value: number, decimals: number): number {
    return Number(value.toFixed(Math.min(decimals, NumberExtensions.MaxDecimals))) + 0;
  },

  /** Rounds a value to the nearest grid point inside the bounds, without floating-point residue. */
  snap(value: number, { min, max, step }: NumberGrid): number {
    if (!Number.isFinite(step) || step <= 0) return clamp(value, min, max);

    const nearest = min + Math.round((value - min) / step) * step;
    const decimals = Math.max(NumberExtensions.decimalsOf(step), NumberExtensions.decimalsOf(min));
    return clamp(NumberExtensions.round(nearest, decimals), min, max);
  },
} as const;
