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
Live query observers rebind to the cleared cache; data held for a new key (`useAppPaginatedQuery`, or `useAppQuery`
with `keepPreviousData`) is dropped with it, so no read shows another identity's data.

Every query fetch path builds its `queryFn` with `scopedQueryFn(client, fetch)`: `useAppQuery`, `useAppInfiniteQuery`,
`useAppPaginatedQuery`, `useAppQueries`, `useAppSuspenseQuery`, `useAppLazyQuery().fetch`, `usePrefetchQuery`,
`prefetchQueryProps` and `useQueryCache().prefetch`. The wrapper captures the client's session generation when the fetch
runs and hands the fetcher a signal that also aborts on a session change. A change resolves the fetch cancelled, so a
late answer is never cached; a change in the same tick, or a disposed client, means the fetcher is never called. The
observer hooks (`useAppQuery`, `useAppInfiniteQuery`, `useAppPaginatedQuery`, `useAppQueries`, `useAppSuspenseQuery`)
read `useQueryRevision(client)` in their options, so each rebinds to the cleared cache and asks again as the new
session. `useAppQueries` forwards `meta` to every entry.

Single reads take an `endpoint`, not a `key` and a `queryFn` of their own: `useAppQuery`, `useAppSuspenseQuery` and
`useAppLazyQuery` read an `Endpoint` (`defineEndpoint({ key, queryFn })`), or a ref or getter that builds one
(`EndpointSource`). The hook evaluates the getter once per change and keeps that endpoint's key and fetcher together, so
two observers on one key never refetch it with each other's argument: build an endpoint with a factory over plain values
and call the factory in the getter, never read a ref inside `queryFn`. A `null` or `undefined` endpoint reads nothing
(`useAppQuery` and the list reads, in place of `enabled`): the observer sits on one internal idle key with TanStack's
`skipToken`, so `data` is `undefined` and `isFirstLoad` false, and leaving a read for `null` drops its data.
`useAppLazyQuery` evaluates its endpoint when `fetch()` runs; `useAppSuspenseQuery` never takes `null`, because an
awaited read that never starts never settles.

The list reads take an endpoint on the same binding rule. `useAppInfiniteQuery` takes an `InfiniteEndpoint`
(`defineInfiniteEndpoint({ key, initialPageParam, queryFn, getNextPageParam })`), or a ref or getter that builds one:
the server's paging rule is the endpoint's, so every read of a key pages the same way, and a `getNextPageParam` that
returns `null` or `undefined` ends the list. `useAppPaginatedQuery` takes an `Endpoint` for the active page, with the
page one of the factory's arguments and part of its key (`() => pageEndpoint(filter.value, page.value)`): the hook
appends nothing, so a cached page refetches with its own page, and it holds the previous page's data only while that
page's query is still the one in the cache, so an identity change never shows the last identity's page. `useAppQueries`
takes `endpoints`, a list of `Endpoint`s (or a ref or getter that builds it), with one `map` for every entry; an empty
list reads nothing. A `null` or `undefined` endpoint reads nothing on the infinite and paginated hooks, as on
`useAppQuery`: the observer sits on the internal idle key with `skipToken`, and leaving a read for `null` drops its
pages. `usePrefetchQuery`, `prefetchQueryProps` and `useQueryCache().prefetch` take an `Endpoint` and warm its key
through the same scoped fetch, so a prefetch started in one session never lands in the next.

## States

One set of names. A read is in flight or not; a write is pending or not.

| Hook                                      | In flight    | Nothing to show yet                        | Showing data, reading again                  | Held data        |
| ----------------------------------------- | ------------ | ------------------------------------------ | -------------------------------------------- | ---------------- |
| `useAppQuery`                             | `isFetching` | `isFirstLoad`                              | `isRefreshing`                               | `isPreviousData` |
| `useAppPaginatedQuery`                    | `isFetching` | `isFirstLoad`                              | `isRefreshing`                               | `isPreviousData` |
| `useAppInfiniteQuery`                     | `isFetching` | `isFirstLoad`                              | `isRefreshing`, not for `isFetchingNextPage` | -                |
| `useAppQueries`, per entry                | `isFetching` | `isFirstLoad`, also for the batch          | `isRefreshing`                               | -                |
| `useAppLazyQuery`                         | `isFetching` | -                                          | -                                            | -                |
| `useAppMutation`, `useOptimisticMutation` | `isPending`  | -                                          | -                                            | -                |

