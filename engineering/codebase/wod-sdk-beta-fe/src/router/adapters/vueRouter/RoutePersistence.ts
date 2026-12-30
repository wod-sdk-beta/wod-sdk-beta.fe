import type { RouteLocation, Router } from 'vue-router';

import { ReturnUrlExtensions } from '../../../foundation/http';
import { textStorageBroker, type StorageBroker } from '../../../foundation/storage/StorageBroker';
import { ReturnUrlKey } from './Guards';
import { CatchAllPath } from './RouteConfig';

const RootPath = '/';

/** Defines options for `installRoutePersistence`. */
export interface RoutePersistenceOptions {
  /** The storage key, unique to the app on its origin — `'{app}:route'`. */
  readonly storageKey: string;
  /** Where the path is kept. Default `textStorageBroker`: the bare path in `localStorage`. */
  readonly broker?: StorageBroker;
}

/** Determines whether a page answers the location, rather than the catch-all or nothing. */
function isPage({ matched }: Pick<RouteLocation, 'matched'>): boolean {
  const record = matched.at(-1);
  return record !== undefined && record.path !== CatchAllPath;
}

/**
 * Saves the path after each navigation and sends a first visit to `/` back to it.
 * @remarks Install it before any guard: a guard that answers for `/` first would send its visitor elsewhere.
 */
export function installRoutePersistence(router: Router, options: RoutePersistenceOptions): () => void {
  if (typeof window === 'undefined') return () => {};

  const { storageKey, broker = textStorageBroker } = options;

  // Restores once; a later visit to `/` is deliberate.
  let didRestore = false;
  const unregisterRestore = router.beforeEach((to) => {
    if (didRestore) return true;
    didRestore = true;

    // A root that only redirects has been left by now, so the address the app opened on decides.
    if ((to.redirectedFrom ?? to).path !== RootPath) return true;
    const saved = broker.read<unknown>(storageKey);
    // Only a local path, since any script on the origin can write storage.
    if (typeof saved !== 'string' || !ReturnUrlExtensions.isLocal(saved)) return true;
    const target = router.resolve(saved);
    return target.path !== RootPath && isPage(target) ? saved : true;
  });

  const unregisterPersist = router.afterEach((to, _from, failure) => {
    // A page that holds a return URL is a stop on the way to that page, which stays the one to reopen.
    if (failure || !isPage(to) || to.query[ReturnUrlKey] !== undefined) return;
    broker.write(storageKey, to.path);
  });

  return () => {
    unregisterRestore();
    unregisterPersist();
  };
}

/** Removes the saved path — call it on sign-out and on `bridge.subscribeExpired`, with the same `broker`. */
export function clearPersistedRoute(storageKey: string, broker: StorageBroker = textStorageBroker): void {
  broker.remove(storageKey);
}
