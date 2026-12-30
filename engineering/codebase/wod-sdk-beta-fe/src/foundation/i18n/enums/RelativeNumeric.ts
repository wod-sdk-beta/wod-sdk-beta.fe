/** Defines the `numeric` option of relative time. */
export const RelativeNumeric = {
  /** Refers to a number every time, `1 day ago`. */
  Always: 'always',
  /** Refers to a word where the language has one, `yesterday`. */
  Auto: 'auto',
} as const;

export type RelativeNumeric = (typeof RelativeNumeric)[keyof typeof RelativeNumeric];
