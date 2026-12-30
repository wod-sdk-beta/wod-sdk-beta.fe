/** Defines the size scale shared by inputs, buttons, surfaces. */
export const Size = {
  /** Refers to the extra-small step. */
  Xs: 'xs',
  /** Refers to the small step. */
  Sm: 'sm',
  /** Refers to the medium (default) step. */
  Md: 'md',
  /** Refers to the large step. */
  Lg: 'lg',
  /** Refers to the extra-large step. */
  Xl: 'xl',
} as const;

export type Size = (typeof Size)[keyof typeof Size];

/** Defines the three sizes of a standalone control. */
export type ControlSize = Extract<Size, typeof Size.Sm | typeof Size.Md | typeof Size.Lg>;

/** Defines the three sizes of a small inline mark. */
export type CompactSize = Extract<Size, typeof Size.Xs | typeof Size.Sm | typeof Size.Md>;
