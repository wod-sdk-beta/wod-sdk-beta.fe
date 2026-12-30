/** Defines how a currency is named. */
export const CurrencyDisplay = {
  /** Refers to the symbol of the locale. */
  Symbol: 'symbol',
  /** Refers to the ISO 4217 code. */
  Code: 'code',
  /** Refers to the shortest symbol. */
  NarrowSymbol: 'narrowSymbol',
} as const;

export type CurrencyDisplay = (typeof CurrencyDisplay)[keyof typeof CurrencyDisplay];
