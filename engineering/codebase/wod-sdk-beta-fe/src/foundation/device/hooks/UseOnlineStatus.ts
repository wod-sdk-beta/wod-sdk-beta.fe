import { getCurrentScope, onScopeDispose, shallowRef, type ShallowRef } from 'vue';

import { onClientReady } from '../../dom';
import { readOnlineStatus, subscribeOnline } from '../OnlineStatus';

/**
 * Tracks whether the browser reports a network link; `true` under SSR and until mounted.
 *
 * @remarks Only `false` is reliable: a captive portal, a dead VPN and a server that is down all read `true`.
 */
export function useOnlineStatus(): Readonly<ShallowRef<boolean>> {
  const online = shallowRef(true);
  let unsubscribe: (() => void) | undefined;

  onClientReady(() => {
    unsubscribe = subscribeOnline((value) => {
      online.value = value;
    });
    // The link may have changed between setup and the listeners attaching.
    online.value = readOnlineStatus();
  });

  if (getCurrentScope()) {
    onScopeDispose(() => {
      unsubscribe?.();
      unsubscribe = undefined;
    });
  }

  return online;
}
