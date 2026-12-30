// Turns an `AbortSignal` into a rejection; the work keeps running unless it honours the signal.

/** The cancellation error of this slice, named so `isAbortError` recognizes it. */
export class AbortError extends Error {
  /** Creates a cancellation error; pass `cause` to preserve the signal's abort reason. */
  constructor(message = 'The operation was aborted.', options?: ErrorOptions) {
    super(message, options);
    this.name = 'AbortError';
  }
}

/** Builds the {@link AbortError} of a fired signal, keeping `signal.reason` as `cause`. */
export function abortErrorFor(signal: AbortSignal): AbortError {
  const reason: unknown = signal.reason;
  return reason === undefined ? new AbortError() : new AbortError(undefined, { cause: reason });
}

/** Races a promise against a signal, rejecting with {@link AbortError} when it fires; the promise keeps running. */
export function abortable<T>(promise: PromiseLike<T>, signal?: AbortSignal): Promise<T> {
  if (signal === undefined) return Promise.resolve(promise);
  if (signal.aborted) {
    void Promise.resolve(promise).catch(() => undefined);
    return Promise.reject(abortErrorFor(signal));
  }

  return new Promise<T>((resolve, reject) => {
    const onAbort = (): void => {
      reject(abortErrorFor(signal));
    };
    signal.addEventListener('abort', onAbort, { once: true });

    // Both paths detach the listener, so a promise that resolves leaves none behind.
    void Promise.resolve(promise).then(
      (value) => {
        signal.removeEventListener('abort', onAbort);
        resolve(value);
      },
      (error: unknown) => {
        signal.removeEventListener('abort', onAbort);
        reject(error);
      },
    );
  });
}

/**
 * Runs `fn` with the signal and rejects with {@link AbortError} when it fires first.
 * @remarks `fn` is never called for an already aborted signal, and its synchronous throw rejects.
 */
export function withAbort<T>(signal: AbortSignal, fn: (signal: AbortSignal) => PromiseLike<T> | T): Promise<T> {
  if (signal.aborted) return Promise.reject(abortErrorFor(signal));

  let started: PromiseLike<T> | T;
  try {
    started = fn(signal);
  } catch (error) {
    return Promise.reject(error);
  }
  return abortable(Promise.resolve(started), signal);
}
