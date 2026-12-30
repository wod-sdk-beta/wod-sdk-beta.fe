import { ref } from 'vue';
import { flushPromises } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import { runWithQuery, createTestQueryClient } from '@src/query/adapters/tanstack/QueryTestHarness';
import {
  defineEndpoint,
  defineInfiniteEndpoint,
  useAppInfiniteQuery,
  useAppPaginatedQuery,
  useAppQueries,
  useAppQuery,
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

function harness(keepPreviousData: boolean) {
  const client = createTestQueryClient();
  const filter = ref('a');
  const pending = new Map<string, ReturnType<typeof deferred<Result<Array<string>, ApiFailure>>>>();
  const items = (value: string) =>
    defineEndpoint({
      key: ['items', value],
      queryFn: () => {
        const gate = deferred<Result<Array<string>, ApiFailure>>();
        pending.set(value, gate);
        return gate.promise;
      },
    });
  const host = runWithQuery(
    () =>
      useAppQuery({
        endpoint: () => items(filter.value),
        map: (raw: Array<string>) => raw.map((item) => item.toUpperCase()),
        keepPreviousData,
      }),
    client,
  );
  cleanups.push(() => {
    host.unmount();
    client.clear();
  });
  return { query: host.result, filter, pending };
}

describe('useAppQuery load flags', () => {
  it('separates the first load from a refresh', async () => {
    const { query, pending } = harness(false);
    await flushPromises();
    expect(query.isFirstLoad.value).toBe(true);
    expect(query).not.toHaveProperty('loading');
    expect(query.isRefreshing.value).toBe(false);

    pending.get('a')!.resolve(R.ok(['x']));
    await flushPromises();
    expect(query.data.value).toEqual(['X']);
    expect(query.isFirstLoad.value).toBe(false);

    void query.refetch();
    await flushPromises();
    expect(query.isRefreshing.value).toBe(true);
    expect(query.isFirstLoad.value).toBe(false);
    pending.get('a')!.resolve(R.ok(['y']));
    await flushPromises();
    expect(query.isRefreshing.value).toBe(false);
  });

  it('drops to the first-load state on a new key by default', async () => {
    const { query, filter, pending } = harness(false);
    await flushPromises();
    pending.get('a')!.resolve(R.ok(['x']));
    await flushPromises();
    filter.value = 'b';
    await flushPromises();
    expect(query.data.value).toBeUndefined();
    expect(query.isFirstLoad.value).toBe(true);
  });

  it('keeps the previous key mapped data while a new key loads', async () => {
    const { query, filter, pending } = harness(true);
    await flushPromises();
    pending.get('a')!.resolve(R.ok(['x']));
    await flushPromises();
    filter.value = 'b';
    await flushPromises();
    expect(query.data.value).toEqual(['X']);
    expect(query.isPreviousData.value).toBe(true);
    expect(query.isFirstLoad.value).toBe(false);
    expect(query.isRefreshing.value).toBe(true);

    pending.get('b')!.resolve(R.ok(['z']));
    await flushPromises();
    expect(query.data.value).toEqual(['Z']);
    expect(query.isPreviousData.value).toBe(false);
    expect(query.isRefreshing.value).toBe(false);
  });
});

describe('every read hook', () => {
  it('names the same three states, and a next page is a fetch but never a refresh', async () => {
    const client = createTestQueryClient();
    let gate = deferred<Result<Array<string>, ApiFailure>>();
    const queryFn = () => gate.promise;
    const { result, unmount } = runWithQuery(
      () => ({
        query: useAppQuery({ endpoint: { key: ['one'], queryFn } }),
        paged: useAppPaginatedQuery({ endpoint: { key: ['paged'], queryFn } }),
        infinite: useAppInfiniteQuery({
          endpoint: { key: ['feed'], initialPageParam: 0, queryFn, getNextPageParam: () => 1 },
        }),
      }),
      client,
    );
    cleanups.push(() => {
      unmount();
      client.clear();
    });
    const { query, paged, infinite } = result;
    const states = () =>
      [query, paged, infinite].map((read) => ({
        isFetching: read.isFetching.value,
        isFirstLoad: read.isFirstLoad.value,
        isRefreshing: read.isRefreshing.value,
      }));
    const settle = async () => {
      gate.resolve(R.ok(['x']));
      await flushPromises();
      gate = deferred();
    };
    const all = (state: object) => [state, state, state];

    await flushPromises();
    expect(states()).toEqual(all({ isFetching: true, isFirstLoad: true, isRefreshing: false }));
    await settle();
    expect(states()).toEqual(all({ isFetching: false, isFirstLoad: false, isRefreshing: false }));

    for (const read of [query, paged, infinite]) void read.refetch();
    await flushPromises();
    expect(states()).toEqual(all({ isFetching: true, isFirstLoad: false, isRefreshing: true }));
    await settle();

    void infinite.fetchNextPage();
    await flushPromises();
    expect(states()[2]).toEqual({ isFetching: true, isFirstLoad: false, isRefreshing: false });
    expect(infinite.isFetchingNextPage.value).toBe(true);
    await settle();
    expect(infinite.items.value).toEqual(['x', 'x']);
  });

  it('reads nothing on a null endpoint: no state is set, so nothing waits forever', async () => {
    const client = createTestQueryClient();
    const { result: query, unmount } = runWithQuery(() => useAppQuery({ endpoint: null }), client);
    cleanups.push(unmount);
    await flushPromises();
    expect([query.isFetching.value, query.isFirstLoad.value, query.isRefreshing.value]).toEqual([false, false, false]);
  });
});

describe('the list reads', () => {
  it('tell each batch entry apart as in flight and reading again', async () => {
    const client = createTestQueryClient();
    let gate = deferred<Result<Array<string>, ApiFailure>>();
    const endpoint = defineEndpoint({ key: ['batch'], queryFn: () => gate.promise });
    const host = runWithQuery(() => useAppQueries({ endpoints: [endpoint] }), client);
    cleanups.push(() => {
      host.unmount();
      client.clear();
    });
    const states = () => {
      const { isFetching, isFirstLoad, isRefreshing } = host.result.results.value[0]!;
      return { isFetching, isFirstLoad, isRefreshing };
    };

    await flushPromises();
    expect(states()).toEqual({ isFetching: true, isFirstLoad: true, isRefreshing: false });

    gate.resolve(R.ok(['x']));
    await flushPromises();
    expect(states()).toEqual({ isFetching: false, isFirstLoad: false, isRefreshing: false });

    gate = deferred();
    void client.refetchQueries({ queryKey: ['batch'] });
    await flushPromises();
    expect(states()).toEqual({ isFetching: true, isFirstLoad: false, isRefreshing: true });

    gate.resolve(R.ok(['y']));
    await flushPromises();
    expect(states()).toEqual({ isFetching: false, isFirstLoad: false, isRefreshing: false });
  });

  it('report their first load as isFirstLoad, per entry and as a whole', async () => {
    const client = createTestQueryClient();
    const gate = deferred<Result<Array<string>, ApiFailure>>();
    const endpoint = (name: string) => defineEndpoint({ key: ['list', name], queryFn: () => gate.promise });
    const infinite = defineInfiniteEndpoint({
      key: ['feed'],
      initialPageParam: 0,
      queryFn: () => gate.promise,
      getNextPageParam: () => null,
    });
    const host = runWithQuery(
      () => ({
        infinite: useAppInfiniteQuery({ endpoint: infinite }),
        paged: useAppPaginatedQuery({ endpoint: endpoint('paged') }),
        batch: useAppQueries({ endpoints: [endpoint('batch')] }),
      }),
      client,
    );
    cleanups.push(() => {
      host.unmount();
      client.clear();
    });
    const flags = () => {
      const { infinite: feed, paged, batch } = host.result;
      return [feed.isFirstLoad.value, paged.isFirstLoad.value, batch.isFirstLoad.value].concat(
        batch.results.value.map((entry) => entry.isFirstLoad),
      );
    };

    await flushPromises();
    expect(flags()).toEqual([true, true, true, true]);

    gate.resolve(R.ok(['x']));
    await flushPromises();
    expect(flags()).toEqual([false, false, false, false]);
  });
});
