// No method here throws: it is called from `catch` blocks, where a second error would hide the first.

import { isErrorLike, serializeError } from '../errors';
import { isLevelEnabled, isLogLevel, LogLevel } from './LogLevel';
import type { LogContext, LogRecord } from './LogRecord';
import type { LogErrorHandler, LogSink } from './LogSink';
import { DefaultRedactionMask, DefaultRedactKeys, isPlainObject, redactContext } from './Redaction';

/** The level of a logger whose options name none. */
export const DefaultLogLevel: LogLevel = LogLevel.Info;

/** Defines the options of {@link createLogger}. */
export interface LoggerOptions {
  /** The starting threshold, {@link DefaultLogLevel} by default. */
  readonly level?: LogLevel;

  /** The sinks, copied on construction; with none every call does nothing. */
  readonly sinks?: ReadonlyArray<LogSink>;

  /** The fields of every record, such as service name and release. */
  readonly context?: LogContext;

  /** The key fragments masked at any depth, {@link DefaultRedactKeys} by default. */
  readonly redactKeys?: ReadonlyArray<string>;

  /** The text over a redacted value, {@link DefaultRedactionMask} by default. */
  readonly redactionMask?: string;

  /** Receives every sink failure; without it they are swallowed. */
  readonly onError?: LogErrorHandler;

  /** The clock of record timestamps, `Date.now` by default. */
  readonly now?: () => number;
}

/** Defines a logger; no method throws. */
export interface Logger {
  /** Logs at `trace`. */
  trace(message: string, context?: LogContext): void;

  /** Logs at `debug`. */
  debug(message: string, context?: LogContext): void;

  /** Logs at `info`. */
  info(message: string, context?: LogContext): void;

  /** Logs at `warn`. */
  warn(message: string, context?: LogContext): void;

  /** Logs at `error` with fields only. */
  error(message: string, context?: LogContext): void;

  /** Logs at `error` with a caught value; `undefined` in its place logs a context with `message`. */
  error(message: string, error: unknown, context?: LogContext): void;

  /** Returns a logger whose records add `context`, the child's keys winning; all else is shared. */
  child(context: LogContext): Logger;

  /** Moves the threshold of the whole tree; an unknown value is ignored. */
  setLevel(level: LogLevel): void;

  /** Returns the current threshold. */
  getLevel(): LogLevel;

  /** Checks whether a level would be logged, ahead of building a costly context. */
  isEnabled(level: LogLevel): boolean;
}

/** Holds what a logger tree shares; only `level` changes. */
interface LoggerCore {
  /** The sinks every record in the tree fans out to. */
  readonly sinks: ReadonlyArray<LogSink>;

  /** The keys redacted from every context in the tree. */
  readonly redactKeys: ReadonlyArray<string>;

  /** The mask written over a redacted value. */
  readonly mask: string;

  /** The sink-failure handler, when the app supplied one. */
  readonly onError: LogErrorHandler | undefined;

  /** The clock every record is stamped from. */
  readonly now: () => number;

  /** The threshold of the root and every child. */
  level: LogLevel;
}

/** Copies a context object; one with a throwing getter copies as empty. */
function copyContext(context: LogContext | undefined): LogContext {
  if (context === undefined) return {};
  try {
    return { ...context };
  } catch {
    return {};
  }
}

/** Builds the root or a child over a shared core and a safe context. */
function createLoggerFrom(core: LoggerCore, context: LogContext): Logger {
  /** Passes a sink failure to `onError`, swallowing what the handler throws. */
  const report = (error: unknown, sink: LogSink, record: LogRecord): void => {
    if (!core.onError) return;
    try {
      core.onError(error, { sink, record });
    } catch {
      // A throw from the handler must not reach the caller either.
    }
  };

  /** Builds one record and hands it to every sink; `failure` is boxed so `undefined` can be logged. */
  const emit = (
    level: LogLevel,
    message: string,
    callContext?: LogContext,
    failure?: { readonly value: unknown },
  ): void => {
    try {
      if (!isLevelEnabled(level, core.level)) return;

      let merged: LogContext = context;
      if (callContext !== undefined) {
        try {
          merged = { ...context, ...callContext };
        } catch {
          // A context that cannot be read costs its own fields, never the line.
          merged = context;
        }
      }

      const record: LogRecord = {
        level,
        message,
        timestamp: core.now(),
        context: redactContext(merged, core.redactKeys, core.mask),
        ...(failure ? { error: serializeError(failure.value) } : {}),
      };

      for (const sink of core.sinks) {
        try {
          sink.write(record);
        } catch (sinkFailure) {
          report(sinkFailure, sink, record);
        }
      }
    } catch {
      // Nothing can receive a failure of the emit path, so it is dropped.
    }
  };

  return {
    trace: (message: string, callContext?: LogContext): void => emit(LogLevel.Trace, message, callContext),

    debug: (message: string, callContext?: LogContext): void => emit(LogLevel.Debug, message, callContext),

    info: (message: string, callContext?: LogContext): void => emit(LogLevel.Info, message, callContext),

    warn: (message: string, callContext?: LogContext): void => emit(LogLevel.Warn, message, callContext),

    error: (message: string, second?: unknown, third?: LogContext): void => {
      // With nothing second, the third argument is the context.
      if (second === undefined) {
        emit(LogLevel.Error, message, third);
        return;
      }
      // A plain object that is not error-like is the context; anything else is the caught value.
      if (isPlainObject(second) && !isErrorLike(second)) {
        emit(LogLevel.Error, message, second);
        return;
      }
      emit(LogLevel.Error, message, third, { value: second });
    },

    child: (childContext: LogContext): Logger => createLoggerFrom(core, { ...context, ...copyContext(childContext) }),

    setLevel: (level: LogLevel): void => {
      if (isLogLevel(level)) core.level = level;
    },

    getLevel: (): LogLevel => core.level,

    isEnabled: (level: LogLevel): boolean => isLevelEnabled(level, core.level),
  };
}

/**
 * Creates a {@link Logger}; with no sinks every call does nothing, so output is opt-in.
 *
 * @param options The level, sinks, shared context, redaction and clock.
 */
export function createLogger(options: LoggerOptions = {}): Logger {
  const core: LoggerCore = {
    sinks: [...(options.sinks ?? [])],
    redactKeys: [...(options.redactKeys ?? DefaultRedactKeys)],
    mask: options.redactionMask ?? DefaultRedactionMask,
    onError: options.onError,
    now: options.now ?? Date.now,
    level: isLogLevel(options.level) ? options.level : DefaultLogLevel,
  };

  return createLoggerFrom(core, copyContext(options.context));
}
