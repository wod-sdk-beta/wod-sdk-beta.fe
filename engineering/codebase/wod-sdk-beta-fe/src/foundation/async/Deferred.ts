// A promise with its `resolve` and `reject` handed to the caller.

/** A promise whose settlement is controlled from outside its executor. */
export interface Deferred<T> {
  /** The promise handed to waiters. Settles when {@link resolve} or {@link reject} is called. */
  readonly promise: Promise<T>;

  /** Fulfils {@link promise}. A second call (after either settler) is a no-op, per promise semantics. */
  readonly resolve: (value: T | PromiseLike<T>) => void;

  /** Rejects {@link promise}. A second call (after either settler) is a no-op, per promise semantics. */
  readonly reject: (reason?: unknown) => void;
}

/** Creates a {@link Deferred}, a promise settled later from anywhere. */
export function deferred<T>(): Deferred<T> {
  let resolve!: (value: T | PromiseLike<T>) => void;
  let reject!: (reason?: unknown) => void;

  const promise = new Promise<T>((promiseResolve, promiseReject) => {
    resolve = promiseResolve;
    reject = promiseReject;
  });

  return { promise, resolve, reject };
}
