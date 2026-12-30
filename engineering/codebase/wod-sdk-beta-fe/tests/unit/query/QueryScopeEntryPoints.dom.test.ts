import { afterEach, describe, expect, it, vi } from 'vitest';
import { flushPromises } from '@vue/test-utils';
import {
  createQueryClient,
  useAppInfiniteQuery,
  useAppLazyQuery,
  useAppPaginatedQuery,
  useAppQueries,
  useAppQuery,
  useAppSuspenseQuery,
  type AppQueryClient,
} from '@src/query';
import { runWithQuery } from '@src/query/adapters/tanstack/QueryTestHarness';
import { queryScope, scopedQueryFn } from '@src/query/adapters/tanstack/QueryLifetime';
import { ApiFailureFactory, type ApiFailure } from '@src/foundation/http';
import { ResultExtensions as R, type Result } from '@src/foundation/results';

type Fetcher = (context: { signal: AbortSignal }) => Promise<Result<string, ApiFailure>>;
type PagedFetcher = (context: { signal: AbortSignal; pageParam: number }) => Promise<Result<string, ApiFailure>>;
type Mount = (queryFn: Fetcher) => void;

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { resolve, promise };
}

const cleanup: Array<() => void> = [];
afterEach(() => {
  cleanup
    .splice(0)
    .reverse()
    .forEach((fn) => fn());
});

function ownedClient(): AppQueryClient {
  const client = createQueryClient();
  cleanup.push(() => client.dispose());
  return client;
}

function mountOn(client: AppQueryClient, mount: Mount, queryFn: Fetcher) {
  const mounted = runWithQuery(() => mount(queryFn), client);
  cleanup.push(mounted.unmount);
  return mounted;
}

const fetchContext = (signal: AbortSignal = new AbortController().signal) => ({ signal });

/** The hooks that wrap a fetcher in `scopedQueryFn` but sit outside QueryScopeCoverage's entry-point tables. */
const wrappedHooks: ReadonlyArray<readonly [string, Mount]> = [
  [
    'useAppQuery',
    (queryFn) => {
      useAppQuery({ endpoint: { key: ['private'], queryFn } });
    },
  ],
  [
    'useAppInfiniteQuery',
    (queryFn) => {
      useAppInfiniteQuery({
        endpoint: { key: ['private'], queryFn, getNextPageParam: () => undefined, initialPageParam: 0 },
      });
    },
  ],
  [
    'useAppPaginatedQuery',
    (queryFn) => {
      useAppPaginatedQuery({ endpoint: { key: ['private'], queryFn } });
    },
  ],
];

/** Every hook that holds a session-scope subscription while mounted. */
const subscribingHooks: ReadonlyArray<readonly [string, Mount]> = [
  ...wrappedHooks,
  [
    'useAppQueries',
    (queryFn) => {
      useAppQueries({ endpoints: [{ key: ['private'], queryFn }] });
    },
  ],
  [
    'useAppSuspenseQuery',
    (queryFn) => {
      void useAppSuspenseQuery({ endpoint: { key: ['private'], queryFn } }).catch(() => undefined);
    },
  ],
  [
    'useAppLazyQuery',
    (queryFn) => {
      useAppLazyQuery({ endpoint: { key: ['private'], queryFn } });
    },
  ],
];

describe('useAppQuery, useAppInfiniteQuery and useAppPaginatedQuery run their fetch inside the session', () => {
  it.each(wrappedHooks)('%s never runs a fetch on a disposed client', async (_name, mount) => {
    const client = createQueryClient();
    const queryFn = vi.fn<Fetcher>(async () => R.ok('alice'));
    client.dispose();
    mountOn(client, mount, queryFn);
    await flushPromises();

    expect(queryFn).not.toHaveBeenCalled();
    expect(client.getQueryData(['private'])).toBeUndefined();
  });

  it.each(wrappedHooks)('%s aborts the fetcher signal on a session change', async (_name, mount) => {
    const client = ownedClient();
    const pending = deferred<Result<string, ApiFailure>>();
    const signals: Array<AbortSignal> = [];
    const queryFn: Fetcher = ({ signal }) => {
      signals.push(signal);
      return signals.length === 1 ? pending.promise : Promise.resolve(R.ok('bob'));
    };
    mountOn(client, mount, queryFn);
    await flushPromises();
    expect(signals).toHaveLength(1);
    expect(signals[0]?.aborted).toBe(false);

    client.invalidateSession();

    expect(signals[0]?.aborted).toBe(true);
  });
});

