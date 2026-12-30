import { describe, expect, it } from 'vitest';
import { effectScope } from 'vue';
import { deferred, useAbortableRequest } from '@src/foundation/async';
import { ResultExtensions, type Result } from '@src/foundation/results';

/** A request whose calls the test settles by hand. */
function request() {
  const calls: Array<{
    args: Array<unknown>;
    signal: AbortSignal;
    settle: (result: Result<string, string>) => void;
    reject: (error: unknown) => void;
  }> = [];
  const call = (signal: AbortSignal, id: number, note: string): Promise<Result<string, string>> => {
    const pending = deferred<Result<string, string>>();
    calls.push({ args: [id, note], signal, settle: pending.resolve, reject: pending.reject });
    return pending.promise;
  };
  const scope = effectScope();
  const state = scope.run(() => useAbortableRequest(call))!;
  return { calls, scope, state };
}

describe('useAbortableRequest', () => {
  it('calls nothing until run, then hands the arguments and a signal on', async () => {
    const { calls, scope, state } = request();
    expect(calls).toHaveLength(0);
    expect(state.isPending.value).toBe(false);

    const run = state.run(7, 'note');
    expect(state.isPending.value).toBe(true);
    expect(calls[0]!.args).toEqual([7, 'note']);
    expect(calls[0]!.signal.aborted).toBe(false);

    calls[0]!.settle(ResultExtensions.ok('seven'));
    await expect(run).resolves.toBe('seven');
    expect(state.value.value).toBe('seven');
    expect(state.isPending.value).toBe(false);
    scope.stop();
  });

  it('keeps only the latest run: the one before is aborted, resolves null and changes nothing', async () => {
    const { calls, scope, state } = request();
    const first = state.run(1, '');
    const second = state.run(2, '');
    expect(calls[0]!.signal.aborted).toBe(true);
    expect(calls[1]!.signal.aborted).toBe(false);

    calls[1]!.settle(ResultExtensions.ok('two'));
    calls[0]!.settle(ResultExtensions.fail('late'));
    await expect(second).resolves.toBe('two');
    await expect(first).resolves.toBeNull();
    expect(state.value.value).toBe('two');
    expect(state.failure.value).toBeNull();
    scope.stop();
  });

  it('changes value and failure only when a run settles: the failure stays while the retry goes', async () => {
    const { calls, scope, state } = request();
    const first = state.run(1, '');
    calls[0]!.settle(ResultExtensions.ok('one'));
    await first;

    const refused = state.run(2, '');
    calls[1]!.settle(ResultExtensions.fail('boom'));
    await expect(refused).resolves.toBeNull();
    expect(state.failure.value).toBe('boom');
    expect(state.value.value).toBe('one');

    const again = state.run(3, '');
    expect(state.failure.value).toBe('boom');
    expect(state.value.value).toBe('one');
    expect(state.isPending.value).toBe(true);
    calls[2]!.settle(ResultExtensions.ok('three'));
    await again;
    expect(state.value.value).toBe('three');
    expect(state.failure.value).toBeNull();
    scope.stop();
  });

  it('reads a thrown rejection as the failure, and ignores the rejection of an aborted call', async () => {
    const { calls, scope, state } = request();
    const thrown = new Error('broken');
    const first = state.run(1, '');
    calls[0]!.reject(thrown);
    await expect(first).resolves.toBeNull();
    expect(state.failure.value).toBe(thrown);
    expect(state.isPending.value).toBe(false);

    const superseded = state.run(2, '');
    void state.run(3, '');
    calls[1]!.reject(new DOMException('aborted', 'AbortError'));
    await expect(superseded).resolves.toBeNull();
    expect(state.failure.value).toBe(thrown);
    expect(state.isPending.value).toBe(true);
    scope.stop();
  });

  it('tells a command without a value from a failed one', async () => {
    const scope = effectScope();
    const command = scope.run(() =>
      useAbortableRequest(async (_signal, accepted: boolean) =>
        accepted ? ResultExtensions.ok<void>(undefined) : ResultExtensions.fail('refused'),
      ),
    )!;
    await expect(command.run(true)).resolves.toBeUndefined();
    await expect(command.run(false)).resolves.toBeNull();
    scope.stop();
  });

  it('aborts the call in flight when its scope is disposed', async () => {
    const { calls, scope, state } = request();
    const run = state.run(1, '');
    scope.stop();
    expect(calls[0]!.signal.aborted).toBe(true);
    expect(state.isPending.value).toBe(false);

    calls[0]!.settle(ResultExtensions.ok('late'));
    await expect(run).resolves.toBeNull();
    expect(state.value.value).toBeNull();
  });
});
