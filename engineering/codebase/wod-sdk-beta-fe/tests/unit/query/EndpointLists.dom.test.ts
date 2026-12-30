import { ref } from 'vue';
import { flushPromises } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import { createTestQueryClient, runWithQuery } from '@src/query/adapters/tanstack/QueryTestHarness';
import {
  createQueryClient,
  defineEndpoint,
  defineInfiniteEndpoint,
  prefetchQueryProps,
  useAppInfiniteQuery,
  useAppPaginatedQuery,
  useAppQueries,
  usePrefetchQuery,
  useQueryCache,
} from '@src/query';
import { ResultExtensions as R, type Result } from '@src/foundation/results';
import type { ApiFailure } from '@src/foundation/http';

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { resolve, promise };
}

const cleanups: Array<() => void> = [];
afterEach(() => cleanups.splice(0).forEach((fn) => fn()));

function harness<T>(use: () => T, client = createTestQueryClient()) {
  const host = runWithQuery(use, client);
  cleanups.push(() => {
    host.unmount();
    client.clear();
  });
  return host;
}

interface FeedPage {
  readonly q: string;
  readonly items: ReadonlyArray<string>;
  readonly next: number | null;
}

/** A two-page feed factory over a plain value: page 0 points at page 1, page 1 ends the list. */
function feedFactory(calls: Array<string>) {
  return (q: string) =>
    defineInfiniteEndpoint({
      key: ['feed', q],
      initialPageParam: 0,
      queryFn: async ({ pageParam }) => {
        calls.push(`${q}:${pageParam}`);
        return R.ok<FeedPage>({ q, items: [`${q}${pageParam}`], next: pageParam === 0 ? 1 : null });
      },
      getNextPageParam: (last) => last.next,
    });
}

/** An endpoint factory over plain values: the fetcher closes over `id`, never over a ref. */
function itemFactory(calls: Array<number>) {
  return (id: number) =>
    defineEndpoint({
      key: ['item', id],
      queryFn: async () => {
        calls.push(id);
        return R.ok({ id });
      },
    });
}

describe('endpoint-first infinite reads', () => {
  it('infinite: a shared key fetches its pages with its own argument', async () => {
    const calls: Array<string> = [];
    const feed = feedFactory(calls);
    const client = createTestQueryClient();
    const qA = ref('a');
    const qB = ref('a');
    const { result } = harness(
      () => ({
        a: useAppInfiniteQuery({ endpoint: () => feed(qA.value), mapPage: (page) => page.items }),
        b: useAppInfiniteQuery({ endpoint: () => feed(qB.value), mapPage: (page) => page.items }),
      }),
      client,
    );
    await flushPromises();
    expect(calls).toEqual(['a:0']);

    qA.value = 'b';
    await flushPromises();
    expect(calls).toEqual(['a:0', 'b:0']);
    expect(result.a.items.value).toEqual(['b0']);

    calls.length = 0;
    await client.invalidateQueries({ queryKey: ['feed', 'a'] });
    await flushPromises();
    expect(calls).toEqual(['a:0']);
    expect(client.getQueryData(['feed', 'a'])).toEqual({
      pages: [{ q: 'a', items: ['a0'], next: 1 }],
      pageParams: [0],
    });
    expect(client.getQueryData(['feed', 'b'])).toEqual({
      pages: [{ q: 'b', items: ['b0'], next: 1 }],
      pageParams: [0],
    });
    expect(result.b.items.value).toEqual(['a0']);
  });

  it('infinite: the paging rule comes from the endpoint', async () => {
    const calls: Array<string> = [];
    const feed = feedFactory(calls);
    const { result } = harness(() => useAppInfiniteQuery({ endpoint: feed('z'), mapPage: (page) => page.items }));
    await flushPromises();
    expect(calls).toEqual(['z:0']);
    expect(result.hasNextPage.value).toBe(true);

    await result.fetchNextPage();
    await flushPromises();
    expect(calls).toEqual(['z:0', 'z:1']);
    expect(result.items.value).toEqual(['z0', 'z1']);
    // The second page's `next` is `null`: the endpoint's rule ends the list.
    expect(result.hasNextPage.value).toBe(false);
  });

  it('infinite: a null endpoint reads nothing', async () => {
    const calls: Array<string> = [];
    const feed = feedFactory(calls);
    const q = ref<string | null>(null);
    const { result } = harness(() =>
      useAppInfiniteQuery({
        endpoint: () => (q.value ? feed(q.value) : null),
        mapPage: (page) => page.items,
      }),
    );
    await flushPromises();
    expect(calls).toEqual([]);
    expect(result.items.value).toEqual([]);
    expect(result.isFirstLoad.value).toBe(false);
    expect(result.hasNextPage.value).toBe(false);
    expect(result.error.value).toBeNull();

    q.value = 'x';
    await flushPromises();
    expect(calls).toEqual(['x:0']);
    expect(result.items.value).toEqual(['x0']);
    expect(result.hasNextPage.value).toBe(true);

    q.value = null;
    await flushPromises();
    expect(calls).toEqual(['x:0']);
    expect(result.items.value).toEqual([]);
    expect(result.hasNextPage.value).toBe(false);
  });

  it('infinite: evaluates the endpoint getter once, key and fetcher come from the same evaluation', async () => {
    const calls: Array<string> = [];
    const feed = feedFactory(calls);
    const client = createTestQueryClient();
    // An impure getter: every call returns another endpoint, so a hook that evaluates it twice splits key from fetcher.
    let evaluations = 0;
    const endpoint = () => feed(`q${++evaluations}`);
    const { result } = harness(() => useAppInfiniteQuery({ endpoint, mapPage: (page) => page.items }), client);
    await flushPromises();

    const cached = client.getQueryCache().getAll();
    expect(cached).toHaveLength(1);
    const [, q] = cached[0]!.queryKey as [string, string];
    expect(calls).toEqual([`${q}:0`]);
    expect(client.getQueryData(['feed', q])).toEqual({
      pages: [{ q, items: [`${q}0`], next: 1 }],
      pageParams: [0],
    });
    expect(result.items.value).toEqual([`${q}0`]);
  });
});

