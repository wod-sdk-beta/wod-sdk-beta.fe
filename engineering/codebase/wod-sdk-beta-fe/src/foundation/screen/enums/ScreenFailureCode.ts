/** Defines why a screen request failed. */
export const ScreenFailureCode = {
  /** Refers to a platform without the API. */
  Unsupported: 'unsupported',
  /** Refers to a refusal by permission or policy. */
  Denied: 'denied',
  /** Refers to a call made without a transient user activation. */
  RequiresGesture: 'requiresGesture',
  /** Refers to any other platform failure. */
  Failed: 'failed',
} as const;

export type ScreenFailureCode = (typeof ScreenFailureCode)[keyof typeof ScreenFailureCode];
