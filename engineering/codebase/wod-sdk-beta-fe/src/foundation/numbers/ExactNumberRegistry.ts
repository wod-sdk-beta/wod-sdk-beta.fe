// The exact numbers the SDK made and what one can be asked without the arithmetic engine (ExactNumber.spec.md).

import type { Result } from '../results';
import type { ExactNumber } from './models/ExactNumber';
import type { NumberFailure } from './models/NumberFailure';

/** @internal The lexical parts of a token: the digits without outer zeros and the power of ten behind them. */
export interface DecimalParts {
  readonly text: string;
  readonly digits: string;
  readonly power: bigint;
  readonly negative: boolean;
}

/** @internal The parts of every exact number the SDK made. */
export const ExactNumberValues = new WeakMap<ExactNumber, DecimalParts>();

/** @internal Keys the method of a made value that multiplies it by a hundred. */
export const TimesHundred: unique symbol = Symbol('ExactNumber.timesHundred');

/** @internal A made value with the member its public type does not declare. */
export interface ScalableExactNumber extends ExactNumber {
  [TimesHundred](): Result<ExactNumber, NumberFailure>;
}

/** @internal Tells whether the SDK made a value. */
export function isExactNumber(value: unknown): value is ExactNumber {
  return typeof value === 'object' && value !== null && ExactNumberValues.has(value as ExactNumber);
}
