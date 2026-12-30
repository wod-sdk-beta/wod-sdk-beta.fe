/** The work budgets; no backend scalar range and no limit on a parsed exponent. */
export const NumberLimits = Object.freeze({
  /** The longest token, without its leading minus, so negation keeps a parsed value valid. */
  maxTokenCharacters: 16_384,
  /** The widest working interval and combined coefficient of one operation. */
  maxArithmeticPlaces: 32_768,
  /** The largest precision a division or rounding takes. */
  maxDecimalPlaces: 4_096,
});
