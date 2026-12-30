/** Defines the style an exact number is written in. */
export const NumberStyle = {
  /** Refers to a plain number. */
  Decimal: 'decimal',
  /** Refers to money. */
  Currency: 'currency',
  /** Refers to a ratio times a hundred. */
  Percent: 'percent',
} as const;

export type NumberStyle = (typeof NumberStyle)[keyof typeof NumberStyle];
