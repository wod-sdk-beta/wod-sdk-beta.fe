/** One signal that follows several, and the release of its listeners. */
export interface CombinedSignal {
  readonly signal: AbortSignal;
  readonly dispose: () => void;
}

/** Combines signals into one that aborts with the first reason; `AbortSignal.any` needs Safari 17.4. */
export function combineSignals(...signals: Array<AbortSignal | null | undefined>): CombinedSignal {
  const controller = new AbortController();
  const cleanups: Array<() => void> = [];
  const dispose = (): void => {
    for (const cleanup of cleanups.splice(0)) cleanup();
  };
  for (const signal of signals) {
    if (!signal) continue;
    if (signal.aborted) {
      controller.abort(signal.reason);
      break;
    }
    const abort = (): void => {
      controller.abort(signal.reason);
      dispose();
    };
    signal.addEventListener('abort', abort, { once: true });
    cleanups.push(() => signal.removeEventListener('abort', abort));
  }
  if (controller.signal.aborted) dispose();
  return { signal: controller.signal, dispose };
}
