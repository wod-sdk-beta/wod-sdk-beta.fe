import { onScopeDispose, shallowRef, toValue, watch, type MaybeRefOrGetter, type ShallowRef } from 'vue';

import { onClientReady } from '../../dom';
import { subscribeToPermissionChange, type PermissionQueryName, type PermissionQueryState } from '../Permissions';

/**
 * Follows a permission's state; `null` under SSR and until the first answer.
 *
 * @param name The permission; a change queries again.
 */
export function usePermissionState(
  name: MaybeRefOrGetter<PermissionQueryName>,
): Readonly<ShallowRef<PermissionQueryState | null>> {
  const state = shallowRef<PermissionQueryState | null>(null);

  let unsubscribe: (() => void) | undefined;

  function stop(): void {
    unsubscribe?.();
    unsubscribe = undefined;
  }

  function start(): void {
    stop();
    // A new name makes the previous answer wrong.
    state.value = null;
    unsubscribe = subscribeToPermissionChange(toValue(name), (next) => {
      state.value = next;
    });
  }

  onClientReady(start);
  // Not immediate, which would run on the server.
  watch(() => toValue(name), start);
  onScopeDispose(stop);

  return state;
}
