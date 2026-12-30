/** Defines how long a month or weekday name is. */
export const DateNameStyle = {
  /** Refers to the full name, `November`. */
  Long: 'long',
  /** Refers to the abbreviated name, `Nov`. */
  Short: 'short',
  /** Refers to the first letter, `N`. */
  Narrow: 'narrow',
} as const;

export type DateNameStyle = (typeof DateNameStyle)[keyof typeof DateNameStyle];