describe('endpoint-first paginated reads', () => {
  /** A page factory over plain values: the page is one of its arguments and part of its key. */
  function pageFactory(calls: Array<readonly [string, number]>) {
    return (filter: string, n: number) =>
      defineEndpoint({
        key: ['rows', filter, n],
        queryFn: async () => {
          calls.push([filter, n]);
          return R.ok([`${filter}${n}`]);
        },
      });
  }

  it('paginated: a page refetch reads its own page', async () => {
    const calls: Array<readonly [string, number]> = [];
    const page = pageFactory(calls);
    const client = createTestQueryClient();
    const filter = ref('x');
    const n = ref(1);
    const { result } = harness(() => useAppPaginatedQuery({ endpoint: () => page(filter.value, n.value) }), client);
    await flushPromises();
    n.value = 2;
    await flushPromises();
    expect(calls).toEqual([
      ['x', 1],
      ['x', 2],
    ]);
    expect(result.items.value).toEqual(['x2']);

    calls.length = 0;
    await client.refetchQueries({ queryKey: ['rows', 'x', 1], exact: true, type: 'all' });
    expect(calls).toEqual([['x', 1]]);
    expect(client.getQueryData(['rows', 'x', 1])).toEqual(['x1']);
    expect(client.getQueryData(['rows', 'x', 2])).toEqual(['x2']);
  });

  it('paginated: keeps the previous page while the next loads, never across identities', async () => {
    const client = createQueryClient();
    cleanups.push(() => client.dispose());
    let current = 'alice';
    const pending = new Map<number, ReturnType<typeof deferred<Result<Array<string>, ApiFailure>>>>();
    const page = (n: number) =>
      defineEndpoint({
        key: ['pages', n],
        queryFn: () => {
          const gate = deferred<Result<Array<string>, ApiFailure>>();
          pending.set(n, gate);
          if (current === 'alice') gate.resolve(R.ok([`alice${n}`]));
          return gate.promise;
        },
      });
    const n = ref(1);
    const { result } = harness(() => useAppPaginatedQuery({ endpoint: () => page(n.value) }), client);
    await flushPromises();
    expect(result.items.value).toEqual(['alice1']);

    // The next page is held open: the previous page stays on screen, flagged as previous data.
    current = 'held';
    n.value = 2;
    await flushPromises();
    expect(result.items.value).toEqual(['alice1']);
    expect(result.isPreviousData.value).toBe(true);
    pending.get(2)!.resolve(R.ok(['held2']));
    await flushPromises();
    expect(result.items.value).toEqual(['held2']);
    expect(result.isPreviousData.value).toBe(false);

    // A new identity never sees the old identity's page, even while its own page loads.
    current = 'bob';
    client.invalidateSession();
    await flushPromises();
    expect(result.items.value).toEqual([]);
    pending.get(2)!.resolve(R.ok(['bob2']));
    await flushPromises();
    expect(result.items.value).toEqual(['bob2']);
  });

  it('paginated: a null endpoint reads nothing', async () => {
    const calls: Array<readonly [string, number]> = [];
    const page = pageFactory(calls);
    const filter = ref<string | null>(null);
    const { result } = harness(() =>
      useAppPaginatedQuery({ endpoint: () => (filter.value ? page(filter.value, 1) : null) }),
    );
    await flushPromises();
    expect(calls).toEqual([]);
    expect(result.items.value).toEqual([]);
    expect(result.page.value).toBeUndefined();
    expect(result.isFirstLoad.value).toBe(false);

    filter.value = 'x';
    await flushPromises();
    expect(calls).toEqual([['x', 1]]);
    expect(result.items.value).toEqual(['x1']);
  });

  it('paginated: evaluates the endpoint getter once, key and fetcher come from the same evaluation', async () => {
    const calls: Array<readonly [string, number]> = [];
    const page = pageFactory(calls);
    const client = createTestQueryClient();
    // An impure getter: every call returns another endpoint, so a hook that evaluates it twice splits key from fetcher.
    let evaluations = 0;
    const endpoint = () => page('x', ++evaluations);
    const { result } = harness(() => useAppPaginatedQuery({ endpoint }), client);
    await flushPromises();

    const cached = client.getQueryCache().getAll();
    expect(cached).toHaveLength(1);
    const [, , n] = cached[0]!.queryKey as [string, string, number];
    expect(calls).toEqual([['x', n]]);
    expect(client.getQueryData(['rows', 'x', n])).toEqual([`x${n}`]);
    expect(result.items.value).toEqual([`x${n}`]);
  });
});

