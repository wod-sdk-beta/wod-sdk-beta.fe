/** Defines the font weight of a heading or a text. */
export const FontWeight = {
  /** Refers to normal weight. */
  Normal: 'normal',
  /** Refers to medium weight. */
  Medium: 'medium',
  /** Refers to semibold weight. */
  Semibold: 'semibold',
  /** Refers to bold weight. */
  Bold: 'bold',
} as const;

export type FontWeight = (typeof FontWeight)[keyof typeof FontWeight];
