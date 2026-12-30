import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MaxTimerMs, sleep } from '@src/foundation/async/Sleep';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

/** Reports whether a promise has settled, without waiting on it. */
function watch(promise: Promise<void>): () => boolean {
  let settled = false;
  void promise.then(() => (settled = true));
  return () => settled;
}

describe('sleep', () => {
  it('resolves once the delay has passed', async () => {
    const isDone = watch(sleep(100));
    await vi.advanceTimersByTimeAsync(99);
    expect(isDone()).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(isDone()).toBe(true);
  });

  it('caps a delay past the timer limit instead of firing at once', async () => {
    const isDone = watch(sleep(MaxTimerMs * 2));
    await vi.advanceTimersByTimeAsync(MaxTimerMs - 1);
    expect(isDone()).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(isDone()).toBe(true);
  });

  it('resolves on abort and leaves no timer or listener', async () => {
    const controller = new AbortController();
    const remove = vi.spyOn(controller.signal, 'removeEventListener');
    const isDone = watch(sleep(100, controller.signal));
    controller.abort();
    await vi.advanceTimersByTimeAsync(0);
    expect(isDone()).toBe(true);
    expect(vi.getTimerCount()).toBe(0);
    expect(remove).toHaveBeenCalledWith('abort', expect.any(Function));
  });

  it('resolves for a signal that is already aborted, without a timer', async () => {
    const controller = new AbortController();
    controller.abort();
    await sleep(100, controller.signal);
    expect(vi.getTimerCount()).toBe(0);
  });
});
