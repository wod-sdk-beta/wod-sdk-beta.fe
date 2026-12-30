import {
  AuthStatus,
  SignedOutAction,
  createAuthBridge,
  type AuthApi,
  type AuthStrategyHost,
  type BffAuthApi,
} from '@src/auth';
import { ResultExtensions as R, type AppError } from '@src/foundation/results';
import {
  defineEndpoint,
  defineInfiniteEndpoint,
  prefetchQueryProps,
  useAppInfiniteQuery,
  useAppLazyQuery,
  useAppMutation,
  useAppPaginatedQuery,
  useAppQueries,
  useAppQuery,
  useAppSuspenseQuery,
  useOptimisticMutation,
  usePrefetchQuery,
  useQueryCache,
  type Endpoint,
  type EndpointSource,
  type InfiniteEndpoint,
  type InfiniteEndpointSource,
} from '@src/query';
import * as router from '@src/router';
import {
  buildSignInLocation,
  clearPersistedRoute,
  createAppRouter,
  requireAuth,
  resolveReturnUrl,
  signInRedirect,
  useReturnUrl,
  type AuthGate,
  type GuardContext,
  type ReturnUrlSource,
} from '@src/router';

/* Compiled by vue-tsc (`pnpm typecheck`): the F4 app-layer API. Each `@ts-expect-error` marks an API the SDK dropped;
   an unused directive means it came back. */

/* The query layer ships no persistence and no devtools mount: re-exporting a removed name must fail to compile. */
// @ts-expect-error `setupQueryPersistence` is gone: an app that wants a persisted cache owns that writer
export { setupQueryPersistence } from '@src/query';
// @ts-expect-error `QueryDevtools` is gone: an app mounts `VueQueryDevtools` itself, behind `import.meta.env.DEV`
export { QueryDevtools } from '@src/query';
// @ts-expect-error `SetupQueryPersistenceOptions` went with `setupQueryPersistence`
export type { SetupQueryPersistenceOptions } from '@src/query';
// @ts-expect-error `QueryPersistenceHandle` went with `setupQueryPersistence`
export type { QueryPersistenceHandle } from '@src/query';
// @ts-expect-error `QueryDevtoolsProps` went with `QueryDevtools`
export type { QueryDevtoolsProps } from '@src/query';

// The identity is a required primitive key; the owner lease is the only writer.
const bridge = createAuthBridge<{ id: string }>({ getIdentity: (user) => user.id });

// @ts-expect-error `getIdentity` is required: a bridge without one cannot tell a re-read from another user
const withoutIdentity = createAuthBridge();

// @ts-expect-error `getIdentity` returns a `string | number` key, never the user object
const objectIdentity = createAuthBridge<{ id: string }>({ getIdentity: (user) => user });

// @ts-expect-error the bridge no longer publishes: the owner from `attach()` is the only writer
bridge.publishSession({ status: AuthStatus.Anonymous, user: null });

bridge.attach().publishSession({ status: AuthStatus.Anonymous, user: null });

void [withoutIdentity, objectIdentity];

// A refresh keeps its failure: `failure` is the last read's expected failure, `isDenied` the forbidden one.
declare const auth: AuthApi<{ id: string }>;
const failure: AppError | null = auth.failure;
const isDenied: boolean = auth.isDenied;

// @ts-expect-error `isDenied` is a read-only view of the session, never set by an app
auth.isDenied = true;

// @ts-expect-error `failure` is read-only too; `setUser` and `signOut` clear it
auth.failure = null;

declare const bff: BffAuthApi;
const bffFailure: AppError | null = bff.failure;
const bffIsDenied: boolean = bff.isDenied;

// A background re-read says what a signed-out answer does to a signed-in session.
declare const host: AuthStrategyHost<{ id: string }>;
void host.revalidate();
void host.revalidate({ onSignedOut: SignedOutAction.Settle });
void host.revalidate({ onSignedOut: SignedOutAction.Expire });

// @ts-expect-error a signed-out action is `expire` or `settle`
void host.revalidate({ onSignedOut: 'ignore' });

void [failure, isDenied, bffFailure, bffIsDenied];

// The router speaks `returnUrl` and `signInPath`; the `returnTo` names are gone.
const source: ReturnUrlSource = new URLSearchParams({ returnUrl: '/a#b' });
const signInLocation: string = buildSignInLocation('/sign-in', '/a?b=1#c');
const returnUrl: string = resolveReturnUrl(source, '/');
const returnUrlRef: ReturnType<typeof useReturnUrl> = useReturnUrl('/');
const guard = requireAuth(bridge, '/sign-in');
const redirect: () => void = signInRedirect({} as Parameters<typeof signInRedirect>[0], '/sign-in');

