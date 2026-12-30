import { inject, provide, shallowRef, type InjectionKey } from 'vue';

/** Defines the progress controls; `isBusy` is a live getter, so never destructure it. */
export interface NavigationProgressState {
  /** The ref-counted busy flag — true while at least one manual span is in flight. */
  readonly isBusy: boolean;

  /** Starts a manual busy span; returns an idempotent function that ends only that span. */
  readonly begin: () => () => void;

  /** Ends one manual busy span — the raw counterpart to `begin`, clamped at zero. */
  readonly end: () => void;

  /** Tracks a promise as a manual busy span — begins now, ends when it settles; resolves with the promise's value. */
  readonly track: <T>(promise: Promise<T>) => Promise<T>;
}

/** The injection key backing `ProgressProvider` — React's `createContext(null)` counterpart. */
export const NavigationProgressKey: InjectionKey<NavigationProgressState> = Symbol('wod.navigation-progress');

/** Creates a progress state that counts manual busy spans, usable without a provider. */
export function createNavigationProgress(): NavigationProgressState {
  const count = shallowRef(0);

  const begin = (): (() => void) => {
    count.value += 1;
    let ended = false;
    return () => {
      if (ended) return;
      ended = true;
      count.value = Math.max(0, count.value - 1);
    };
  };

  const end = (): void => {
    count.value = Math.max(0, count.value - 1);
  };

  const track = <T>(promise: Promise<T>): Promise<T> => {
    const done = begin();
    return promise.finally(done);
  };

  // A getter over the counter, so reads are tracked.
  return {
    get isBusy() {
      return count.value > 0;
    },
    begin,
    end,
    track,
  };
}

/** Provides a navigation-progress state to the current component's subtree; returns the state it provided. */
export function provideNavigationProgress(
  state: NavigationProgressState = createNavigationProgress(),
): NavigationProgressState {
  provide(NavigationProgressKey, state);
  return state;
}

/** @internal Reads the navigation-progress state, or null when used outside a `ProgressProvider`. */
export function useOptionalNavigationProgress(): NavigationProgressState | null {
  return inject(NavigationProgressKey, null);
}

/** Provides access to the navigation-progress controls (begin / end / track) from the nearest `ProgressProvider`. */
export function useNavigationProgress(): NavigationProgressState {
  const state = useOptionalNavigationProgress();
  if (state === null) {
    throw new Error('useNavigationProgress must be used within a <ProgressProvider>.');
  }
  return state;
}
