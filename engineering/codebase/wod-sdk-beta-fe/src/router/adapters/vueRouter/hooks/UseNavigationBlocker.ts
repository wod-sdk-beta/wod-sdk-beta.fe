import { onScopeDispose, shallowRef, toValue, watch, type MaybeRefOrGetter } from 'vue';
import { useRouter, type RouteLocationNormalized } from 'vue-router';

/** The copy surfaced to the native unload prompt; browsers show their own generic message instead. */
const UnsavedChangesMessage = 'You have unsaved changes that may be lost.';

/** Defines the blocker's phase — react-router's `Blocker.state` vocabulary, kept verbatim. */
export const BlockerState = {
  /** Refers to no navigation being held. */
  Unblocked: 'unblocked',
  /** Refers to a navigation held pending a decision — render the confirm dialog. */
  Blocked: 'blocked',
  /** Refers to a released navigation still on its way. */
  Proceeding: 'proceeding',
} as const;

export type BlockerState = (typeof BlockerState)[keyof typeof BlockerState];

/** Defines the blocker a confirm dialog drives; read its getters rather than destructuring. */
export interface NavigationBlocker {
  /** The current phase. */
  readonly state: BlockerState;

  /** The held navigation's target, or `null` when nothing is held. */
  readonly location: RouteLocationNormalized | null;

  /** Releases the held navigation — runs it without re-blocking. */
  readonly proceed: () => void;

  /** Discards the held navigation and returns to `unblocked`. */
  readonly reset: () => void;
}

/** Warns the browser before a full-page unload/tab-close by returning a truthy string. */
function handleBeforeUnload(event: BeforeUnloadEvent): string {
  event.preventDefault();
  event.returnValue = UnsavedChangesMessage; // legacy browsers read the assigned value
  return UnsavedChangesMessage; // older browsers read the returned value
}

/**
 * Blocks in-app navigation and unloads while `shouldBlock`, until `proceed()`.
 * @remarks Stops blocking with the owning effect scope.
 */
export function useNavigationBlocker(shouldBlock: MaybeRefOrGetter<boolean>): NavigationBlocker {
  const router = useRouter();
  const state = shallowRef<BlockerState>(BlockerState.Unblocked);
  const location = shallowRef<RouteLocationNormalized | null>(null);

  // Set while the navigation `proceed()` replays runs, whatever its redirects.
  let isReleased = false;

  const reset = (): void => {
    state.value = BlockerState.Unblocked;
    location.value = null;
  };

  const unregister = router.beforeEach((to) => {
    if (isReleased) return true;
    if (!toValue(shouldBlock)) {
      reset(); // a decision nobody needs to make any more
      return true;
    }

    location.value = to;
    state.value = BlockerState.Blocked;
    return false; // abort — `proceed()` replays it
  });
  onScopeDispose(unregister);

  // Guards `window`, since an immediate watcher also runs on the server.
  watch(
    () => toValue(shouldBlock),
    (block, _previous, onCleanup) => {
      if (typeof window === 'undefined' || !block) return;
      window.addEventListener('beforeunload', handleBeforeUnload);
      onCleanup(() => window.removeEventListener('beforeunload', handleBeforeUnload));
    },
    { immediate: true },
  );

  const proceed = (): void => {
    const target = location.value;
    if (target === null) return;
    isReleased = true;
    state.value = BlockerState.Proceeding;
    // The router reports a navigation that fails through `onError`; either way the next one is held again.
    const settle = (): void => {
      isReleased = false;
      reset();
    };
    router.push(target.fullPath).then(settle, settle);
  };

  return {
    get state() {
      return state.value;
    },
    get location() {
      return location.value;
    },
    proceed,
    reset,
  };
}
