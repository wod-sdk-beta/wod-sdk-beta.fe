import { afterEach, describe, expect, it, vi } from 'vitest';
import { flushPromises } from '@vue/test-utils';
import {
  createQueryClient,
  prefetchQueryProps,
  useAppLazyQuery,
  useAppQueries,
  useAppSuspenseQuery,
  usePrefetchQuery,
  useQueryCache,
  type AppQueryClient,
} from '@src/query';
import { runWithQuery } from '@src/query/adapters/tanstack/QueryTestHarness';
import { ApiFailureFactory, type ApiFailure } from '@src/foundation/http';
import { ResultExtensions as R, type Result } from '@src/foundation/results';

type Fetcher = (context: { signal: AbortSignal }) => Promise<Result<string, ApiFailure>>;
type EntryPoint = (client: AppQueryClient, key: ReadonlyArray<string>, queryFn: Fetcher) => void;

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

function host<T>(client: AppQueryClient, setup: () => T) {
  const mounted = runWithQuery(setup, client);
  cleanup.push(mounted.unmount);
  return mounted.result;
}

/** Each entry point starts one fetch of `key` and keeps its late rejection quiet. */
const entryPoints: ReadonlyArray<readonly [string, EntryPoint]> = [
  [
    'useAppQueries',
    (client, key, queryFn) => {
      host(client, () => useAppQueries({ endpoints: [{ key, queryFn }] }));
    },
  ],
  [
    'useAppSuspenseQuery',
    (client, key, queryFn) => {
      void host(client, () => useAppSuspenseQuery({ endpoint: { key, queryFn } })).catch(() => undefined);
    },
  ],
  [
    'usePrefetchQuery',
    (client, key, queryFn) => {
      host(client, () => usePrefetchQuery())({ key, queryFn });
    },
  ],
  [
    'prefetchQueryProps',
    (client, key, queryFn) => {
      prefetchQueryProps({ key, queryFn }, client).onFocus();
    },
  ],
  [
    'useQueryCache().prefetch',
    (client, key, queryFn) => {
      void host(client, () => useQueryCache())
        .prefetch({ key, queryFn })
        .catch(() => undefined);
    },
  ],
  [
    'useAppLazyQuery().fetch',
    (client, key, queryFn) => {
      void host(client, () => useAppLazyQuery({ endpoint: { key, queryFn } }))
        .fetch()
        .catch(() => undefined);
    },
  ],
];

describe('every query entry point is bound to the session lifetime', () => {
  it.each(entryPoints)('%s drops a fetch that crosses a session change', async (name, start) => {
    const client = createQueryClient();
    cleanup.push(() => client.dispose());
    const pending = deferred<Result<string, ApiFailure>>();
    const signals: Array<AbortSignal> = [];
    // The first call is session A's, held open; a live observer rebinds and asks again as session B.
    const queryFn: Fetcher = ({ signal }) => {
      signals.push(signal);
      return signals.length === 1 ? pending.promise : Promise.resolve(R.ok('bob'));
    };
    start(client, ['private'], queryFn);
    await flushPromises();
    expect(signals).toHaveLength(1);
    expect(signals[0]?.aborted).toBe(false);

    client.invalidateSession();
    expect(signals[0]?.aborted).toBe(true);
    pending.resolve(R.ok('alice'));
    await flushPromises();

    const rebinds = name === 'useAppQueries' || name === 'useAppSuspenseQuery';
    expect(client.getQueryData(['private'])).toBe(rebinds ? 'bob' : undefined);
  });

  it.each(entryPoints.filter(([name]) => name !== 'useAppQueries' && name !== 'useAppSuspenseQuery'))(
    '%s never runs a fetch that a session change overtook in the same tick',
    async (_name, start) => {
      const client = createQueryClient();
      cleanup.push(() => client.dispose());
      const queryFn = vi.fn<Fetcher>(async () => R.ok('alice'));
      start(client, ['private'], queryFn);
      client.invalidateSession();
      await flushPromises();

      expect(queryFn).not.toHaveBeenCalled();
      expect(client.getQueryData(['private'])).toBeUndefined();
    },
  );

  it.each(entryPoints)('%s never runs a fetch on a disposed client', async (_name, start) => {
    const client = createQueryClient();
    const queryFn = vi.fn<Fetcher>(async () => R.ok('alice'));
    client.dispose();
    start(client, ['private'], queryFn);
    await flushPromises();

    expect(queryFn).not.toHaveBeenCalled();
    expect(client.getQueryData(['private'])).toBeUndefined();
  });

  it('useAppSuspenseQuery rebinds to the cleared cache', async () => {
    const client = createQueryClient();
    cleanup.push(() => client.dispose());
    let answer = 'alice';
    const queryFn: Fetcher = async () => R.ok(answer);
    const { data } = await host(client, () => useAppSuspenseQuery({ endpoint: { key: ['private'], queryFn } }));
    expect(data.value).toBe('alice');

    answer = 'bob';
    client.invalidateSession();
    await flushPromises();

    expect(data.value).toBe('bob');
  });

  it('useAppQueries rebinds to the cleared cache', async () => {
    const client = createQueryClient();
    cleanup.push(() => client.dispose());
    let answer = 'alice';
    const queryFn: Fetcher = async () => R.ok(answer);
    const { data } = host(client, () => useAppQueries({ endpoints: [{ key: ['private'], queryFn }] }));
    await flushPromises();
    expect(data.value).toEqual(['alice']);

    answer = 'bob';
    client.invalidateSession();
    await flushPromises();

    expect(data.value).toEqual(['bob']);
  });

  it('useAppQueries forwards meta', async () => {
    const onError = vi.fn();
    const client = createQueryClient({ onError });
    cleanup.push(() => client.dispose());
    const failing: Fetcher = async () => R.fail(ApiFailureFactory.create('protocol'));
    const { errors } = host(client, () =>
      useAppQueries({ endpoints: [{ key: ['quiet'], queryFn: failing }], meta: { suppressGlobalError: true } }),
    );
    await flushPromises();

    expect(errors.value).toHaveLength(1);
    expect(onError).not.toHaveBeenCalled();
  });

  it('useAppQueries still reports a failure without meta', async () => {
    const onError = vi.fn();
    const client = createQueryClient({ onError });
    cleanup.push(() => client.dispose());
    const failing: Fetcher = async () => R.fail(ApiFailureFactory.create('protocol'));
    const { errors } = host(client, () => useAppQueries({ endpoints: [{ key: ['loud'], queryFn: failing }] }));
    await flushPromises();

    expect(errors.value).toHaveLength(1);
    expect(onError).toHaveBeenCalledTimes(1);
  });
});
