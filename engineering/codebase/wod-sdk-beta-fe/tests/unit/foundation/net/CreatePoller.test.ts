import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createPoller, PollerState, type Poller } from '@src/foundation/net';
import { BackoffStrategy, JitterStrategy } from '@src/foundation/resilience';

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

describe('createPoller signal, until, deadline and backoff', () => {
  it('aborts the poll in flight on stop and drops its late answer', async () => {
    let seen!: AbortSignal;
    const until = vi.fn(() => true);
    const poller = createPoller(
      (signal) => {
        seen = signal;
        return new Promise((resolve) => setTimeout(() => resolve('late'), 500));
      },
      { intervalMs: 100, immediate: true, until },
    );
    await vi.advanceTimersByTimeAsync(10);
    expect(seen.aborted).toBe(false);
    poller.stop();
    expect(seen.aborted).toBe(true);
    await vi.advanceTimersByTimeAsync(1_000);
    expect(until).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('aborts on a manual pause only', async () => {
    const signals: Array<AbortSignal> = [];
    const poller = createPoller(
      (signal) => {
        signals.push(signal);
        return new Promise(() => undefined);
      },
      { intervalMs: 100, immediate: true },
    );
    await vi.advanceTimersByTimeAsync(0);
    poller.pause();
    expect(signals[0]!.aborted).toBe(true);
    poller.stop();
  });

  it('stops itself on a final outcome', async () => {
    let n = 0;
    const poller = createPoller(() => ++n, { intervalMs: 100, until: (result) => result === 3 });
    await vi.advanceTimersByTimeAsync(1_000);
    expect(n).toBe(3);
    expect(poller.state).toBe(PollerState.Stopped);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('ends the run at the deadline and reports it once', async () => {
    const onDeadline = vi.fn();
    const fn = vi.fn();
    const poller = createPoller(fn, { intervalMs: 100, deadlineMs: 350, onDeadline });
    await vi.advanceTimersByTimeAsync(2_000);
    expect(onDeadline).toHaveBeenCalledTimes(1);
    expect(fn).toHaveBeenCalledTimes(3);
    expect(poller.state).toBe(PollerState.Stopped);
  });

  it('widens the gap after consecutive failures and restores it after a success', async () => {
    const calls: Array<number> = [];
    let fail = true;
    createPoller(
      () => {
        calls.push(Date.now());
        if (fail) throw new Error('down');
      },
      {
        intervalMs: 100,
        immediate: true,
        backoff: { maxRetries: 9, backoff: BackoffStrategy.Exponential, baseDelayMs: 400, jitter: JitterStrategy.None },
      },
    );
    await vi.advanceTimersByTimeAsync(0);
    await vi.advanceTimersByTimeAsync(400);
    await vi.advanceTimersByTimeAsync(800);
    expect(calls).toHaveLength(3);
    expect(calls[1]! - calls[0]!).toBe(400);
    expect(calls[2]! - calls[1]!).toBe(800);
    fail = false;
    await vi.advanceTimersByTimeAsync(1_600);
    await vi.advanceTimersByTimeAsync(100);
    expect(calls).toHaveLength(5);
    expect(calls[4]! - calls[3]!).toBe(100);
  });

  it('retunes the interval without leaving a pause', async () => {
    const fn = vi.fn();
    const poller = createPoller(fn, { intervalMs: 100, refreshOnResume: false });
    poller.pause();
    poller.setInterval(50);
    await vi.advanceTimersByTimeAsync(500);
    expect(fn).not.toHaveBeenCalled();
    poller.resume();
    await vi.advanceTimersByTimeAsync(60);
    expect(fn).toHaveBeenCalledTimes(1);
    poller.stop();
  });

  it('polls at once on a resume or a restart made while the dropped poll still runs', async () => {
    for (const interrupt of [
      (poller: Poller) => {
        poller.pause();
        poller.resume();
      },
      (poller: Poller) => {
        poller.stop();
        poller.start();
      },
    ]) {
      const fn = vi.fn(() => new Promise((resolve) => setTimeout(resolve, 50)));
      const poller = createPoller(fn, { intervalMs: 10_000, immediate: true });
      await vi.advanceTimersByTimeAsync(10);
      interrupt(poller);
      await vi.advanceTimersByTimeAsync(100);
      expect(fn).toHaveBeenCalledTimes(2);
      poller.stop();
    }
  });

  it('starts a restarted run from the first backoff step', async () => {
    const fn = vi.fn(() => Promise.reject(new Error('down')));
    const poller = createPoller(fn, {
      intervalMs: 10,
      backoff: {
        maxRetries: 9,
        baseDelayMs: 100,
        maxDelayMs: 100_000,
        backoff: BackoffStrategy.Exponential,
        jitter: JitterStrategy.Decorrelated,
      },
    });
    vi.spyOn(Math, 'random').mockReturnValue(0.999);
    await vi.advanceTimersByTimeAsync(5_000);
    poller.stop();
    poller.start();
    fn.mockClear();
    await vi.advanceTimersByTimeAsync(10 + 301);
    expect(fn).toHaveBeenCalledTimes(2);
    poller.stop();
    vi.restoreAllMocks();
  });
});
