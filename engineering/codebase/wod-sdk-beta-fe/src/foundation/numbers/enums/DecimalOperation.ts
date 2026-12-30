/** Defines an exact decimal operation. */
export const DecimalOperation = {
  /** Refers to a sum. */
  Add: 'add',
  /** Refers to a difference. */
  Subtract: 'subtract',
  /** Refers to a product. */
  Multiply: 'multiply',
  /** Refers to a rounded quotient. */
  Divide: 'divide',
  /** Refers to rounding to a number of decimal places. */
  Round: 'round',
  /** Refers to a truncating remainder. */
  Modulo: 'modulo',
} as const;

export type DecimalOperation = (typeof DecimalOperation)[keyof typeof DecimalOperation];
