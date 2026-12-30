import type { SerializedError } from '../errors';
import type { LogLevel } from './LogLevel';

/** Defines the structured fields of a record. */
export type LogContext = Record<string, unknown>;

/** Defines one log entry, shared by every sink and so read-only. */
export interface LogRecord {
  /** The severity, never `Silent`. */
  readonly level: LogLevel;

  /** The message as the caller passed it. */
  readonly message: string;

  /** When the call was made (epoch ms). */
  readonly timestamp: number;

  /** The merged and redacted fields, empty when there were none. */
  readonly context: LogContext;

  /** The serialized failure, JSON-safe and depth-capped, when one was logged. */
  readonly error?: SerializedError;
}
