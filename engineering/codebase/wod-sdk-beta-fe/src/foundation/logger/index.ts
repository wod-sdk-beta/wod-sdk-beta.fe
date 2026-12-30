// Structured logging with redaction, over `foundation/errors` only; see Logger.spec.md.

export { LogLevel, LogLevelSeverity, isLogLevel, isLevelEnabled } from './LogLevel';

export type { LogContext, LogRecord } from './LogRecord';

export type { LogSink, LogSinkErrorContext, LogErrorHandler } from './LogSink';

export { createLogger, DefaultLogLevel, type Logger, type LoggerOptions } from './Logger';

export {
  redactContext,
  DefaultRedactKeys,
  DefaultRedactionMask,
  DefaultMaxRedactDepth,
  CircularMarker,
  UnreadableMarker,
  TruncatedMarker,
} from './Redaction';

export { redactUrl, DefaultRedactUrlParams } from './UrlRedaction';
export { SensitiveNameFragments } from './SensitiveNames';

export { consoleLogSink, type ConsoleLogSinkOptions } from './ConsoleLogSink';
export { memoryLogSink, type MemoryLogSink } from './MemoryLogSink';
