import type { JsonFailureCode } from '../JsonFailureCode';
/** Defines a codec failure; the message never echoes the input. */
export interface JsonFailure {
  readonly code: JsonFailureCode;
  readonly message: string;
}
