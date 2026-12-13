import { mount } from '@vue/test-utils';
import { defineComponent, effectScope, h, ref } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useSyncChannel } from '@src/foundation/channels';
import { useMediaQuery } from '@src/foundation/device';
import { onClientReady } from '@src/foundation/dom';
import { usePolling } from '@src/foundation/net';
import { memoryStorageBroker } from '@src/foundation/storage';
import { cursorPaging, useLoadMore } from '@src/foundation/virtualization';

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('onClientReady', () => {
  it('runs at once inside an effectScope with no component', () => {
    const ready = vi.fn();
    const scope = effectScope();
    scope.run(() => onClientReady(ready));
    expect(ready).toHaveBeenCalledTimes(1);
    scope.stop();
  });

  it('waits for mount inside a component', () => {
    const seen: string[] = [];
    const wrapper = mount(
      defineComponent({
        setup() {
          onClientReady(() => seen.push('ready'));
          seen.push('setup');
          return () => h('span');
        },
      }),
    );
    expect(seen).toEqual(['setup', 'ready']);
    wrapper.unmount();
  });

  it('useMediaQuery inside an effectScope reports the media state', () => {
    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => ({ matches: true, addEventListener: () => {}, removeEventListener: () => {} })),
    );
    const scope = effectScope();
    const matches = scope.run(() => useMediaQuery('(min-width: 768px)'))!;
    expect(matches.value).toBe(true);
    scope.stop();
  });

  it('usePolling inside an effectScope polls', async () => {
    const fn = vi.fn();
    const scope = effectScope();
    scope.run(() => usePolling(fn, { intervalMs: 100 }));
    await vi.advanceTimersByTimeAsync(250);
    expect(fn).toHaveBeenCalledTimes(2);
    scope.stop();
    await vi.advanceTimersByTimeAsync(500);
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it('useSyncChannel inside an effectScope receives a message', () => {
    const received: string[] = [];
    const scope = effectScope();
    scope.run(() =>
      useSyncChannel<string>('on-client-ready', (message) => received.push(message), {
        transport: 'storage',
        broker: memoryStorageBroker(),
      }),
    );
    const envelope = { sender: 'another-tab', seq: 0, timestamp: 1, message: 'hello' };
    window.dispatchEvent(
      new StorageEvent('storage', { key: 'wod.sync.on-client-ready', newValue: JSON.stringify(envelope) }),
    );
    expect(received).toEqual(['hello']);
    scope.stop();
  });
});

describe('useLoadMore listener', () => {
  interface Item {
    readonly id: number;
  }
  const options = () => ({
    key: (item: Item) => item.id,
    list: ref<HTMLElement | null>(null),
    isWindowed: false,
    source: cursorPaging<Item, number, undefined, { code: string; message: string }>(async () => ({
      ok: true,
      value: { items: [], next: null, total: 0 },
    })),
  });
  const visibilityCalls = (spy: { mock: { calls: unknown[][] } }) =>
    spy.mock.calls.filter(([type]) => type === 'visibilitychange');

  it('useLoadMore with no scope adds no visibilitychange listener', () => {
    const add = vi.spyOn(document, 'addEventListener');
    useLoadMore<Item, number, undefined, { code: string; message: string }>(options());
    expect(visibilityCalls(add)).toHaveLength(0);
  });

  it('useLoadMore in a scope adds its visibilitychange listener and releases it with the scope', () => {
    const add = vi.spyOn(document, 'addEventListener');
    const remove = vi.spyOn(document, 'removeEventListener');
    const scope = effectScope();
    scope.run(() => useLoadMore<Item, number, undefined, { code: string; message: string }>(options()));
    expect(visibilityCalls(add)).toHaveLength(1);
    expect(visibilityCalls(remove)).toHaveLength(0);
    scope.stop();
    expect(visibilityCalls(remove)).toHaveLength(1);
    expect(visibilityCalls(remove)[0]?.[1]).toBe(visibilityCalls(add)[0]?.[1]);
  });
});
