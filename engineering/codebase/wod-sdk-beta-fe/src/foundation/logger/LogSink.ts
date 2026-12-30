import type { LogRecord } from './LogRecord';

/** Defines a destination of records; a throw from it reaches `onError` and never the caller. */
export interface LogSink {
  /** The name an `onError` handler tells sinks apart by. */
  readonly name?: string;

  /** Receives one filtered, redacted record; synchronous, so a batching sink keeps its own queue. */
  write(record: LogRecord): void;
}

/** Defines what `onError` is told when a sink's `write` throws. */
export interface LogSinkErrorContext {
  /** The sink that threw. */
  readonly sink: LogSink;

  /** The record being written when it threw. */
  readonly record: LogRecord;
}

/** Defines the handler of a sink failure, which never reaches the caller of the logger. */
export type LogErrorHandler = (error: unknown, context: LogSinkErrorContext) => void;
