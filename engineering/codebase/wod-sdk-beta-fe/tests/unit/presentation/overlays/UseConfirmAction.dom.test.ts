import { defineComponent, effectScope, h } from 'vue';
import { mount } from '@vue/test-utils';
import { describe, expect, it, vi } from 'vitest';
import { ResultExtensions } from '@src/foundation/results';
import { useConfirmAction, type ConfirmAction } from '@src/presentation/overlays/UseConfirmAction';
import { deferred } from '../../../support/Async';

function setup(run: () => unknown, isOpen = () => true) {
  const onDone = vi.fn<() => void>();
  const onError = vi.fn<(error: unknown) => void>();
  const scope = effectScope();
  const action = scope.run(() => useConfirmAction({ isOpen, run, onDone, onError, isErrorListened: () => true }))!;
  return { ...action, scope, onDone, onError };
}

/** Mounts an action nothing listens to, in a component whose errors reach `errorHandler`. */
function setupUnheard(run: () => unknown) {
  const onError = vi.fn<(error: unknown) => void>();
  const errorHandler = vi.fn<(error: unknown) => void>();
  let action!: ConfirmAction;
  const wrapper = mount(
    defineComponent({
      name: 'AskingSurface',
      setup() {
        action = useConfirmAction({
          isOpen: () => true,
          run,
          onDone: vi.fn(),
          onError,
          isErrorListened: () => false,
        });
        return () => h('div');
      },
    }),
    { global: { config: { errorHandler } } },
  );
  return { ...action, wrapper, onError, errorHandler };
}

describe('useConfirmAction', () => {
  it.each([
    ['nothing', undefined],
    ['a value', 'kept'],
    ['a successful Result', ResultExtensions.ok(null)],
  ])('is done after an action that returns %s, at once or later', async (_name, outcome) => {
    for (const run of [() => outcome, () => Promise.resolve(outcome)]) {
      const { confirm, onDone, onError } = setup(run);
      await confirm();
      expect(onDone).toHaveBeenCalledTimes(1);
      expect(onError).not.toHaveBeenCalled();
    }
  });

  it('reports a throw, a rejection and a failed Result, and is not done', async () => {
    const failure = { type: 'conflict' };
    const outcomes = [
      () => {
        throw failure;
      },
      () => Promise.reject(failure),
      () => ResultExtensions.fail(failure),
      () => Promise.resolve(ResultExtensions.fail(failure)),
    ];
    for (const run of outcomes) {
      const { confirm, isPending, onDone, onError } = setup(run);
      await confirm();
      expect(onError).toHaveBeenCalledExactlyOnceWith(failure);
      expect(onDone).not.toHaveBeenCalled();
      expect(isPending.value).toBe(false);
    }
  });

  it('runs once at a time, and again after it settles', async () => {
    const first = deferred<void>();
    const run = vi.fn<() => unknown>().mockReturnValueOnce(first.promise);
    const { confirm, isPending, onDone } = setup(run);
    const running = confirm();
    expect(isPending.value).toBe(true);
    await confirm();
    expect(run).toHaveBeenCalledTimes(1);

    first.resolve();
    await running;
    expect(isPending.value).toBe(false);
    await confirm();
    expect(run).toHaveBeenCalledTimes(2);
    expect(onDone).toHaveBeenCalledTimes(2);
  });

  it('does not run once its surface is closed', async () => {
    const run = vi.fn();
    const { confirm, onDone } = setup(run, () => false);
    await confirm();
    expect(run).not.toHaveBeenCalled();
    expect(onDone).not.toHaveBeenCalled();
  });

  it('hands a throw nobody listens for to the app, but keeps a failed Result', async () => {
    const failure = new Error('bug');
    const thrown = setupUnheard(() => Promise.reject(failure));
    await thrown.confirm();
    await Promise.resolve();
    expect(thrown.errorHandler).toHaveBeenCalledTimes(1);
    expect(thrown.errorHandler.mock.calls[0]![0]).toBe(failure);
    expect(thrown.isPending.value).toBe(false);

    const failed = setupUnheard(() => ResultExtensions.fail({ type: 'conflict' }));
    await failed.confirm();
    await Promise.resolve();
    expect(failed.onError).toHaveBeenCalledTimes(1);
    expect(failed.errorHandler).not.toHaveBeenCalled();
  });

  it('warns about a failed Result nothing listens for, naming the component', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const failure = { type: 'conflict' };

    await setup(() => ResultExtensions.fail(failure)).confirm();
    expect(warn).not.toHaveBeenCalled();

    await setupUnheard(() => Promise.resolve(ResultExtensions.fail(failure))).confirm();
    expect(warn).toHaveBeenCalledExactlyOnceWith(expect.stringContaining('[AskingSurface]'), failure);
  });

  it('still hands the app an unheard rejection that lands after its owner is gone', async () => {
    const late = deferred<void>();
    const { confirm, wrapper, onError, errorHandler } = setupUnheard(() => late.promise);
    const running = confirm();
    wrapper.unmount();
    late.reject(new Error('late'));
    await running;
    await Promise.resolve();
    expect(errorHandler).toHaveBeenCalledTimes(1);
    expect(onError).not.toHaveBeenCalled();
  });

  it('drops an outcome that settles after its owner is gone', async () => {
    const late = deferred<void>();
    const { confirm, scope, onDone, onError } = setup(() => late.promise);
    const running = confirm();
    scope.stop();
    late.reject(new Error('late'));
    await running;
    expect(onDone).not.toHaveBeenCalled();
    expect(onError).not.toHaveBeenCalled();
  });
});
