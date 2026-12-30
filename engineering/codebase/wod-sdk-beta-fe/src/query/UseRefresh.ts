import { onScopeDispose, readonly, ref, type Ref } from 'vue';

/** Defines options for `useRefresh`. */
export interface UseRefreshOptions {
  /** The shortest time `isRefreshing` stays true, in ms, so the skeleton swap is always seen. Default `400`. */
  readonly minDurationMs?: number;
}

/** The state `useRefresh` returns. */
export interface UseRefreshReturn {
  /** Runs the refresh; resolves once it settles and the minimum duration has passed. */
  readonly refresh: () => Promise<void>;
  /** True from the click until the refresh settles — drive the region's `SkeletonStateGroup` with it. */
  readonly isRefreshing: Readonly<Ref<boolean>>;
}

/** Tracks a user-requested refresh, shown for at least `minDurationMs` and shared by overlapping clicks. */
export function useRefresh(refetch: () => unknown, { minDurationMs = 400 }: UseRefreshOptions = {}): UseRefreshReturn {
  const isRefreshing = ref(false);
  const delays = new Map<ReturnType<typeof setTimeout>, () => void>();
  let pending = 0;
  let active = true;

  onScopeDispose(() => {
    active = false;
    for (const [timer, resolve] of delays) {
      clearTimeout(timer);
      resolve();
    }
    delays.clear();
  });

  async function refresh(): Promise<void> {
    pending += 1;
    isRefreshing.value = true;
    const delay = new Promise<void>((resolve) => {
      const timer = setTimeout(() => {
        delays.delete(timer);
        resolve();
      }, minDurationMs);
      delays.set(timer, resolve);
    });
    try {
      await Promise.all([
        Promise.resolve()
          .then(refetch)
          .catch(() => undefined),
        delay,
      ]);
    } finally {
      pending -= 1;
      if (active && pending === 0) isRefreshing.value = false;
    }
  }

  return { refresh, isRefreshing: readonly(isRefreshing) };
}