`isFetching` and `isPending` mean what they mean in TanStack Query. A read has no `isPending`: TanStack's is also true
for a read that never started, so a `null` endpoint would wait forever. `isPending` of a write stays true until its
invalidations have refetched, so a list is fresh when a form closes.

A failure stays while the same data is read again. `useAppLazyQuery` keeps `error` until that `fetch()` settles, or
`reset()`; a TanStack read that holds data for its key keeps it too. A key with no data has its `error` cleared by
TanStack when it is read again, so `useAppPaginatedQuery`, and `useAppQuery` with `keepPreviousData`, show the previous
key's data while a failed key is retried, marked `isPreviousData`.

A failed prefetch reaches no `onError`: nobody asked for that data yet, and the read that needs it asks again and
reports its own failure. A key that a mounted read already shows is the read's: TanStack writes a prefetch's `meta` onto
the shared query, so the prefetch leaves the read's `meta` in place, and a failure there is reported as the read's own.

## Optimistic writes

`useOptimisticMutation` runs one transaction at a time per client: cancel the targets' reads, patch, write, then
reconcile. A second call waits, so it patches settled data and a rollback never erases it. A failure puts each entry
back to its data before the first patch, whatever number of targets name it (keys that differ only by an `undefined`
member name one entry). An entry that something else wrote in the meantime keeps that newer data. A seeded entry had
no data: it is removed, or, when a mounted read shows it, emptied and read again.

## Cache

The query cache lives in memory only: the SDK ships no persistence, so no saved snapshot of one identity's data can
outlive its session. An app that persists a cache owns that writer and clears it on invalidation. The SDK ships no
devtools mount either; an app mounts the `@tanstack/vue-query-devtools` panel itself, behind its own
`import.meta.env.DEV`.

## Verification

[SessionBoundary.dom.test.ts](../../tests/unit/query/SessionBoundary.dom.test.ts) covers passive confirmations,
optimistic rollback/queues, a 401 answering a mutation, live observers, held data and client disposal.
[QueryLoadFlags.dom.test.ts](../../tests/unit/query/QueryLoadFlags.dom.test.ts) covers the states of the read hooks.
[QueryBehavior.dom.test.ts](../../tests/unit/query/QueryBehavior.dom.test.ts) covers optimistic transactions and
rollback, the silent prefetch and the lazy hook.
[QueryScopeCoverage.dom.test.ts](../../tests/unit/query/QueryScopeCoverage.dom.test.ts) covers the scoped fetch of
every entry point above, the observers' rebinding and `useAppQueries` `meta`.
[EndpointBinding.dom.test.ts](../../tests/unit/query/EndpointBinding.dom.test.ts) covers the endpoint-first single
reads: a shared key refetched with its own argument, the `null` endpoint, plain, ref and mapped endpoints,
`keepPreviousData`, and the suspense and lazy hooks.
[EndpointLists.dom.test.ts](../../tests/unit/query/EndpointLists.dom.test.ts) covers the list reads and prefetch: an
infinite shared key paged with its own argument, the paging rule from the endpoint, a page refetch reading its own
page, the previous page held between pages and never across identities, a batch's per-entry argument and `map`, the
`null` endpoint and the empty list, and the three prefetch paths taking an endpoint.

## Notes on `Testing.ts`

@wod-sdk-beta/fe/query/testing — test-only helpers for the query layer, kept out of the
runtime `/query` barrel so `@vue/test-utils` never leaks into a shipped app bundle. Imported only
from tests: `import { mountWithQuery, createTestQueryClient, runWithQuery } from
'@wod-sdk-beta/fe/query/testing'`.

