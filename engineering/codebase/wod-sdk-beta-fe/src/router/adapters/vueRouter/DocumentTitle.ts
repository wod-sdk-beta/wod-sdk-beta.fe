import type { Router } from 'vue-router';

import { deepestHandleValue, resolveHandleValue } from './RouteHandles';

/** Defines options for `installDocumentTitle`. */
export interface DocumentTitleOptions {
  /** The suffix appended after the route title — usually the app name. */
  readonly suffix?: string;
}

/** Syncs `document.title` to the deepest matched `handle.title` and a suffix; no-op without a `document`. */
export function installDocumentTitle(router: Router, options: DocumentTitleOptions = {}): () => void {
  if (typeof document === 'undefined') return () => {};

  const { suffix } = options;
  return router.afterEach((to, _from, failure) => {
    if (failure) return;
    // A resolver returning `undefined` falls through, as an absent title does.
    const title = deepestHandleValue(to, (handle) => resolveHandleValue(handle.title, to));
    document.title = title ? (suffix ? `${title} · ${suffix}` : title) : (suffix ?? document.title);
  });
}
