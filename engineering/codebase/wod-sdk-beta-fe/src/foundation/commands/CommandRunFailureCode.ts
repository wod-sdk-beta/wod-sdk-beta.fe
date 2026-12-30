/** Defines why a command did not complete, for the expected cases. */
export const CommandRunFailureCode = {
  /** Refers to no registered command with that id. */
  NotFound: 'notFound',
  /** Refers to a command that cannot run now. */
  Unavailable: 'unavailable',
  /** Refers to a command that threw or rejected. */
  Failed: 'failed',
} as const;

export type CommandRunFailureCode = (typeof CommandRunFailureCode)[keyof typeof CommandRunFailureCode];
