/** Defines a transport-independent failure category. */
export const AppErrorType = {
  /** Refers to a value that failed validation. */
  Validation: 'validation',
  /** Refers to an operation that cannot run now. */
  Unavailable: 'unavailable',
  /** Refers to a caller who is not signed in. */
  Unauthorized: 'unauthorized',
  /** Refers to a caller without the permission. */
  Forbidden: 'forbidden',
  /** Refers to a missing resource. */
  NotFound: 'notFound',
  /** Refers to a change that conflicts with the current state. */
  Conflict: 'conflict',
  /** Refers to a cancelled operation. */
  Cancelled: 'cancelled',
  /** Refers to a passed deadline. */
  Timeout: 'timeout',
  /** Refers to anything else. */
  Unexpected: 'unexpected',
} as const;

export type AppErrorType = (typeof AppErrorType)[keyof typeof AppErrorType];
