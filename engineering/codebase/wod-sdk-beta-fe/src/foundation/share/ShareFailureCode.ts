/** Closed failure vocabulary for ShareFailure. */
export const ShareFailureCode = {
  Cancelled: 'cancelled',
  Unsupported: 'unsupported',
  Failed: 'failed',
} as const;

export type ShareFailureCode = (typeof ShareFailureCode)[keyof typeof ShareFailureCode];
