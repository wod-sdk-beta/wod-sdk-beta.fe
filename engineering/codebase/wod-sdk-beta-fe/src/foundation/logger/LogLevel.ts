/** Defines the severity of a record, `Trace` the finest; `Silent` is the off switch. */
export const LogLevel = {
  /** Refers to per-iteration detail, off in every deployed environment. */
  Trace: 'trace',
  /** Refers to developer detail such as payloads, cache hits and retry decisions. */
  Debug: 'debug',
  /** Refers to lifecycle milestones worth keeping in production. */
  Info: 'info',
  /** Refers to a condition the app recovered from. */
  Warn: 'warn',
  /** Refers to a failure the app could not absorb. */
  Error: 'error',
  /** Refers to the threshold that drops everything; no record has it. */
  Silent: 'silent',
} as const;

export type LogLevel = (typeof LogLevel)[keyof typeof LogLevel];

/** The severity of each level, spaced so a custom one fits between; `Silent` is infinite. */
export const LogLevelSeverity: Readonly<Record<LogLevel, number>> = {
  [LogLevel.Trace]: 10,
  [LogLevel.Debug]: 20,
  [LogLevel.Info]: 30,
  [LogLevel.Warn]: 40,
  [LogLevel.Error]: 50,
  [LogLevel.Silent]: Number.POSITIVE_INFINITY,
};

/** Checks for a known level, so a stray string from an env var cannot mute the logger. */
export function isLogLevel(value: unknown): value is LogLevel {
  return typeof value === 'string' && Object.hasOwn(LogLevelSeverity, value);
}

/** Checks that a level reaches the threshold; `Silent` never does. */
export function isLevelEnabled(level: LogLevel, threshold: LogLevel): boolean {
  if (level === LogLevel.Silent) return false;
  return LogLevelSeverity[level] >= LogLevelSeverity[threshold];
}
