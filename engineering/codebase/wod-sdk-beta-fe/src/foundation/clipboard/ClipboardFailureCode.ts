/** Defines why a clipboard operation failed. */
export const ClipboardFailureCode = {
  /** Refers to a refusal by permission, user or context. */
  Denied: 'denied',
  /** Refers to a platform without the needed API. */
  Unsupported: 'unsupported',
  /** Refers to any other failure. */
  Failed: 'failed',
} as const;

export type ClipboardFailureCode = (typeof ClipboardFailureCode)[keyof typeof ClipboardFailureCode];