describe('scopedQueryFn aborts the fetcher from either signal source', () => {
  // TanStack aborts its own signal inside `client.clear()`, in the same synchronous `invalidateSession()` as the
  // scope's. The caller's signal is therefore never aborted in the first test, and the scope's never in the second.
  it('aborts the fetcher signal on a session change and refuses the late answer', async () => {
    const client = ownedClient();
    const pending = deferred<Result<string, ApiFailure>>();
    let fetcherSignal: AbortSignal | undefined;
    const wrapped = scopedQueryFn(client, ({ signal }: { signal: AbortSignal }) => {
      fetcherSignal = signal;
      return pending.promise;
    });
    const outcome = wrapped(fetchContext());
    const settled = vi.fn();
    void outcome.then(
      () => settled('resolved'),
      () => settled('rejected'),
    );
    await flushPromises();
    expect(fetcherSignal?.aborted).toBe(false);

    client.invalidateSession();
    expect(fetcherSignal?.aborted).toBe(true);
    pending.resolve(R.ok('alice'));
    await flushPromises();

    expect(settled).toHaveBeenCalledTimes(1);
    expect(settled).toHaveBeenCalledWith('rejected');
    await expect(outcome).rejects.toMatchObject({ failure: ApiFailureFactory.create('cancelled') });
  });

  it('aborts the fetcher signal when the caller signal aborts', async () => {
    const client = ownedClient();
    const pending = deferred<Result<string, ApiFailure>>();
    let fetcherSignal: AbortSignal | undefined;
    const caller = new AbortController();
    const wrapped = scopedQueryFn(client, ({ signal }: { signal: AbortSignal }) => {
      fetcherSignal = signal;
      return pending.promise;
    });
    void wrapped(fetchContext(caller.signal)).catch(() => undefined);
    await flushPromises();
    expect(fetcherSignal?.aborted).toBe(false);

    caller.abort();

    expect(fetcherSignal?.aborted).toBe(true);
  });

  it('passes the rest of the TanStack context through to the fetcher', async () => {
    const client = ownedClient();
    const fetcher = vi.fn<PagedFetcher>(async () => R.ok('page'));

    await scopedQueryFn(client, fetcher)({ signal: new AbortController().signal, pageParam: 7 });

    expect(fetcher.mock.calls[0]?.[0].pageParam).toBe(7);
  });
});

describe('scopedQueryFn binds to the session when the fetch runs', () => {
  it('runs a wrapper built before a session change as the new session', async () => {
    const client = ownedClient();
    const fetcher = vi.fn<Fetcher>(async () => R.ok('bob'));
    const wrapped = scopedQueryFn(client, fetcher);

    client.invalidateSession();

    await expect(wrapped(fetchContext())).resolves.toBe('bob');
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(fetcher.mock.calls[0]?.[0].signal.aborted).toBe(false);
  });
});

/** Counts the `abort` listeners a signal gains and loses. */
function watchAbortListeners(signal: AbortSignal) {
  const added = vi.spyOn(signal, 'addEventListener');
  const removed = vi.spyOn(signal, 'removeEventListener');
  const count = (spy: typeof added) => spy.mock.calls.filter(([type]) => type === 'abort').length;
  return { added: () => count(added), removed: () => count(removed) };
}

describe('scopedQueryFn releases the signal listeners it combined', () => {
  type Outcome = Promise<Result<string, ApiFailure>>;
  const ways: ReadonlyArray<readonly [string, (held: Outcome) => Outcome]> = [
    ['resolves', async () => R.ok('alice')],
    ['fails with an expected failure', async () => R.fail(ApiFailureFactory.create('protocol'))],
    ['throws', () => Promise.reject(new Error('boom'))],
    ['is overtaken by a session change', (held) => held],
  ];

  it.each(ways)('after a fetch that %s', async (way, fetcher) => {
    const client = ownedClient();
    const caller = new AbortController();
    const callerListeners = watchAbortListeners(caller.signal);
    const scopeListeners = watchAbortListeners(queryScope(client).capture().signal);
    const pending = deferred<Result<string, ApiFailure>>();
    const wrapped = scopedQueryFn(client, () => fetcher(pending.promise));

    const outcome = wrapped(fetchContext(caller.signal)).catch(() => undefined);
    await flushPromises();
    if (way === 'is overtaken by a session change') client.invalidateSession();
    await outcome;
    await flushPromises();

    expect(callerListeners.added()).toBeGreaterThan(0);
    expect(callerListeners.removed()).toBe(callerListeners.added());
    // A session change fires the scope's own once-listener, which removes itself rather than through `dispose()`.
    if (way !== 'is overtaken by a session change') {
      expect(scopeListeners.added()).toBeGreaterThan(0);
      expect(scopeListeners.removed()).toBe(scopeListeners.added());
    }
  });
});

describe('observer hooks release their session-scope subscription on unmount', () => {
  it.each(subscribingHooks)('%s unsubscribes from the scope', async (_name, mount) => {
    const client = createQueryClient();
    const scope = queryScope(client);
    const subscribe = scope.subscribe;
    const tally = { opened: 0, released: 0 };
    vi.spyOn(scope, 'subscribe').mockImplementation((listener) => {
      tally.opened += 1;
      const release = subscribe(listener);
      return () => {
        tally.released += 1;
        release();
      };
    });
    const mounted = mountOn(client, mount, async () => R.ok('alice'));
    await flushPromises();
    expect(tally.opened).toBeGreaterThan(0);

    mounted.unmount();

    expect(tally.released).toBe(tally.opened);
    client.dispose();
  });
});
