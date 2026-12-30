/** Defines why a share failed. */
export const ShareFailureCode = {
  /** Refers to the user closing the share sheet. */
  Cancelled: 'cancelled',
  /** Refers to a platform with no way to share or copy. */
  Unsupported: 'unsupported',
  /** Refers to a refused clipboard write in the copy fallback. */
  Denied: 'denied',
  /** Refers to any other failure. */
  Failed: 'failed',
} as const;

export type ShareFailureCode = (typeof ShareFailureCode)[keyof typeof ShareFailureCode];
