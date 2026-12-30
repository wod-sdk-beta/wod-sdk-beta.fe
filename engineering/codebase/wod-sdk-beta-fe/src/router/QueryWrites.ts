import type { AddressRouter } from './hooks/UseFilterAddress';

type Query = Parameters<AddressRouter['replace']>[0]['query'];

/** Defines a query on its way into the address, and the route it was worked out from. */
interface WaitingQuery {
  readonly route: unknown;
  readonly query: Query;
}

const waiting = new WeakMap<object, WaitingQuery>();

/**
 * Replaces the address's query with `change` of what it holds, keeping the hash.
 * @remarks A write made before the router has moved builds on the one before it, so neither is lost.
 */
export async function replaceQuery(router: AddressRouter, change: (query: Query) => Query): Promise<void> {
  const { currentRoute } = router;
  const route = currentRoute.value;
  const before = waiting.get(currentRoute);
  const query = change(before?.route === route ? before.query : (route.query as Query));
  const own: WaitingQuery = { route, query };
  waiting.set(currentRoute, own);
  try {
    await router.replace({ query, ...(route.hash ? { hash: route.hash } : {}) });
  } catch {
    // The router reports a failed navigation through its own `onError`.
  } finally {
    if (waiting.get(currentRoute) === own) waiting.delete(currentRoute);
  }
}
