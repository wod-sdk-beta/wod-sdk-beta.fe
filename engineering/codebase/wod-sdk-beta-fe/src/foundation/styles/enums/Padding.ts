/** Defines the interior-padding scale. */
export const Padding = {
  /** Refers to no interior padding. */
  None: 'none',
  /** Refers to extra-small padding. */
  Xs: 'xs',
  /** Refers to small padding. */
  Sm: 'sm',
  /** Refers to medium padding. */
  Md: 'md',
  /** Refers to large padding. */
  Lg: 'lg',
  /** Refers to extra-large padding. */
  Xl: 'xl',
  /** Refers to 2x extra-large padding. */
  Xxl: '2xl',
} as const;

export type Padding = (typeof Padding)[keyof typeof Padding];
