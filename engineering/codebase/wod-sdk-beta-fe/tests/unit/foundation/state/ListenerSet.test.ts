import { afterEach, describe, expect, it, vi } from 'vitest';
import { createListenerSet } from '@src/foundation/state/ListenerSet';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const boom = new Error('listener down');
const throwing = (): never => {
  throw boom;
};

describe('the listener set', () => {
  it('calls every listener once with the emitted arguments, until its disposer runs', () => {
    const listeners = createListenerSet<[string, number]>();
    const first = vi.fn();
    const stop = listeners.add(first);
    listeners.add(first);
    listeners.emit('a', 1);
    stop();
    listeners.emit('b', 2);
    expect(first.mock.calls).toEqual([['a', 1]]);
  });

  it('keeps calling the others past a throwing listener and hands its failure to onError', () => {
    const onError = vi.fn();
    const after = vi.fn();
    const listeners = createListenerSet({ onError });
    listeners.add(throwing);
    listeners.add(after);
    expect(() => listeners.emit()).not.toThrow();
    expect(after).toHaveBeenCalledOnce();
    expect(onError).toHaveBeenCalledExactlyOnceWith(boom);
  });

  it('reports an unhandled failure as uncaught, and to the console where the platform cannot', () => {
    const reportError = vi.fn();
    vi.stubGlobal('reportError', reportError);
    const listeners = createListenerSet();
    listeners.add(throwing);
    listeners.emit();
    expect(reportError).toHaveBeenCalledExactlyOnceWith(boom);
    vi.stubGlobal('reportError', undefined);
    const logged = vi.spyOn(console, 'error').mockImplementation(() => {});
    listeners.emit();
    expect(logged).toHaveBeenCalledExactlyOnceWith('A listener threw', boom);
  });

  it('reports the failure of a throwing onError instead of swallowing it', () => {
    const reportError = vi.fn();
    vi.stubGlobal('reportError', reportError);
    const handlerFailure = new Error('handler down');
    const listeners = createListenerSet({
      onError: () => {
        throw handlerFailure;
      },
    });
    listeners.add(throwing);
    expect(() => listeners.emit()).not.toThrow();
    expect(reportError).toHaveBeenCalledExactlyOnceWith(handlerFailure);
  });

  it('walks the listeners subscribed when the emit starts and drops them all on clear', () => {
    const listeners = createListenerSet();
    const late = vi.fn();
    listeners.add(() => listeners.add(late));
    listeners.emit();
    expect(late).not.toHaveBeenCalled();
    listeners.clear();
    listeners.emit();
    expect(late).not.toHaveBeenCalled();
  });
});
