import { afterEach, describe, expect, it, vi } from 'vitest';
import { readOnlineStatus, subscribeOnline } from '@src/foundation/device/OnlineStatus';

afterEach(() => vi.unstubAllGlobals());

describe('online status', () => {
  it('is online unless the navigator says it is not', () => {
    vi.stubGlobal('navigator', undefined);
    expect(readOnlineStatus()).toBe(true);
    vi.stubGlobal('navigator', {});
    expect(readOnlineStatus()).toBe(true);
    vi.stubGlobal('navigator', { onLine: false });
    expect(readOnlineStatus()).toBe(false);
  });

  it('reports both events and detaches once', () => {
    const target = new EventTarget();
    const remove = vi.spyOn(target, 'removeEventListener');
    vi.stubGlobal('window', target);
    const seen: Array<boolean> = [];
    const dispose = subscribeOnline((online) => seen.push(online));
    target.dispatchEvent(new Event('offline'));
    target.dispatchEvent(new Event('online'));
    dispose();
    dispose();
    target.dispatchEvent(new Event('offline'));
    expect(seen).toEqual([false, true]);
    expect(remove).toHaveBeenCalledTimes(2);
  });

  it('does nothing without a window', () => {
    vi.stubGlobal('window', undefined);
    expect(() => subscribeOnline(() => undefined)()).not.toThrow();
  });
});
