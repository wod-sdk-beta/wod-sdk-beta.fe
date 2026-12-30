/** Defines how a negative sum is signed. */
export const CurrencySign = {
  /** Refers to a minus sign. */
  Standard: 'standard',
  /** Refers to the accounting form, often parentheses. */
  Accounting: 'accounting',
} as const;

export type CurrencySign = (typeof CurrencySign)[keyof typeof CurrencySign];
