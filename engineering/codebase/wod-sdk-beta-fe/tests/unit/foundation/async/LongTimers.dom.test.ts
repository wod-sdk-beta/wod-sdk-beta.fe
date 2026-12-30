import { effectScope, nextTick, ref, watch, type EffectScope } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { debounceAsync, throttleAsync, useDebouncedValue, withTimeout } from '@src/foundation/async';
import { MaxTimerMs } from '@src/foundation/async/Sleep';
import { useClipboard } from '@src/foundation/clipboard';
import { createPoller, createReconnectScheduler, waitForOnline, type PollerOptions } from '@src/foundation/net';
import { useTypeahead } from '@src/foundation/selection';
import { useAutosave } from '@src/foundation/storage';
import { LatestRevisionQueue } from '@src/foundation/sync';

/** Past the longest delay a runtime keeps, which an uncapped timer runs at once. */
const TooLongMs = MaxTimerMs * 2;

/** Stops what a case left running or listening. */
type Stop = () => void;

let scope: EffectScope;
let stop: Stop | void;

/** Starts a poller and returns what stops it, its page and network listeners included. */
function poll(run: () => void, options: PollerOptions): Stop {
  const poller = createPoller(run, options);
  return () => poller.stop();
}

beforeEach(() => {
  vi.useFakeTimers();
  scope = effectScope();
});

/* The files of the dom project share one window, so no poller, scope or wait outlives its case. */
afterEach(() => {
  stop?.();
  scope.stop();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/** Each case arms one timer that calls `fired`, and returns what stops it where the scope does not. */
const Cases: ReadonlyArray<readonly [string, (fired: () => void) => Stop | void | Promise<void>]> = [
  ['withTimeout', (fired) => void withTimeout(new Promise(() => undefined), TooLongMs).catch(fired)],
  ['debounceAsync', (fired) => void debounceAsync(fired, TooLongMs)()],
  [
    'the window of throttleAsync',
    async (fired) => {
      const run = throttleAsync(vi.fn().mockReturnValueOnce(undefined).mockImplementation(fired), TooLongMs);
      void run();
      await vi.advanceTimersByTimeAsync(10);
      void run();
    },
  ],
  [
    'useDebouncedValue',
    async (fired) => {
      const source = ref(1);
      const settled = scope.run(() => useDebouncedValue(source, TooLongMs))!;
      watch(settled, fired);
      source.value = 2;
      await nextTick();
    },
  ],
  ['the interval of createPoller', (fired) => poll(fired, { intervalMs: TooLongMs })],
  ['an endless interval of createPoller', (fired) => poll(fired, { intervalMs: Infinity })],
  ['an interval of createPoller that is no number', (fired) => poll(fired, { intervalMs: Number.NaN })],
  [
    'the deadline of createPoller',
    (fired) => poll(() => undefined, { intervalMs: 60_000, deadlineMs: TooLongMs, onDeadline: fired }),
  ],
  [
    'createReconnectScheduler',
    (fired) => {
      const scheduler = createReconnectScheduler({
        retry: { maxRetries: 1, backoff: 'linear', baseDelayMs: TooLongMs, maxDelayMs: TooLongMs, jitter: 'none' },
      });
      scheduler.schedule(fired);
      return () => scheduler.cancel();
    },
  ],
  [
    'waitForOnline',
    (fired) => {
      vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
      const wait = new AbortController();
      void waitForOnline({ timeoutMs: TooLongMs, signal: wait.signal }).then(fired);
      return () => wait.abort();
    },
  ],
  [
    'the write of LatestRevisionQueue',
    (fired) => {
      const queue = new LatestRevisionQueue({
        initialRevision: 1,
        timeoutMs: TooLongMs,
        write: (_snapshot, signal) =>
          new Promise<{ revision: number }>(() => signal.addEventListener('abort', fired, { once: true })),
        onStatus: () => undefined,
      });
      queue.push({ revision: 1 });
      return () => queue.stop();
    },
  ],
  [
    'useAutosave',
    (fired) => {
      const draft = ref('a');
      scope.run(() => useAutosave(draft, fired, { delayMs: TooLongMs }));
      draft.value = 'b';
    },
  ],
  [
    'the flag of useClipboard',
    async (fired) => {
      vi.stubGlobal('navigator', { clipboard: { writeText: () => Promise.resolve() } });
      const clipboard = scope.run(() => useClipboard({ resetAfterMs: TooLongMs }))!;
      await clipboard.copy('text');
      expect(clipboard.isCopied.value).toBe(true);
      watch(clipboard.isCopied, fired);
    },
  ],
  [
    'the buffer of useTypeahead',
    async (fired) => {
      const matched: Array<string> = [];
      const typeahead = scope.run(() =>
        useTypeahead({
          items: ['ab', 'bb'],
          getLabel: (item) => item,
          onMatch: (item) => matched.push(item),
          resetAfterMs: TooLongMs,
        }),
      )!;
      typeahead.onKeydown(new KeyboardEvent('keydown', { key: 'a' }));
      await vi.advanceTimersByTimeAsync(10);
      typeahead.onKeydown(new KeyboardEvent('keydown', { key: 'b' }));
      if (matched.join() !== 'ab,ab') fired();
    },
  ],
];

describe('a delay longer than the 24.8 days a timer keeps', () => {
  it.each(Cases)('%s waits instead of firing at once', async (_name, arm) => {
    const fired = vi.fn();
    stop = await arm(fired);
    await vi.advanceTimersByTimeAsync(1_000);
    expect(fired).not.toHaveBeenCalled();
  });
});
