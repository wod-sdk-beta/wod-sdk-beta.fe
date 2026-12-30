/** Defines the `name` a browser gives a rejection or an abort reason. */
export const DomExceptionName = {
  /** Refers to an operation the caller or the platform aborted. */
  Abort: 'AbortError',
  /** Refers to a permission or user-gesture refusal. */
  NotAllowed: 'NotAllowedError',
  /** Refers to an operation or option the platform does not support. */
  NotSupported: 'NotSupportedError',
  /** Refers to an operation the security policy or context blocks. */
  Security: 'SecurityError',
  /** Refers to an operation that ran out of time. */
  Timeout: 'TimeoutError',
} as const;

export type DomExceptionName = (typeof DomExceptionName)[keyof typeof DomExceptionName];
