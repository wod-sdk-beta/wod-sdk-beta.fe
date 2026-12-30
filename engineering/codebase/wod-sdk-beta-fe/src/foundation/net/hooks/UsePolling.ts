import {
  onScopeDispose,
  shallowRef,
  toValue,
  unref,
  watch,
  type MaybeRef,
  type MaybeRefOrGetter,
  type ShallowRef,
} from 'vue';

import { onClientReady } from '../../dom';
import { PollerState, createPoller, type PollFn, type Poller, type PollerOptions } from '../CreatePoller';

/** The live view a scope gets over its poll loop. */
export interface PollingHandle {
  /** The current poller state, updating on every transition. `paused` covers manual, hidden, and offline. */
  readonly state: Readonly<ShallowRef<PollerState>>;

  /** Suspends polling until `resume()`. */
  readonly pause: () => void;

  /** Clears the manual suspension; polling stays suspended if the tab is hidden or the browser offline. */
  readonly resume: () => void;

  /** Stops the loop and detaches its listeners. The scope-disposal cleanup calls it anyway. */
  readonly stop: () => void;
}

/**
 * Runs `fn` on an interval for the scope, suspended while the tab is hidden or the browser offline.
 * @remarks A new `intervalMs` retunes the live poller, keeping a manual `pause` or `stop`.
 * @param fn - The work; a promise is awaited before the next tick.
 * @param options - Read once; callbacks are read per use.
 * @returns The poller state and `pause`, `resume`, `stop`.
 */
export function usePolling(fn: MaybeRef<PollFn>, options: MaybeRefOrGetter<PollerOptions> = {}): PollingHandle {
  const state = shallowRef<PollerState>(PollerState.Idle);

  let poller: Poller | null = null;

  function teardown(): void {
    poller?.stop();
    poller = null;
  }

  function build(): void {
    teardown();

    const current = toValue(options);
    const next = createPoller((signal) => unref(fn)(signal), {
      ...current,
      intervalMs: current.intervalMs,
      onStateChange: (value) => {
        state.value = value;
        toValue(options).onStateChange?.(value);
      },
      onError: (error) => toValue(options).onError?.(error),
    });

    poller = next;
    state.value = next.state;
  }

  onClientReady(build);
  // Non-immediate on purpose: an immediate watcher runs on the server, where `document` and `window` are absent.
  watch(
    () => toValue(options).intervalMs,
    (ms) => {
      if (ms !== undefined) poller?.setInterval(ms);
    },
  );
  onScopeDispose(teardown);

  const pause = (): void => {
    poller?.pause();
  };

  const resume = (): void => {
    poller?.resume();
  };

  const stop = (): void => {
    poller?.stop();
  };

  return { state, pause, resume, stop };
}
