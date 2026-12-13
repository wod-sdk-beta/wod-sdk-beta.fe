import type { Router } from 'vue-router';

import { ReturnUrlExtensions } from '../../../foundation/http';

/** Defines options for `installRoutePersistence`. */
export interface RoutePersistenceOptions {
  /** The localStorage key, unique to the app on its origin — `'{app}:route'`. */
  readonly storageKey: string;
}

/**
 * Saves the path (never its query or hash) after each navigation, and sends a first navigation that lands on `/`
 * back to the saved path. Returns the unregister function. No-op without a `window`.
 *
 * The restore is a `beforeEach` REDIRECT — it lands before the root route ever renders, so there is
 * no flash of the wrong page and no history entry to replace. It is a new navigation, so the restored route
 * meets its guards.
 *
 * Every storage touch is wrapped: `localStorage` throws in private mode and at quota.
 */
export function installRoutePersistence(router: Router, options: RoutePersistenceOptions): () => void {
  if (typeof window === 'undefined') return () => {};

  const { storageKey } = options;

  // Restore fires at most once, on the first navigation — a later return to `/` is a deliberate
  // navigation and must not be hijacked.
  let didRestore = false;
  const unregisterRestore = router.beforeEach((to) => {
    if (didRestore) return true;
    didRestore = true;

    const saved = readRoute(storageKey);
    // Only restore when genuinely sitting at the app root — never fight an index redirect that has
    // already moved the app off `/`. The saved value is re-validated as a same-origin root-relative
    // path: localStorage is writable by anything on the origin, so a tampered value (e.g.
    // `//evil.com`) must never reach the router.
    if (saved && to.path === '/' && isNonRootPath(saved) && ReturnUrlExtensions.isLocal(saved)) return saved;
    return true;
  });

  const unregisterPersist = router.afterEach((to, _from, failure) => {
    if (failure) return;
    writeRoute(storageKey, to.path);
  });

  return () => {
    unregisterRestore();
    unregisterPersist();
  };
}

/** Removes the saved path — call it on sign-out and on `bridge.subscribeExpired`. */
export function clearPersistedRoute(storageKey: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(storageKey);
  } catch {
    // Storage unavailable — there is nothing saved to clear.
  }
}

/** Reads the saved route from localStorage, tolerating storage being unavailable. */
function readRoute(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** Writes the current route to localStorage, tolerating storage being unavailable (private mode / quota). */
function writeRoute(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Storage unavailable — persistence is best-effort, so swallow.
  }
}

/** Determines whether a stored route resolves to a non-root path (ignoring any query string). */
function isNonRootPath(route: string): boolean {
  const [path] = route.split('?');
  return !!path && path !== '/';
}
