/** Defines the corner-radius scale. */
export const Radius = {
  /** Refers to no rounding (square corners). */
  None: 'none',
  /** Refers to a small radius. */
  Sm: 'sm',
  /** Refers to a medium radius. */
  Md: 'md',
  /** Refers to a large radius. */
  Lg: 'lg',
  /** Refers to an extra-large radius. */
  Xl: 'xl',
  /** Refers to a 2x extra-large radius. */
  Xxl: '2xl',
  /** Refers to a fully-rounded (pill) radius. */
  Full: 'full',
} as const;

export type Radius = (typeof Radius)[keyof typeof Radius];
