import { ref, nextTick } from 'vue';
import { flushPromises } from '@vue/test-utils';
import { afterEach, expect, it, vi } from 'vitest';
import { runWithQuery, createTestQueryClient } from '@src/query/adapters/tanstack/QueryTestHarness';
import {
  defineEndpoint,
  useAppQuery,
  useAppPaginatedQuery,
  useAppLazyQuery,
  useOptimisticMutation,
  usePrefetchQuery,
  useQueryCache,
  prefetchQueryProps,
  createQueryClient,
} from '@src/query';
import { ApiFailureFactory } from '@src/foundation/http';
import { ResultExtensions as R, type Result } from '@src/foundation/results';
import type { ApiFailure } from '@src/foundation/http';
function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => {
    resolve = r;
  });
  return { resolve, promise };
}
const cleanups: Array<() => void> = [];
afterEach(() => {
  cleanups.splice(0).forEach((fn) => fn());
});
function harness<T>(use: () => T, client = createTestQueryClient()) {
  const host = runWithQuery(use, client);
  cleanups.push(() => {
    host.unmount();
    client.clear();
  });
  return host;
}

it('serializes overlapping optimistic writes and prevents stale rollback erasing a later success', async () => {
  const client = createTestQueryClient();
  client.setQueryData(['counter'], 0);
  const first = deferred<Result<number, ApiFailure>>();
  const mutationFn = vi.fn((value: number) => (value === 1 ? first.promise : Promise.resolve(R.ok(value))));
  const { result } = harness(
    () =>
      useOptimisticMutation({
        mutationFn,
        targets: [{ key: ['counter'], apply: (current: unknown, amount: number) => Number(current) + amount }],
      }),
    client,
  );
  const pendingA = result.mutateAsync(1);
  await flushPromises();
  const pendingB = result.mutateAsync(2);
  await flushPromises();
  expect(client.getQueryData(['counter'])).toBe(1);
  expect(mutationFn).toHaveBeenCalledTimes(1);
  first.resolve(R.fail(ApiFailureFactory.create('http')));
  expect(await pendingA).toMatchObject({ ok: false });
  expect(await pendingB).toEqual(R.ok(2));
  expect(client.getQueryData(['counter'])).toBe(2);
});
it('rolls back a partial multi-target apply and releases the queue after programmer failure', async () => {
  const client = createTestQueryClient();
  client.setQueryData(['a'], 1);
  client.setQueryData(['b'], 2);
  const { result } = harness(
    () =>
      useOptimisticMutation({
        mutationFn: async (value: number) => R.ok(value),
        invalidateOnSettle: false,
        targets: [
          { key: ['a'], apply: (_current, value: number) => value },
          {
            key: ['b'],
            apply: (_current, value: number) => {
              if (value === 3) throw new Error('patch bug');
              return value;
            },
          },
        ],
      }),
    client,
  );
  await expect(result.mutateAsync(3)).rejects.toThrow('patch bug');
  expect(client.getQueryData(['a'])).toBe(1);
  expect(client.getQueryData(['b'])).toBe(2);
  await expect(result.mutateAsync(4)).resolves.toEqual(R.ok(4));
  expect(client.getQueryData(['a'])).toBe(4);
});
it.each([true, false])(
  'loads the entry again when a seed under a live read is rolled back (invalidateOnSettle %s)',
  async (invalidateOnSettle) => {
    const answers = [new Promise<Result<string, ApiFailure>>(() => undefined), Promise.resolve(R.ok('server'))];
    const queryFn = vi.fn(() => answers.shift()!);
    const { result } = harness(() => ({
      read: useAppQuery({ endpoint: { key: ['title'], queryFn } }),
      write: useOptimisticMutation<string, string>({
        mutationFn: async () => R.fail(ApiFailureFactory.create('http')),
        invalidateOnSettle,
        targets: [{ key: ['title'], apply: (_current, title: string) => title }],
      }),
    }));
    await flushPromises();

    expect(await result.write.mutateAsync('seed')).toMatchObject({ ok: false });
    await flushPromises();

    expect(result.read.data.value).toBe('server');
    expect(queryFn).toHaveBeenCalledTimes(2);
  },
);
it('drops a seed nobody reads when the write fails', async () => {
  const client = createTestQueryClient();
  const { result } = harness(
    () =>
      useOptimisticMutation<string, string>({
        mutationFn: async () => R.fail(ApiFailureFactory.create('http')),
        targets: [{ key: ['title'], apply: (_current, title: string) => title }],
      }),
    client,
  );
  expect(await result.mutateAsync('seed')).toMatchObject({ ok: false });
  expect(client.getQueryCache().find({ queryKey: ['title'] })).toBeUndefined();
});
it('keeps a newer write to a target when the optimistic one fails', async () => {
  const client = createTestQueryClient();
  client.setQueryData(['counter'], 0);
  const gate = deferred<Result<number, ApiFailure>>();
  const { result } = harness(
    () =>
      useOptimisticMutation({
        mutationFn: () => gate.promise,
        invalidateOnSettle: false,
        targets: [{ key: ['counter'], apply: (current: unknown, amount: number) => Number(current) + amount }],
      }),
    client,
  );
  const pending = result.mutateAsync(1);
  await flushPromises();
  expect(client.getQueryData(['counter'])).toBe(1);
  client.setQueryData(['counter'], 50);

  gate.resolve(R.fail(ApiFailureFactory.create('http')));
  expect(await pending).toMatchObject({ ok: false });
  expect(client.getQueryData(['counter'])).toBe(50);
});
it('rolls back two targets that name one entry, though their keys differ by an undefined member', async () => {
  const client = createTestQueryClient();
  client.setQueryData(['rows', {}], ['a']);
  const append = (current: unknown, row: string) => [...(current as Array<string>), row];
  const { result } = harness(
    () =>
      useOptimisticMutation<string, string>({
        mutationFn: async () => R.fail(ApiFailureFactory.create('http')),
        invalidateOnSettle: false,
        targets: [
          { key: ['rows', {}], apply: append },
          { key: ['rows', { q: undefined }], apply: append },
        ],
      }),
    client,
  );
  expect(await result.mutateAsync('b')).toMatchObject({ ok: false });
  expect(client.getQueryData(['rows', {}])).toEqual(['a']);
});
it('forwards an optimistic mutation meta, so its failure can stay out of the global handler', async () => {
  const onError = vi.fn();
  const client = createQueryClient({ onError });
  cleanups.push(() => client.dispose());
  const mutationFn = async () => R.fail(ApiFailureFactory.create('http'));
  const quiet = harness(
    () => useOptimisticMutation({ mutationFn, targets: [], meta: { suppressGlobalError: true } }),
    client,
  );
  expect(await quiet.result.mutateAsync(undefined)).toMatchObject({ ok: false });
  expect(onError).not.toHaveBeenCalled();
  const loud = harness(() => useOptimisticMutation({ mutationFn, targets: [] }), client);
  expect(await loud.result.mutateAsync(undefined)).toMatchObject({ ok: false });
  expect(onError).toHaveBeenCalledOnce();
});
it('keeps optimistic queues and explicit prefetch helpers isolated between clients', async () => {
  const first = createTestQueryClient();
  const second = createTestQueryClient();
  const pending = deferred<Result<number, ApiFailure>>();
  const a = harness(() => useOptimisticMutation({ mutationFn: () => pending.promise, targets: [] }), first);
  const b = harness(() => useOptimisticMutation({ mutationFn: async () => R.ok(2), targets: [] }), second);
  const unfinished = a.result.mutateAsync(undefined);
  await flushPromises();
  await expect(b.result.mutateAsync(undefined)).resolves.toEqual(R.ok(2));
  prefetchQueryProps({ key: ['scope'], queryFn: async () => R.ok('a') }, first).onFocus();
  prefetchQueryProps({ key: ['scope'], queryFn: async () => R.ok('b') }, second).onFocus();
  await flushPromises();
  expect(first.getQueryData(['scope'])).toBe('a');
  expect(second.getQueryData(['scope'])).toBe('b');
  pending.resolve(R.ok(1));
  await unfinished;
});
it('a failed prefetch stays silent, and the read that needs the data reports its own failure', async () => {
  const onError = vi.fn();
  const client = createQueryClient({ onError });
  cleanups.push(() => client.dispose());
  const broken = defineEndpoint({
    key: ['broken'],
    queryFn: async () => R.fail<ApiFailure>(ApiFailureFactory.create('protocol')),
  });
  const warmers = harness(() => ({ prefetch: usePrefetchQuery(), cache: useQueryCache() }), client);
  warmers.result.prefetch(broken);
  await warmers.result.cache.prefetch(broken);
  prefetchQueryProps(broken, client).onFocus();
  await flushPromises();
  expect(onError).not.toHaveBeenCalled();

  harness(() => useAppQuery({ endpoint: broken }), client);
  await flushPromises();
  expect(onError).toHaveBeenCalledOnce();
});
it.each([
  ['reaches `onError`', undefined, 1],
  ['stays silent as the read asked', { suppressGlobalError: true }, 0],
])('after a prefetch of a key a read shows, its failed refetch %s', async (_name, meta, reports) => {
  const onError = vi.fn();
  const client = createQueryClient({ onError });
  cleanups.push(() => client.dispose());
  let answer: Result<number, ApiFailure> = R.ok(1);
  const shown = defineEndpoint({ key: ['shown'], queryFn: async () => answer });
  const { result } = harness(
    () => ({ read: useAppQuery({ endpoint: shown, meta }), prefetch: usePrefetchQuery() }),
    client,
  );
  await flushPromises();
  await client.invalidateQueries({ queryKey: shown.key, refetchType: 'none' });
  result.prefetch(shown);
  await flushPromises();

  answer = R.fail(ApiFailureFactory.create('protocol'));
  await client.invalidateQueries({ queryKey: shown.key });
  await flushPromises();
  expect(result.read.error.value?.code).toBe('protocol');
  expect(onError).toHaveBeenCalledTimes(reports);
});
it('reacts to query keys and page changes without freezing payload refs', async () => {
  const key = ref(1);
  const page = ref(0);
  const keyed = (value: number) => defineEndpoint({ key: ['key', value], queryFn: async () => R.ok(value) });
  const paged = (index: number) => defineEndpoint({ key: ['pages', index], queryFn: async () => R.ok([index]) });
  const { result } = harness(() => ({
    query: useAppQuery({ endpoint: () => keyed(key.value) }),
    paged: useAppPaginatedQuery({ endpoint: () => paged(page.value) }),
  }));
  await flushPromises();
  expect(result.query.data.value).toBe(1);
  expect(result.paged.items.value).toEqual([0]);
  key.value = 2;
  page.value = 1;
  await nextTick();
  await flushPromises();
  expect(result.query.data.value).toBe(2);
  expect(result.paged.items.value).toEqual([1]);
});
it('a lazy endpoint getter that throws leaves a running fetch to settle', async () => {
  const pending = deferred<Result<number, ApiFailure>>();
  let id: number | null = 1;
  const { result } = harness(() =>
    useAppLazyQuery({
      endpoint: () => {
        if (id === null) throw new Error('no argument yet');
        return { key: ['item', id], queryFn: () => pending.promise };
      },
    }),
  );
  const running = result.fetch();
  id = null;
  await expect(result.fetch()).rejects.toThrow('no argument yet');
  pending.resolve(R.ok(7));
  await running;
  expect(result.isFetching.value).toBe(false);
  expect(result.data.value).toBe(7);
});
it('keeps a lazy failure while the next fetch goes, and clears it once that one succeeds', async () => {
  const answers: Array<(result: Result<number, ApiFailure>) => void> = [];
  let asked = 0;
  const { result } = harness(() =>
    useAppLazyQuery({
      endpoint: () => ({
        key: ['retried', ++asked],
        queryFn: () => {
          const answer = deferred<Result<number, ApiFailure>>();
          answers.push(answer.resolve);
          return answer.promise;
        },
      }),
    }),
  );
  async function answer(value: Result<number, ApiFailure>, fetched: Promise<unknown>): Promise<void> {
    await flushPromises();
    answers.shift()!(value);
    await fetched;
  }

  await answer(R.ok(1), result.fetch());
  await answer(R.fail(ApiFailureFactory.create('transport')), result.fetch());
  expect(result.error.value?.code).toBe('transport');

  const retried = result.fetch();
  expect(result.isFetching.value).toBe(true);
  expect(result.error.value?.code).toBe('transport');
  expect(result.data.value).toBe(1);
  await answer(R.ok(3), retried);
  expect(result.error.value).toBeNull();
  expect(result.data.value).toBe(3);
});
it('reads once for keys that differ only by an undefined member', async () => {
  const query = ref<{ q?: string }>({});
  const queryFn = vi.fn(async () => R.ok('rows'));
  const { result } = harness(() => useAppQuery({ endpoint: () => ({ key: ['rows', query.value], queryFn }) }));
  await flushPromises();
  query.value = { q: undefined };
  await flushPromises();
  expect(queryFn).toHaveBeenCalledOnce();
  expect(result.data.value).toBe('rows');
});
it('reset or disposal prevents a late lazy query from rewriting local state', async () => {
  const pending = deferred<Result<number, ApiFailure>>();
  const host = harness(() => useAppLazyQuery({ endpoint: { key: ['late'], queryFn: () => pending.promise } }));
  const requested = host.result.fetch();
  expect(host.result.isFetching.value).toBe(true);
  host.result.reset();
  pending.resolve(R.ok(1));
  await requested;
  expect(host.result.data.value).toBeUndefined();
  expect(host.result.isFetching.value).toBe(false);
});