`mountWithQuery` mounts a component with a client, `runWithQuery` runs a composable without one, and
`createQueryWrapper` returns mounting options, since that is how a client is provided in a `@vue/test-utils` mount.

## Notes on `Endpoints.ts`

Typed endpoint definitions — the generic core of a query-factory registry (the data-layer
`definePath`). An app declares per-resource factories over `defineEndpoint`
(`const codesApi = { list: (q?: string) => defineEndpoint({ key: …, queryFn: … }) }`); this module
owns only the typing core — key + fetcher declared once, together, so the pairing can never desync.
A def is a plain `{ key, queryFn }`. Every read hook takes it as `endpoint` (an endpoint, or a ref or getter that
builds one), never as a spread def: `useAppQuery`, `useAppSuspenseQuery`, `useAppLazyQuery`, `useAppPaginatedQuery`
(the page is one of the factory's arguments), `useAppInfiniteQuery` (an `InfiniteEndpoint`, which also carries the
server's paging rule) and `useAppQueries` (`endpoints`, a list of them). `usePrefetchQuery` / `prefetchQueryProps` /
`useQueryCache().prefetch` take an `Endpoint` too.
The house query adapters unwrap Result at the TanStack rejection boundary; raw vendor fetchers
must explicitly adapt the outcome rather than cache the Result object as payload.
Mutations stay plain client calls into `useAppMutation` — no def shape for writes (an
`useOptimisticMutation` target may reuse a def's `key` to locate the cached read it patches).

## Notes on `QueryProvider.vue`

Renders no element of its own — the slot passes straight through — while mounting the app `QueryClient`
above that subtree.

`@tanstack/vue-query` ships no `QueryClientProvider` component — it installs as an app plugin
(`queryPlugin`). This is the component form, built on the same injection key the library's own
`useQueryClient()` reads, so every hook in this module works underneath it. Use it when a SUBTREE
(or a test) needs its own client; use `queryPlugin` for the whole app.

`client.mount()` runs from `onMounted`, which never executes on the server — the plugin skips it
there for the same reason: mounting subscribes the focus / online managers to browser globals.

## Notes on `index.ts`

@wod-sdk-beta/fe/query — data layer over TanStack Query v5. A thin, opinionated wrapper: house
QueryClient defaults + a configurable retry policy (from `foundation/resilience`), raw→domain
query / mutation / batch / paginated / lazy / infinite / suspense composables that coerce failures
to the SDK `ApiFailure`, an imperative cache accessor, intent-based prefetch, and a
`QueryProgressBridge` that drives the router's manual heartbeat while requests are in flight.
Mutations are passive by default (`useAppMutation` — server-confirmed reconcile only);
`useOptimisticMutation` opts into the canonical cancel → snapshot → patch → rollback-on-error →
invalidate-on-settle flow.

API SHAPE, AND WHY. `@tanstack/vue-query` returns a REF per field and takes `MaybeRefOrGetter`
options, so every composable here returns refs (`data.value`, or bind it in a template). Every read takes an
`endpoint` (an `Endpoint`, or a ref or getter that builds one; `null` reads nothing; an `InfiniteEndpoint` for
`useAppInfiniteQuery`, a list of them as `endpoints` for `useAppQueries`), and the prefetch paths take an `Endpoint`.
It also installs as an app PLUGIN — `queryPlugin` is
the idiomatic mount, `<QueryProvider>` is the component form, built on the library's own injection
key. There is no `useSuspenseQuery` in the Vue package (Vue suspends on an async `setup()`, not on
a thrown promise), so `useAppSuspenseQuery` is an ASYNC composable you `await`.

`@tanstack/vue-query` is an OPTIONAL peer — this subpath carries it so every other entry stays
TanStack-free (mirrors how `/router` isolates vue-router). Apps declare their own per-resource
endpoint factories over `defineEndpoint` (key + fetcher typed once — the data-layer parallel to the
router's `paths`/`definePath`); the factories and their `queryKeys` hierarchies stay app-local and
are NOT exported here. Test helpers live at `@wod-sdk-beta/fe/query/testing` (kept out of this
runtime barrel).
