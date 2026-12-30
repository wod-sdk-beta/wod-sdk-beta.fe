/** The longest `setTimeout` delay a runtime keeps, 2^31 - 1 ms; a longer one fires at once. */
export const MaxTimerMs = 2 ** 31 - 1;

/** Waits `ms`, at most {@link MaxTimerMs}; an abort resolves it early and never rejects. */
export function sleep(ms: number, signal?: AbortSignal | null): Promise<void> {
  return new Promise<void>((resolve) => {
    if (signal?.aborted) {
      resolve();
      return;
    }
    const finish = (): void => {
      clearTimeout(timer);
      signal?.removeEventListener('abort', finish);
      resolve();
    };
    const timer = setTimeout(finish, Math.min(ms, MaxTimerMs));
    signal?.addEventListener('abort', finish, { once: true });
  });
}
