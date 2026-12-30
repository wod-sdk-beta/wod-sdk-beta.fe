import { combineSignals } from '../async/CombineSignals';
import { MaxTimerMs } from '../async/Sleep';
import { toError } from '../errors';
import { runIsolated } from '../state/ListenerSet';

/** Defines what the queue last reported about its writes. */
export const RevisionQueueStatus = {
  /** Refers to a write in flight. */
  Saving: 'saving',
  /** Refers to the latest snapshot acknowledged. */
  Synced: 'synced',
  /** Refers to a failed write that was not a conflict; `retry` sends it again. */
  Offline: 'offline',
  /** Refers to a write the server refused as a revision conflict. */
  Conflict: 'conflict',
} as const;

export type RevisionQueueStatus = (typeof RevisionQueueStatus)[keyof typeof RevisionQueueStatus];

/** Defines a snapshot the queue can write by revision. */
export interface RevisionedSnapshot {
  readonly revision: number;
}

/** Defines how the queue writes and reports. */
export interface LatestRevisionQueueOptions<T extends RevisionedSnapshot> {
  readonly initialRevision: number;
  write(snapshot: T, signal: AbortSignal): Promise<T>;
  onStatus(status: RevisionQueueStatus, detail?: { error?: Error; revision?: number; acknowledged?: T }): void;
  isConflict?(error: unknown): boolean;
  readonly timeoutMs?: number;
}

/** Serializes revisioned writes and collapses queued work to the latest snapshot. */
export class LatestRevisionQueue<T extends RevisionedSnapshot> {
  #desired: T | undefined;
  #revision: number;
  #running = false;
  #failed = false;
  #stopped = false;
  #abort = new AbortController();

  constructor(private readonly options: LatestRevisionQueueOptions<T>) {
    this.#revision = options.initialRevision;
  }

  push(snapshot: T): void {
    this.#desired = snapshot;
    if (!this.#failed) void this.#drain();
  }

  retry(): void {
    this.#failed = false;
    void this.#drain();
  }

  stop(): void {
    this.#stopped = true;
    this.#abort.abort();
  }

  async #drain(): Promise<void> {
    if (this.#running || this.#stopped || !this.#desired) return;
    this.#running = true;
    this.#report(RevisionQueueStatus.Saving);
    let acknowledged: T | undefined;
    let failure: { readonly cause: unknown } | undefined;
    try {
      while (this.#desired && !this.#stopped) {
        const next: T = this.#desired;
        // Built from `combineSignals` and a timer: `AbortSignal.any` and `.timeout` throw on Safari before 17.4.
        const timeout = new AbortController();
        const timer = setTimeout(
          () => timeout.abort(new DOMException('The write timed out.', 'TimeoutError')),
          Math.min(this.options.timeoutMs ?? 15_000, MaxTimerMs),
        );
        const scope = combineSignals(this.#abort.signal, timeout.signal);
        let result: T;
        try {
          result = await this.options.write({ ...next, revision: this.#revision }, scope.signal);
        } finally {
          clearTimeout(timer);
          scope.dispose();
        }
        if (this.#stopped) return;
        this.#revision = result.revision;
        acknowledged = next;
        if (this.#desired === next) this.#desired = undefined;
      }
    } catch (cause) {
      failure = { cause };
    }
    // Free before the report, so a push or a retry made from inside it starts the next write.
    this.#running = false;
    if (this.#stopped) return;
    if (failure === undefined) {
      this.#report(RevisionQueueStatus.Synced, { revision: this.#revision, acknowledged });
      return;
    }
    this.#failed = true;
    const status = this.options.isConflict?.(failure.cause)
      ? RevisionQueueStatus.Conflict
      : RevisionQueueStatus.Offline;
    this.#report(status, { error: toError(failure.cause) });
  }

  /** Reports a status; a listener that throws never stops the queue. */
  #report(...args: Parameters<LatestRevisionQueueOptions<T>['onStatus']>): void {
    runIsolated(() => this.options.onStatus(...args));
  }
}
