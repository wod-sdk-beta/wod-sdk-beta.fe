/** Defines when a number shows its sign. */
export const SignDisplay = {
  /** Refers to a sign on negative numbers only. */
  Auto: 'auto',
  /** Refers to a sign every time. */
  Always: 'always',
  /** Refers to a sign on every number but zero. */
  ExceptZero: 'exceptZero',
  /** Refers to no sign. */
  Never: 'never',
} as const;

export type SignDisplay = (typeof SignDisplay)[keyof typeof SignDisplay];
