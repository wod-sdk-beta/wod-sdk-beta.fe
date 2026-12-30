import type { LogRecord } from './LogRecord';
import type { LogSink } from './LogSink';

/** Defines a sink that keeps what it is given. */
export interface MemoryLogSink extends LogSink {
  /** Every record in order, the same array after `reset`. */
  readonly records: ReadonlyArray<LogRecord>;

  /** Empties the capture. */
  reset(): void;
}

/** Creates an in-memory sink, the test double of what an app logs; records are not copied. */
export function memoryLogSink(): MemoryLogSink {
  const records: Array<LogRecord> = [];

  return {
    name: 'memory',

    get records() {
      return records;
    },

    write: (record) => {
      records.push(record);
    },

    reset: () => {
      records.length = 0;
    },
  };
}
