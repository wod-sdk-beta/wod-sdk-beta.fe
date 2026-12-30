/** Defines why an exact decimal operation failed. */
export const NumberFailureCode = {
  /** Refers to text that is not one JSON numeric token. */
  InvalidSyntax: 'invalidSyntax',
  /** Refers to a number past a token or work budget. */
  ResourceLimit: 'resourceLimit',
  /** Refers to a zero divisor. */
  DivisionByZero: 'divisionByZero',
  /** Refers to a missing or unsupported precision or rounding mode. */
  InvalidRounding: 'invalidRounding',
  /** Refers to a fraction asked for as an integer. */
  NonInteger: 'nonInteger',
  /** Refers to a value a native number cannot hold. */
  UnsafeConversion: 'unsafeConversion',
} as const;

export type NumberFailureCode = (typeof NumberFailureCode)[keyof typeof NumberFailureCode];
