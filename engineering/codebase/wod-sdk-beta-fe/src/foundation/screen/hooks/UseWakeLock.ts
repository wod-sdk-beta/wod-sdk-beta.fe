import { onScopeDispose, shallowRef, toValue, watch, type MaybeRefOrGetter, type ShallowRef } from 'vue';

import { onClientReady } from '../../dom';

import { holdWakeLock, IdleWakeLockState } from '../WakeLock';
import type { WakeLockHold, WakeLockKind, WakeLockState } from '../WakeLock';

/**
 * Holds a screen wake lock while `active` is true, taking it again after each return to the page.
 *
 * @param active Whether the lock should be held.
 * @param type The kind of lock; a change requests it again.
 */
export function useWakeLock(
  active: MaybeRefOrGetter<boolean>,
  type?: MaybeRefOrGetter<WakeLockKind | undefined>,
): Readonly<ShallowRef<WakeLockState>> {
  const state = shallowRef<WakeLockState>(IdleWakeLockState);

  let hold: WakeLockHold | null = null;

  function release(): void {
    hold?.release();
    hold = null;
    // One shared object, so an already idle state wakes no watcher.
    state.value = IdleWakeLockState;
  }

  function apply(): void {
    release();
    if (!toValue(active)) return;
    hold = holdWakeLock({
      type: toValue(type),
      onChange: (next) => {
        state.value = next;
      },
    });
  }

  onClientReady(apply);
  // Not immediate, which would run on the server. Two getters, so only a real change re-runs.
  watch([() => toValue(active), () => toValue(type)], apply);
  onScopeDispose(release);

  return state;
}
