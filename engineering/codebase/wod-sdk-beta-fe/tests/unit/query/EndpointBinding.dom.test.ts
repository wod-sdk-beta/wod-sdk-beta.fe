import { ref } from 'vue';
import { flushPromises } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import { createTestQueryClient, runWithQuery } from '@src/query/adapters/tanstack/QueryTestHarness';
import { defineEndpoint, useAppLazyQuery, useAppQuery, useAppSuspenseQuery } from '@src/query';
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

/** An endpoint factory over a plain value: the fetcher closes over `id`, never over a ref. */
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

describe('endpoint-first single reads', () => {
  it('a shared key refetches with its own argument', async () => {
    const calls: Array<number> = [];
    const item = itemFactory(calls);
    const client = createTestQueryClient();
    const idA = ref(1);
    const idB = ref(1);
    const { result } = harness(
      () => ({
        a: useAppQuery({ endpoint: () => item(idA.value) }),
        b: useAppQuery({ endpoint: () => item(idB.value) }),
      }),
      client,
    );
    await flushPromises();
    expect(calls).toEqual([1]);

    idA.value = 2;
    await flushPromises();
    expect(calls).toEqual([1, 2]);
    expect(result.a.data.value).toEqual({ id: 2 });

    calls.length = 0;
    await client.invalidateQueries({ queryKey: ['item', 1] });
    await flushPromises();
    expect(calls).toEqual([1]);
    expect(client.getQueryData(['item', 1])).toEqual({ id: 1 });
    expect(client.getQueryData(['item', 2])).toEqual({ id: 2 });
    expect(result.b.data.value).toEqual({ id: 1 });
  });

  it('a null endpoint reads nothing', async () => {
    const calls: Array<number> = [];
    const item = itemFactory(calls);
    const id = ref<number | null>(null);
    const { result } = harness(() => useAppQuery({ endpoint: () => (id.value ? item(id.value) : null) }));
    await flushPromises();
    expect(calls).toEqual([]);
    expect(result.data.value).toBeUndefined();
    expect(result.isFirstLoad.value).toBe(false);
    expect(result.error.value).toBeNull();

    id.value = 7;
    await flushPromises();
    expect(calls).toEqual([7]);
    expect(result.data.value).toEqual({ id: 7 });

    id.value = null;
    await flushPromises();
    expect(calls).toEqual([7]);
    expect(result.data.value).toBeUndefined();
    expect(result.isFirstLoad.value).toBe(false);
  });

  it('an undefined endpoint reads nothing', async () => {
    const calls: Array<number> = [];
    const item = itemFactory(calls);
    const id = ref<number>();
    const { result } = harness(() => useAppQuery({ endpoint: () => (id.value ? item(id.value) : undefined) }));
    await flushPromises();
    expect(calls).toEqual([]);
    expect(result.data.value).toBeUndefined();
    expect(result.isFirstLoad.value).toBe(false);
  });

  it('a plain endpoint needs no getter', async () => {
    const calls: Array<number> = [];
    const item = itemFactory(calls);
    const { result } = harness(() => useAppQuery({ endpoint: item(3) }));
    await flushPromises();
    expect(calls).toEqual([3]);
    expect(result.data.value).toEqual({ id: 3 });
  });

  it('evaluates the endpoint getter once: key and fetcher come from the same evaluation', async () => {
    const calls: Array<number> = [];
    const item = itemFactory(calls);
    const client = createTestQueryClient();
    // An impure getter: every call returns another endpoint, so a hook that evaluates it twice splits key from fetcher.
    let evaluations = 0;
    const endpoint = () => item(++evaluations);
    const { result } = harness(() => useAppQuery({ endpoint }), client);
    await flushPromises();

    const cached = client.getQueryCache().getAll();
    expect(cached).toHaveLength(1);
    const [, id] = cached[0]!.queryKey;
    expect(calls).toEqual([id]);
    expect(client.getQueryData(['item', id])).toEqual({ id });
    expect(result.data.value).toEqual({ id });
  });

  it('a ref of an endpoint re-reads when it changes', async () => {
    const calls: Array<number> = [];
    const item = itemFactory(calls);
    const endpoint = ref(item(1));
    const { result } = harness(() => useAppQuery({ endpoint }));
    await flushPromises();
    expect(result.data.value).toEqual({ id: 1 });

    endpoint.value = item(2);
    await flushPromises();
    expect(calls).toEqual([1, 2]);
    expect(result.data.value).toEqual({ id: 2 });
  });

  it('maps the raw payload and keeps the endpoint type', async () => {
    const calls: Array<number> = [];
    const item = itemFactory(calls);
    const { result } = harness(() => useAppQuery({ endpoint: item(4), map: (raw) => raw.id * 10 }));
    await flushPromises();
    expect(result.data.value).toBe(40);
  });

  describe('keepPreviousData', () => {
    function gatedHarness(keepPreviousData: boolean) {
      const pending = new Map<number, ReturnType<typeof deferred<Result<{ id: number }, ApiFailure>>>>();
      const gated = (id: number) =>
        defineEndpoint({
          key: ['gated', id],
          queryFn: () => {
            const gate = deferred<Result<{ id: number }, ApiFailure>>();
            pending.set(id, gate);
            return gate.promise;
          },
        });
      const id = ref(1);
      const host = harness(() => useAppQuery({ endpoint: () => gated(id.value), keepPreviousData }));
      return { query: host.result, id, pending };
    }

    it('holds the previous key data while the next loads', async () => {
      const { query, id, pending } = gatedHarness(true);
      await flushPromises();
      pending.get(1)!.resolve(R.ok({ id: 1 }));
      await flushPromises();
      expect(query.data.value).toEqual({ id: 1 });

      id.value = 2;
      await flushPromises();
      expect(query.data.value).toEqual({ id: 1 });
      expect(query.isPreviousData.value).toBe(true);
      expect(query.isRefreshing.value).toBe(true);

      pending.get(2)!.resolve(R.ok({ id: 2 }));
      await flushPromises();
      expect(query.data.value).toEqual({ id: 2 });
      expect(query.isPreviousData.value).toBe(false);
    });

    it('drops to the first-load state on a new endpoint by default', async () => {
      const { query, id, pending } = gatedHarness(false);
      await flushPromises();
      pending.get(1)!.resolve(R.ok({ id: 1 }));
      await flushPromises();

      id.value = 2;
      await flushPromises();
      expect(query.data.value).toBeUndefined();
      expect(query.isFirstLoad.value).toBe(true);
    });
  });

  it('useAppSuspenseQuery reads its endpoint', async () => {
    const calls: Array<number> = [];
    const item = itemFactory(calls);
    const id = ref(4);
    const { result } = harness(() => useAppSuspenseQuery({ endpoint: () => item(id.value) }));
    const suspended = await result;
    expect(suspended.data.value).toEqual({ id: 4 });
    expect(calls).toEqual([4]);

    id.value = 5;
    await flushPromises();
    expect(calls).toEqual([4, 5]);
    expect(suspended.data.value).toEqual({ id: 5 });
  });

  it('useAppLazyQuery reads its endpoint when fetch runs', async () => {
    const calls: Array<number> = [];
    const item = itemFactory(calls);
    const id = ref(1);
    const { result } = harness(() => useAppLazyQuery({ endpoint: () => item(id.value) }));
    await flushPromises();
    expect(calls).toEqual([]);

    expect(await result.fetch()).toEqual(R.ok({ id: 1 }));
    id.value = 2;
    expect(await result.fetch()).toEqual(R.ok({ id: 2 }));
    expect(calls).toEqual([1, 2]);
    expect(result.data.value).toEqual({ id: 2 });
  });
});
