import { MaxTimerMs } from '../async/Sleep';
import { readOnlineStatus, subscribeOnline } from '../device/OnlineStatus';

/** Configures a {@link waitForOnline} call. Every member is optional. */
export interface WaitForOnlineOptions {
  /** Max wait (ms) before resolving `false`. Omit, or pass a non-positive value, to wait indefinitely. */
  readonly timeoutMs?: number;

  /** Abandons the wait early, resolving `false` — an abort is a "stop waiting" verdict here, never a rejection. */
  readonly signal?: AbortSignal;
}

/**
 * Waits until the browser reports a link; resolves `false` on timeout or abort, never rejects.
 *
 * @param options The deadline and the cancellation signal.
 * @remarks A `true` says a link exists, not that the server is reachable.
 */
export function waitForOnline(options: WaitForOnlineOptions = {}): Promise<boolean> {
  const { timeoutMs, signal } = options;

  if (readOnlineStatus()) return Promise.resolve(true);
  if (signal?.aborted === true) return Promise.resolve(false);
  // Nothing to listen on, so an indefinite wait could never be satisfied.
  if (typeof window === 'undefined') return Promise.resolve(readOnlineStatus());

  return new Promise<boolean>((resolve) => {
    let settled = false;
    let unsubscribe: (() => void) | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let onAbort: (() => void) | undefined;

    /** The one teardown of every exit path: the timer and both listeners. */
    const cleanup = (): void => {
      if (timer !== undefined) {
        clearTimeout(timer);
        timer = undefined;
      }
      unsubscribe?.();
      unsubscribe = undefined;
      if (signal !== undefined && onAbort !== undefined) {
        signal.removeEventListener('abort', onAbort);
        onAbort = undefined;
      }
    };

    /** Settles once: three racing sources can all fire in the same tick. */
    const finish = (online: boolean): void => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(online);
    };

    unsubscribe = subscribeOnline((online) => {
      if (online) finish(true);
    });

    if (timeoutMs !== undefined && timeoutMs > 0 && Number.isFinite(timeoutMs)) {
      timer = setTimeout(
        () => {
          timer = undefined;
          finish(false);
        },
        Math.min(timeoutMs, MaxTimerMs),
      );
    }

    if (signal !== undefined) {
      const listener = (): void => finish(false);
      onAbort = listener;
      signal.addEventListener('abort', listener, { once: true });
    }
  });
}
