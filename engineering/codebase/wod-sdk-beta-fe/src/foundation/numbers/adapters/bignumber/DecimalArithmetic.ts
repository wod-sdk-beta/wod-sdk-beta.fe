import BigNumber from 'bignumber.js';
import { DecimalOperation } from '../../enums/DecimalOperation';
import { NumberRounding } from '../../enums/NumberRounding';
import type { NumberRoundingOptions } from '../../models/NumberRoundingOptions';

/** An own constructor, so a consumer's configuration cannot change SDK arithmetic. */
const Decimal = BigNumber.clone({ RANGE: 1_000_000_000, MODULO_MODE: BigNumber.ROUND_DOWN });
/** The library rounding mode behind each `NumberRounding`. */
const Rounding = {
  [NumberRounding.AwayFromZero]: BigNumber.ROUND_UP,
  [NumberRounding.TowardZero]: BigNumber.ROUND_DOWN,
  [NumberRounding.Ceiling]: BigNumber.ROUND_CEIL,
  [NumberRounding.Floor]: BigNumber.ROUND_FLOOR,
  [NumberRounding.HalfAwayFromZero]: BigNumber.ROUND_HALF_UP,
  [NumberRounding.HalfTowardZero]: BigNumber.ROUND_HALF_DOWN,
  [NumberRounding.HalfEven]: BigNumber.ROUND_HALF_EVEN,
  [NumberRounding.HalfCeiling]: BigNumber.ROUND_HALF_CEIL,
  [NumberRounding.HalfFloor]: BigNumber.ROUND_HALF_FLOOR,
} as const;

/** @internal Runs one operation on decimal text; no vendor instance leaves the adapter. */
export function calculateDecimal(
  operation: DecimalOperation,
  left: string,
  right: string,
  options?: NumberRoundingOptions,
): string {
  const Constructor = options
    ? Decimal.clone({ DECIMAL_PLACES: options.decimalPlaces, ROUNDING_MODE: Rounding[options.rounding] })
    : Decimal;
  const value = new Constructor(left);
  const result =
    operation === DecimalOperation.Add
      ? value.plus(right)
      : operation === DecimalOperation.Subtract
        ? value.minus(right)
        : operation === DecimalOperation.Multiply
          ? value.multipliedBy(right)
          : operation === DecimalOperation.Divide
            ? value.dividedBy(right)
            : operation === DecimalOperation.Modulo
              ? value.modulo(right)
              : value.decimalPlaces(options!.decimalPlaces, Rounding[options!.rounding]);
  if (!result.isFinite()) throw new Error('Exact arithmetic invariant failed.');
  return result.isZero() ? '0' : result.toString();
}

/** @internal Writes a decimal integer without an exponent. */
export function decimalIntegerText(value: string): string {
  return new Decimal(value).toFixed();
}
