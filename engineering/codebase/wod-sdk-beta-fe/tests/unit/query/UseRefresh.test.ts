import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { effectScope } from 'vue';
import { useRefresh } from '@src/query';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

function track(refetch: () => unknown, minDurationMs?: number) {
  const scope = effectScope();
  const state = scope.run(() => useRefresh(refetch, minDurationMs === undefined ? {} : { minDurationMs }))!;
  return { scope, ...state };
}

describe('useRefresh', () => {
  it('stays refreshing for the minimum duration even when the refetch answers at once', async () => {
    const { refresh, isRefreshing, scope } = track(() => Promise.resolve('fresh'));
    const done = refresh();
    expect(isRefreshing.value).toBe(true);
    await vi.advanceTimersByTimeAsync(399);
    expect(isRefreshing.value).toBe(true);
    await vi.advanceTimersByTimeAsync(1);
    await done;
    expect(isRefreshing.value).toBe(false);
    scope.stop();
  });

  it('waits for a slow refetch past the minimum duration', async () => {
    let finish: () => void = () => undefined;
    const { refresh, isRefreshing, scope } = track(() => new Promise<void>((resolve) => (finish = resolve)), 100);
    const done = refresh();
    await vi.advanceTimersByTimeAsync(500);
    expect(isRefreshing.value).toBe(true);
    finish();
    await done;
    expect(isRefreshing.value).toBe(false);
    scope.stop();
  });

  it('shares one pending state across overlapping clicks and ends after a failure', async () => {
    const { refresh, isRefreshing, scope } = track(() => Promise.reject(new Error('offline')), 100);
    const first = refresh();
    await vi.advanceTimersByTimeAsync(50);
    const second = refresh();
    await vi.advanceTimersByTimeAsync(60);
    await first;
    expect(isRefreshing.value).toBe(true);
    await vi.advanceTimersByTimeAsync(50);
    await second;
    expect(isRefreshing.value).toBe(false);
    scope.stop();
  });

  it('settles without updating once its scope is disposed', async () => {
    const { refresh, isRefreshing, scope } = track(() => Promise.resolve(), 1000);
    const done = refresh();
    scope.stop();
    await done;
    expect(isRefreshing.value).toBe(true);
    expect(vi.getTimerCount()).toBe(0);
  });
});
