/** Defines why a position request failed. */
export const PositionFailureCode = {
  /** Refers to a refusal by the user or a policy. */
  Denied: 'denied',
  /** Refers to no fix being available. */
  Unavailable: 'unavailable',
  /** Refers to a fix that did not arrive in time. */
  Timeout: 'timeout',
  /** Refers to a platform without the API. */
  Unsupported: 'unsupported',
  /** Refers to any other failure. */
  Failed: 'failed',
} as const;

export type PositionFailureCode = (typeof PositionFailureCode)[keyof typeof PositionFailureCode];
