import { DomExceptionName } from '../dom/enums/DomExceptionName';

/** Defines one captured lifetime, checked before an asynchronous side effect. */
export interface RequestSnapshot {
  /** The number of this lifetime. */
  readonly revision: number;
  /** Aborted when the lifetime ends. */
  readonly signal: AbortSignal;
  /** Whether the lifetime is still the current one. */
  readonly isCurrent: () => boolean;
}

/** Defines an owned lifetime that transport, authentication and server state share. */
export interface RequestScope {
  /** Captures the current lifetime. */
  readonly capture: () => RequestSnapshot;
  /** Cancels the current lifetime's work and opens the next. */
  readonly invalidate: () => void;
  /** Ends the scope for good. */
  readonly dispose: () => void;
  /** Calls `listener` on each invalidation; returns the unsubscribe. */
  readonly subscribe: (listener: () => void) => () => void;
}

/** Creates an isolated lifetime. */
export function createRequestScope(): RequestScope {
  let revision = 0;
  let disposed = false;
  let controller = new AbortController();
  const listeners = new Set<() => void>();
  const invalidate = (): void => {
    const previous = controller;
    revision += 1;
    controller = new AbortController();
    if (disposed) controller.abort();
    previous.abort();
    const failures: Array<unknown> = [];
    for (const listener of [...listeners]) {
      try {
        listener();
      } catch (error) {
        failures.push(error);
      }
    }
    if (failures.length) throw new AggregateError(failures, 'A request-scope cleanup failed.');
  };
  return {
    capture: () => {
      const captured = revision;
      return { revision: captured, signal: controller.signal, isCurrent: () => !disposed && captured === revision };
    },
    invalidate: () => {
      if (!disposed) invalidate();
    },
    dispose: () => {
      if (disposed) return;
      disposed = true;
      try {
        invalidate();
      } finally {
        listeners.clear();
      }
    },
    subscribe: (listener) => {
      if (disposed) {
        listener();
        return () => {};
      }
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

/** Settles as soon as the signal aborts, even when `work` ignores it. */
export function awaitRequest<T>(work: () => T | PromiseLike<T>, signal?: AbortSignal | null): Promise<T> {
  if (signal?.aborted) return Promise.reject(signal.reason ?? new DOMException('Cancelled', DomExceptionName.Abort));
  return new Promise<T>((resolve, reject) => {
    const abort = (): void => reject(signal?.reason ?? new DOMException('Cancelled', DomExceptionName.Abort));
    signal?.addEventListener('abort', abort, { once: true });
    Promise.resolve()
      .then(() => {
        if (signal?.aborted) throw signal.reason ?? new DOMException('Cancelled', DomExceptionName.Abort);
        return work();
      })
      .then(resolve, reject)
      .finally(() => signal?.removeEventListener('abort', abort));
  });
}