// @ts-expect-error `useReturnTo` is `useReturnUrl`
void router.useReturnTo;

// @ts-expect-error `buildReturnTo` is `buildSignInLocation`
void router.buildReturnTo;

// @ts-expect-error `resolveReturnTo` is `resolveReturnUrl`
void router.resolveReturnTo;

void [signInLocation, returnUrl, returnUrlRef, guard, redirect];

// One guard engine: `requireAuth` takes a gate the bridge fits, and every guard gets the navigation's signal.
// @ts-expect-error `requireAuth` takes a gate (`{ isAuthenticated(signal) }`), not a callback: pass the bridge
requireAuth(() => true);

const gate: AuthGate = { isAuthenticated: (signal: AbortSignal) => !signal.aborted };
const gated = requireAuth(gate);
const signal: GuardContext['signal'] = new AbortController().signal;

// Route persistence is off unless `{ storageKey }` is set; `false` and `restore` are gone.
// @ts-expect-error `routePersistence: false` is gone: off is the default
createAppRouter([], { routePersistence: false });

// @ts-expect-error `restore` is gone: a saved path is always restored, and the storage key is required
createAppRouter([], { routePersistence: { restore: true } });

const persisted = createAppRouter([], { routePersistence: { storageKey: 'app:route' } });
clearPersistedRoute('app:route');

void [gated, signal, persisted];

// Single reads take an endpoint: a getter builds it from plain values, `null` reads nothing; `key`, `queryFn` and
// `enabled` are gone.
const item = (id: number) => defineEndpoint({ key: ['item', id], queryFn: async () => R.ok({ id }) });
const itemId = 1 as number | null;

const fixed = useAppQuery({ endpoint: item(1) });
const reactive = useAppQuery({ endpoint: () => item(2), map: (raw) => raw.id });
const idle = useAppQuery({ endpoint: () => (itemId ? item(itemId) : null) });
const endpointSource: EndpointSource<{ id: number }> = () => (itemId ? item(itemId) : undefined);
const sourced = useAppQuery({ endpoint: endpointSource });
const fixedId: number | undefined = fixed.data.value?.id;
const mappedId: number | undefined = reactive.data.value;
const suspended = useAppSuspenseQuery({ endpoint: () => item(3) });
const lazy = useAppLazyQuery({ endpoint: () => item(4) });
const suspendedId: Promise<number> = suspended.then((read) => read.data.value.id);
const lazyId: number | undefined = lazy.data.value?.id;
const known: Endpoint<{ id: number }> = item(5);

// @ts-expect-error `key` and `queryFn` are one `endpoint` now
useAppQuery({ key: ['a'], queryFn: async () => R.ok(1) });

// @ts-expect-error `enabled` is gone: a getter that returns `null` reads nothing
useAppQuery({ endpoint: item(1), enabled: false });

// @ts-expect-error a suspended read always has an endpoint: `null` would never settle
useAppSuspenseQuery({ endpoint: null });

// @ts-expect-error `key` and `queryFn` are one `endpoint` on the suspense hook too
useAppSuspenseQuery({ key: ['a'], queryFn: async () => R.ok(1) });

// @ts-expect-error and on the lazy hook
useAppLazyQuery({ key: ['a'], queryFn: async () => R.ok(1) });

void [sourced, fixedId, mappedId, suspended, lazy, suspendedId, lazyId, known, idle];

// List reads take an endpoint too: an infinite endpoint carries the server's paging rule, a paginated one takes the
// page in its factory's arguments, a batch takes `endpoints`; `key`, `queryFn`, `getNextPageParam`,
// `initialPageParam`, `page`, `queries` and `enabled` are gone.
interface FeedPage {
  readonly items: ReadonlyArray<string>;
  readonly next: number | null;
}
const feed = (q: string) =>
  defineInfiniteEndpoint({
    key: ['feed', q],
    initialPageParam: 0,
    queryFn: async ({ pageParam }) => R.ok<FeedPage>({ items: [`${q}${pageParam}`], next: pageParam + 1 }),
    getNextPageParam: (last) => last.next,
  });
