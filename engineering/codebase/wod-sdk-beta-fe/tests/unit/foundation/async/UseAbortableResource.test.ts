import { describe, expect, it } from 'vitest';
import { effectScope, nextTick, ref } from 'vue';
import { deferred, useAbortableResource } from '@src/foundation/async';
import { ResultExtensions, type Result } from '@src/foundation/results';

/** One pending load the test settles by hand. */
function loader() {
  const calls: Array<{ source: number; signal: AbortSignal; settle: (result: Result<string, string>) => void }> = [];
  const load = (source: number, signal: AbortSignal): Promise<Result<string, string>> => {
    const pending = deferred<Result<string, string>>();
    calls.push({ source, signal, settle: pending.resolve });
    return pending.promise;
  };
  return { calls, load };
}

describe('useAbortableResource', () => {
  it('loads at once, then exposes the value and clears pending', async () => {
    const { calls, load } = loader();
    const scope = effectScope();
    const resource = scope.run(() => useAbortableResource(() => 1, load))!;
    expect(resource.isPending.value).toBe(true);
    expect(calls[0]!.source).toBe(1);

    calls[0]!.settle(ResultExtensions.ok('one'));
    await nextTick();
    expect(resource.value.value).toBe('one');
    expect(resource.isPending.value).toBe(false);
    scope.stop();
  });

  it('is latest-wins: a source change aborts the previous load and drops its late answer', async () => {
    const { calls, load } = loader();
    const source = ref(1);
    const scope = effectScope();
    const resource = scope.run(() => useAbortableResource(source, load))!;

    source.value = 2;
    await nextTick();
    expect(calls[0]!.signal.aborted).toBe(true);

    calls[1]!.settle(ResultExtensions.ok('two'));
    calls[0]!.settle(ResultExtensions.ok('one'));
    await nextTick();
    expect(resource.value.value).toBe('two');
    scope.stop();
  });

  it('reports a failure, keeps the last value, and reload retries', async () => {
    const { calls, load } = loader();
    const scope = effectScope();
    const resource = scope.run(() => useAbortableResource(() => 1, load))!;
    calls[0]!.settle(ResultExtensions.ok('one'));
    await nextTick();

    const again = resource.reload();
    calls[1]!.settle(ResultExtensions.fail('boom'));
    await again;
    expect(resource.failure.value).toBe('boom');
    expect(resource.value.value).toBe('one');

    const third = resource.reload();
    expect(resource.failure.value).toBe('boom');
    expect(resource.isPending.value).toBe(true);
    calls[2]!.settle(ResultExtensions.ok('three'));
    await third;
    expect(resource.value.value).toBe('three');
    expect(resource.failure.value).toBeNull();
    scope.stop();
  });

  it('drops the failure of the source before, and keeps the last value, once the source changes', async () => {
    const { calls, load } = loader();
    const source = ref(1);
    const scope = effectScope();
    const resource = scope.run(() => useAbortableResource(source, load))!;
    calls[0]!.settle(ResultExtensions.ok('one'));
    await nextTick();
    void resource.reload();
    calls[1]!.settle(ResultExtensions.fail('1 not found'));
    await nextTick();
    expect(resource.failure.value).toBe('1 not found');

    source.value = 2;
    await nextTick();
    expect([resource.failure.value, resource.value.value, resource.isPending.value]).toEqual([null, 'one', true]);
    scope.stop();
  });

  it('aborts on scope dispose and ignores the late answer', async () => {
    const { calls, load } = loader();
    const scope = effectScope();
    const resource = scope.run(() => useAbortableResource(() => 1, load))!;
    scope.stop();
    expect(calls[0]!.signal.aborted).toBe(true);
    expect(resource.isPending.value).toBe(false);

    calls[0]!.settle(ResultExtensions.ok('late'));
    await nextTick();
    expect(resource.value.value).toBeNull();
  });
});
