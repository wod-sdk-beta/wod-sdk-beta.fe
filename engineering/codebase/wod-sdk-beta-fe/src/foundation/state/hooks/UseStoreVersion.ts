import { onScopeDispose, shallowRef, type ShallowRef } from 'vue';

import { onClientReady } from '../../dom';

/** A store that counts its changes and tells subscribers about each one. */
export interface VersionedStore {
  readonly version: () => number;
  readonly subscribe: (listener: () => void) => () => void;
}

/** Mirrors a store's version into a ref: subscribed once the client is ready, released with the scope. */
export function useStoreVersion(store: VersionedStore): Readonly<ShallowRef<number>> {
  const version = shallowRef(store.version());

  let unsubscribe: (() => void) | undefined;

  onClientReady(() => {
    // Re-read first: a change between setup and mount would otherwise be missed entirely.
    version.value = store.version();
    unsubscribe = store.subscribe(() => {
      version.value = store.version();
    });
  });

  onScopeDispose(() => {
    unsubscribe?.();
    unsubscribe = undefined;
  });

  return version;
}
