import type { NumberRounding } from '../enums/NumberRounding';
/** Defines a precision in decimal places, never significant digits, and a rounding direction. */
export interface NumberRoundingOptions {
  readonly decimalPlaces: number;
  readonly rounding: NumberRounding;
}
