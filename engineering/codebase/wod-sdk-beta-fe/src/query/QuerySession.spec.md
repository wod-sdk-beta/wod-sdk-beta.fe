# Query session lifetime

Source: [CreateQueryClient.ts](adapters/tanstack/CreateQueryClient.ts),
[QueryLifetime.ts](adapters/tanstack/QueryLifetime.ts).

`createQueryClient({ scope: bridge.scope })` explicitly binds private server state to the app identity.
Without auth, `client.invalidateSession()` creates an equivalent boundary. `client.dispose()` permanently
cancels the client lifetime, clears caches and removes the external subscription; it does not dispose the
external auth scope. The app owns client disposal. Ordinary component unmounts may leave background mutations
running; disposing the app/session prevents their later effects. Vendor `client.clear()` remains a cache-only
primitive and does not create a session boundary.

Mutations capture their origin at invocation, before scheduling or optimistic queuing. Session invalidation
cancels their outward Result, blocks `onConfirmed`, skips queued obsolete writes and prevents rollback into a
new identity's cache. Mutation functions receive `{ signal }`; forwarding it cancels transport too.
Live query observers rebind to the cleared cache; paginated placeholders cannot retain another identity's page.

Every query fetch path builds its `queryFn` with `scopedQueryFn(client, fetch)`: `useAppQuery`, `useAppInfiniteQuery`,
`useAppPaginatedQuery`, `useAppQueries`, `useAppSuspenseQuery`, `useAppLazyQuery().fetch`, `usePrefetchQuery`,
`prefetchProps` and `useQueryCache().prefetch`. The wrapper captures the client's session generation when the fetch runs
and hands the fetcher a signal that also aborts on a session change. A change resolves the fetch cancelled, so a late
answer is never cached; a change in the same tick, or a disposed client, means the fetcher is never called. The observer
hooks (`useAppQuery`, `useAppInfiniteQuery`, `useAppPaginatedQuery`, `useAppQueries`, `useAppSuspenseQuery`) read
`useQueryRevision(client)` in their options, so each rebinds to the cleared cache and asks again as the new session.
`useAppQueries` forwards `meta` to every entry.

Single reads take an `endpoint`, not a `key` and a `queryFn` of their own: `useAppQuery`, `useAppSuspenseQuery` and
`useAppLazyQuery` read an `Endpoint` (`defineEndpoint({ key, queryFn })`), or a ref or getter that builds one
(`EndpointSource`). The hook evaluates the getter once per change and keeps that endpoint's key and fetcher together, so
two observers on one key never refetch it with each other's argument: build an endpoint with a factory over plain values
and call the factory in the getter, never read a ref inside `queryFn`. A `null` or `undefined` endpoint reads nothing
(`useAppQuery` only, in place of `enabled`): the observer sits on one internal idle key with TanStack's `skipToken`, so
`data` is `undefined` and `loading` false, and leaving a read for `null` drops its data. `useAppLazyQuery` evaluates its
endpoint when `fetch()` runs; `useAppSuspenseQuery` never takes `null`, because an awaited read that never starts never
settles. The list reads and the prefetch paths take `key` and `queryFn` still.

The query cache lives in memory only: the SDK ships no persistence, so no saved snapshot of one identity's data can
outlive its session. An app that persists a cache owns that writer and clears it on invalidation. The SDK ships no
devtools mount either; an app mounts the `@tanstack/vue-query-devtools` panel itself, behind its own
`import.meta.env.DEV`.

[SessionBoundary.dom.test.ts](../../tests/unit/query/SessionBoundary.dom.test.ts) covers passive confirmations,
optimistic rollback/queues, live observers and client disposal.
[QueryScopeCoverage.dom.test.ts](../../tests/unit/query/QueryScopeCoverage.dom.test.ts) covers the scoped fetch of
every entry point above, the observers' rebinding and `useAppQueries` `meta`.
[EndpointBinding.dom.test.ts](../../tests/unit/query/EndpointBinding.dom.test.ts) covers the endpoint-first single
reads: a shared key refetched with its own argument, the `null` endpoint, plain, ref and mapped endpoints,
`keepPreviousData`, and the suspense and lazy hooks.
