import { describe, expect, it, vi } from 'vitest';
import { combineSignals } from '@src/foundation/async';

describe('combineSignals', () => {
  it('aborts with the first reason and releases every listener', () => {
    const first = new AbortController();
    const second = new AbortController();
    const release = vi.spyOn(second.signal, 'removeEventListener');
    const combined = combineSignals(first.signal, null, second.signal, undefined);
    expect(combined.signal.aborted).toBe(false);
    first.abort('first');
    second.abort('second');
    expect(combined.signal.reason).toBe('first');
    expect(release).toHaveBeenCalledWith('abort', expect.any(Function));
  });

  it('takes the reason of a signal that is already aborted', () => {
    const later = new AbortController();
    const listen = vi.spyOn(later.signal, 'addEventListener');
    const combined = combineSignals(AbortSignal.abort('early'), later.signal);
    expect(combined.signal.reason).toBe('early');
    expect(listen).not.toHaveBeenCalled();
  });

  it('stops following its sources once disposed', () => {
    const source = new AbortController();
    const combined = combineSignals(source.signal);
    combined.dispose();
    source.abort();
    expect(combined.signal.aborted).toBe(false);
  });
});