describe('endpoint-first batch reads', () => {
  it('queries: each entry fetches its own argument and map applies', async () => {
    const calls: Array<number> = [];
    const item = itemFactory(calls);
    const client = createTestQueryClient();
    const ids = ref([1, 2]);
    const { result } = harness(
      () => useAppQueries({ endpoints: () => ids.value.map(item), map: (raw) => raw.id * 10 }),
      client,
    );
    await flushPromises();
    expect(calls).toEqual([1, 2]);
    expect(result.data.value).toEqual([10, 20]);
    expect(result.isFirstLoad.value).toBe(false);

    ids.value = [2, 3];
    await flushPromises();
    expect(calls.filter((id) => id === 3)).toEqual([3]);
    expect(result.data.value).toEqual([20, 30]);

    calls.length = 0;
    await client.invalidateQueries({ queryKey: ['item', 3] });
    await flushPromises();
    expect(calls).toEqual([3]);
    expect(client.getQueryData(['item', 3])).toEqual({ id: 3 });
  });

  it('queries: an empty list reads nothing', async () => {
    const calls: Array<number> = [];
    const item = itemFactory(calls);
    const ids = ref<Array<number>>([]);
    const { result } = harness(() => useAppQueries({ endpoints: () => ids.value.map(item) }));
    await flushPromises();
    expect(calls).toEqual([]);
    expect(result.data.value).toEqual([]);
    expect(result.isFirstLoad.value).toBe(false);

    ids.value = [5];
    await flushPromises();
    expect(calls).toEqual([5]);
    expect(result.data.value).toEqual([{ id: 5 }]);
  });

  it('queries: evaluates the endpoints getter once, every entry has its key and fetcher from the same evaluation', async () => {
    const calls: Array<number> = [];
    const item = itemFactory(calls);
    const client = createTestQueryClient();
    // An impure getter: every call returns other endpoints, so a hook that evaluates it again splits key from fetcher.
    let evaluations = 0;
    const endpoints = () => [item(++evaluations), item(++evaluations)];
    const { result } = harness(() => useAppQueries({ endpoints }), client);
    await flushPromises();

    const cached = client.getQueryCache().getAll();
    expect(cached).toHaveLength(2);
    const ids = cached.map((query) => (query.queryKey as [string, number])[1]);
    expect([...calls].sort((a, b) => a - b)).toEqual([...ids].sort((a, b) => a - b));
    for (const id of ids) expect(client.getQueryData(['item', id])).toEqual({ id });
    expect(result.data.value).toEqual(ids.map((id) => ({ id })));
  });
});

describe('endpoint-first prefetch', () => {
  const warmers: ReadonlyArray<
    readonly [
      string,
      (
        client: ReturnType<typeof createTestQueryClient>,
        endpoint: ReturnType<ReturnType<typeof itemFactory>>,
      ) => unknown,
    ]
  > = [
    ['usePrefetchQuery', (client, endpoint) => runWithQuery(() => usePrefetchQuery(), client).result(endpoint)],
    ['prefetchQueryProps onMouseenter', (client, endpoint) => prefetchQueryProps(endpoint, client).onMouseenter()],
    ['prefetchQueryProps onFocus', (client, endpoint) => prefetchQueryProps(endpoint, client).onFocus()],
    [
      'useQueryCache().prefetch',
      (client, endpoint) => runWithQuery(() => useQueryCache(), client).result.prefetch(endpoint),
    ],
  ];

  it.each(warmers)('prefetch: %s takes an endpoint', async (_name, warm) => {
    const calls: Array<number> = [];
    const item = itemFactory(calls);
    const client = createTestQueryClient();
    cleanups.push(() => client.clear());

    await warm(client, item(1));
    await flushPromises();

    expect(calls).toEqual([1]);
    expect(client.getQueryData(['item', 1])).toEqual({ id: 1 });
  });
});
