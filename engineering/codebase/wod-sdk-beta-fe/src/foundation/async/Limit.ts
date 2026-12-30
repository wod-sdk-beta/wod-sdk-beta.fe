// Bounded concurrency: tasks start in submission order, at most N at a time.

/** A bounded-concurrency scheduler — hand it tasks, it runs at most N at a time. */
export interface Limiter {
  /** Runs `fn` once a slot frees and settles with its outcome; a synchronous throw rejects. */
  readonly run: <T>(fn: () => PromiseLike<T> | T) => Promise<T>;

  /** How many tasks are running right now — never above the configured concurrency. */
  readonly activeCount: () => number;

  /** How many tasks are queued, waiting for a slot. */
  readonly pendingCount: () => number;

  /** The cap this limiter enforces, after clamping. */
  readonly concurrency: number;
}

/** Creates a {@link Limiter} that runs at most `concurrency` tasks at once, floored and at least 1. */
export function pLimit(concurrency: number): Limiter {
  if (Number.isNaN(concurrency)) throw new RangeError('Concurrency must be a number.');
  const limit = Math.max(1, Math.floor(concurrency));
  const queue: Array<() => void> = [];
  let active = 0;

  /** Starts the next queued task when a slot is free. Called once per completion, and once per submission. */
  function drain(): void {
    if (active >= limit) return;
    const start = queue.shift();
    if (start !== undefined) start();
  }

  function run<T>(fn: () => PromiseLike<T> | T): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      const start = (): void => {
        // Claimed before `fn` runs: an increment made later would let a second task take the slot and breach the cap.
        active += 1;
        void (async (): Promise<void> => {
          try {
            resolve(await fn());
          } catch (error) {
            reject(error);
          } finally {
            active -= 1;
            drain();
          }
        })();
      };

      if (active < limit) start();
      else queue.push(start);
    });
  }

  return {
    run,
    activeCount: () => active,
    pendingCount: () => queue.length,
    concurrency: limit,
  };
}

/**
 * Maps `items` through `fn` with at most `concurrency` in flight, resolving in input order.
 * @remarks Rejects at the first failure while the remaining tasks still run; `sequential` stops instead.
 */
export function mapLimit<TItem, TResult>(
  items: Iterable<TItem>,
  concurrency: number,
  fn: (item: TItem, index: number) => PromiseLike<TResult> | TResult,
): Promise<Array<TResult>> {
  const list = [...items];
  const limiter = pLimit(concurrency);
  // `Promise.all` keeps positional order, so results match `list` whatever order they finish in.
  return Promise.all(list.map((item, index) => limiter.run(() => fn(item, index))));
}
