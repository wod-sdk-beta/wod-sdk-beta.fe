import { NumberExtensions } from '../../foundation/numbers/NumberExtensions';

/** Defines where a value stands on a scale from 0 to a maximum. */
export interface ScalePlace {
  /** The value, kept between 0 and the maximum. */
  readonly now: number;

  /** The share of the scale the value covers, 0–100; 0 on a scale with no length. */
  readonly percent: number;
}

/** Places a value on the scale from 0 to `max`; `null` for a missing value or `NaN`. */
export function placeOnScale(value: number | undefined, max: number): ScalePlace | null {
  if (value === undefined || Number.isNaN(value)) return null;
  const now = NumberExtensions.clamp(value, 0, Math.max(0, max));
  return { now, percent: max > 0 ? (now / max) * 100 : 0 };
}
