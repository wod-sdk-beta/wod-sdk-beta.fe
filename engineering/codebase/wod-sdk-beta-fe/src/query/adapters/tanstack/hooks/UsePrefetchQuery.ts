import { scopedQueryFn } from '../QueryLifetime';
import { useQueryClient, type QueryClient } from '@tanstack/vue-query';

import type { Endpoint } from '../Endpoints';

/**
 * Defines the hover/focus listeners to `v-bind` onto a link for data prefetch.
 *
 * `onMouseenter`, not `onMouseEnter`: Vue derives the DOM event name with `hyphenate()`, so a
 * camel-humped `onMouseEnter` key would bind a `mouse-enter` event that never fires.
 */
export interface PrefetchProps {
  /** Warms the endpoint's query when the pointer enters the link. */
  readonly onMouseenter: () => void;

  /** Warms the endpoint's query when the link gains focus. */
  readonly onFocus: () => void;
}

/** Warms an endpoint's data against a client — a background fetch deduped against the live query. */
function warm(client: QueryClient, { key, queryFn }: Endpoint<unknown>): void {
  void client.prefetchQuery({ queryKey: key, queryFn: scopedQueryFn(client, queryFn) });
}

/** Manages intent-based data prefetch — returns a `prefetch(endpoint)` that warms a query on hover/focus. */
export function usePrefetchQuery(): (endpoint: Endpoint<unknown>) => void {
  const client = useQueryClient();

  return (endpoint: Endpoint<unknown>) => warm(client, endpoint);
}

/** Builds hover/focus prefetch listeners. The explicit client isolates app roots and server requests. */
export function prefetchProps(endpoint: Endpoint<unknown>, client: QueryClient): PrefetchProps {
  const run = (): void => {
    warm(client, endpoint);
  };
  return { onMouseenter: run, onFocus: run };
}
