import type { NumberFailureCode } from '../enums/NumberFailureCode';
/** Defines a failed decimal operation; the message never echoes the input. */
export interface NumberFailure {
  readonly code: NumberFailureCode;
  readonly message: string;
}
