import { LogLevel } from './LogLevel';
import type { LogRecord } from './LogRecord';
import type { LogSink } from './LogSink';

/** Defines the options of {@link consoleLogSink}. */
export interface ConsoleLogSinkOptions {
  /** The tag before every message, `'[log]'` by default; `''` writes none. */
  readonly prefix?: string;
}

/** Returns the console method of a level, none for `Silent`; `console.trace` also prints a stack. */
function resolveMethod(level: LogLevel): ((...args: Array<unknown>) => void) | undefined {
  switch (level) {
    case LogLevel.Trace:
      return console.trace;
    case LogLevel.Debug:
      return console.debug;
    case LogLevel.Info:
      return console.info;
    case LogLevel.Warn:
      return console.warn;
    case LogLevel.Error:
      return console.error;
    case LogLevel.Silent:
      return undefined;
  }
}

/**
 * Creates a sink that writes each record to its level's `console` method, so devtools can filter by level.
 *
 * @remarks `console` is read on each write; context and error go as separate, inspectable arguments.
 */
export function consoleLogSink(options: ConsoleLogSinkOptions = {}): LogSink {
  const prefix = options.prefix ?? '[log]';

  return {
    name: 'console',
    write: (record: LogRecord): void => {
      const method = resolveMethod(record.level) ?? console.log;
      const args: Array<unknown> = [];
      if (Object.keys(record.context).length > 0) args.push(record.context);
      if (record.error !== undefined) args.push(record.error);

      method.call(console, prefix === '' ? record.message : `${prefix} ${record.message}`, ...args);
    },
  };
}
