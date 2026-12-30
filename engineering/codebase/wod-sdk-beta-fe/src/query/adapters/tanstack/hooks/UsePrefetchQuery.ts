import { useQueryClient, type QueryClient } from '@tanstack/vue-query';

import type { Endpoint } from '../Endpoints';
import { scopedQueryFn } from '../QueryLifetime';

/** Defines the hover and focus listeners to `v-bind` on a link; the casing is Vue's event naming. */
export interface PrefetchQueryProps {
  /** Warms the endpoint's query when the pointer enters the link. */
  readonly onMouseenter: () => void;

  /** Warms the endpoint's query when the link gains focus. */
  readonly onFocus: () => void;
}

/** Warms an endpoint's data, deduped against a live query; a guess that fails is nobody's error to see. */
export function warmQuery(client: QueryClient, { key, queryFn }: Endpoint<unknown>): Promise<void> {
  // TanStack writes a prefetch's `meta` onto the shared query, so a key that a read shows keeps the read's own.
  const cached = client.getQueryCache().find({ queryKey: key });
  const meta = cached && cached.getObserversCount() > 0 ? cached.meta : { suppressGlobalError: true };
  return client.prefetchQuery({ queryKey: key, queryFn: scopedQueryFn(client, queryFn), ...(meta && { meta }) });
}

/** Manages intent-based data prefetch — returns a `prefetch(endpoint)` that warms a query on hover/focus. */
export function usePrefetchQuery(): (endpoint: Endpoint<unknown>) => void {
  const client = useQueryClient();

  return (endpoint: Endpoint<unknown>) => void warmQuery(client, endpoint);
}

/** Builds hover/focus prefetch listeners. The explicit client isolates app roots and server requests. */
export function prefetchQueryProps(endpoint: Endpoint<unknown>, client: QueryClient): PrefetchQueryProps {
  const run = (): void => void warmQuery(client, endpoint);
  return { onMouseenter: run, onFocus: run };
}