const knownFeed: InfiniteEndpoint<FeedPage, number> = feed('a');
const feedSource: InfiniteEndpointSource<FeedPage, number> = () => (itemId ? feed('b') : null);
const infinite = useAppInfiniteQuery({ endpoint: feed('c'), mapPage: (page) => page.items });
const infiniteIdle = useAppInfiniteQuery({ endpoint: feedSource });
const infiniteItems: ReadonlyArray<string> = infinite.items.value;

const pageOf = (filter: string, page: number) =>
  defineEndpoint({ key: ['rows', filter, page], queryFn: async () => R.ok([`${filter}${page}`]) });
const paged = useAppPaginatedQuery({ endpoint: () => pageOf('x', 1), mapPage: (rows) => rows });
const pagedIdle = useAppPaginatedQuery({ endpoint: () => (itemId ? pageOf('x', itemId) : null) });
const pagedRows: ReadonlyArray<string> = paged.items.value;

const batch = useAppQueries({ endpoints: () => [item(1), item(2)], map: (raw) => raw.id });
const batchIds: ReadonlyArray<number | undefined> = batch.data.value;

// One set of names: a read is `isFetching`, first `isFirstLoad` and then `isRefreshing`; a write is `isPending`.
const readStates: ReadonlyArray<boolean> = [fixed, infinite, paged].flatMap((read) => [
  read.isFetching.value,
  read.isFirstLoad.value,
  read.isRefreshing.value,
]);
const lazyState: boolean = lazy.isFetching.value;
const entryStates: ReadonlyArray<boolean> = batch.results.value.flatMap((entry) => [
  entry.isFetching,
  entry.isFirstLoad,
  entry.isRefreshing,
]);
const passive = useAppMutation({ mutationFn: async (title: string) => R.ok(title) });
const optimistic = useOptimisticMutation({ mutationFn: async (title: string) => R.ok(title), targets: [] });
const writeStates: ReadonlyArray<boolean> = [passive.isPending.value, optimistic.isPending.value];

// @ts-expect-error `loading` is `isPending`
void passive.loading;

// @ts-expect-error `isPending` is a write's: a read with no endpoint would be pending forever
void fixed.isPending;

void [readStates, lazyState, entryStates, writeStates];

// Every prefetch path takes an `Endpoint`, whatever its payload.
declare const queryClient: Parameters<typeof prefetchQueryProps>[1];
usePrefetchQuery()(item(1));
prefetchQueryProps(item(1), queryClient).onFocus();
void useQueryCache().prefetch(item(1));

useAppInfiniteQuery({
  // @ts-expect-error `key`, `queryFn`, `getNextPageParam` and `initialPageParam` are one `endpoint` now
  key: ['a'],
  queryFn: async () => R.ok([1]),
  getNextPageParam: () => undefined,
  initialPageParam: 0,
});

// TS reports only the first excess property, so each removed option gets a call of its own.
useAppInfiniteQuery({
  endpoint: feed('c'),
  // @ts-expect-error `queryFn` is the infinite endpoint's now
  queryFn: async () => R.ok([1]),
});

useAppInfiniteQuery({
  endpoint: feed('c'),
  // @ts-expect-error `getNextPageParam` is the infinite endpoint's now
  getNextPageParam: () => undefined,
});

useAppInfiniteQuery({
  endpoint: feed('c'),
  // @ts-expect-error `initialPageParam` is the infinite endpoint's now
  initialPageParam: 0,
});

// @ts-expect-error the page is one of the endpoint factory's arguments: `page` is gone
useAppPaginatedQuery({ endpoint: pageOf('x', 1), page: 1 });

// @ts-expect-error `queries` is `endpoints`: entries are endpoints, with one `map` for all
useAppQueries({ queries: [{ key: ['a'], queryFn: async () => R.ok(1) }] });

// @ts-expect-error a batch has no `enabled`: an empty `endpoints` list reads nothing
useAppQueries({ endpoints: [item(1)], enabled: false });

// @ts-expect-error `AppQueriesEntry` went with the `queries` option
export type { AppQueriesEntry } from '@src/query';
// @ts-expect-error `PrefetchTarget` is an `Endpoint` now
export type { PrefetchTarget } from '@src/query';
// @ts-expect-error `QueryCachePrefetch` is an `Endpoint` now
export type { QueryCachePrefetch } from '@src/query';

void [knownFeed, infiniteIdle, infiniteItems, pagedIdle, pagedRows, batchIds];
