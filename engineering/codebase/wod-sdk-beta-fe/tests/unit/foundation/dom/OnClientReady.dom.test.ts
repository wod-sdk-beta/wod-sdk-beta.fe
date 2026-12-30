import { mount } from '@vue/test-utils';
import { defineComponent, effectScope, h, ref } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { memorySyncHub, useLeaderElection, useSyncChannel } from '@src/foundation/channels';
import {
  provideDeviceTargets,
  useBreakpoint,
  useDeviceClass,
  useMediaQuery,
  useOnlineStatus,
  usePermissionState,
} from '@src/foundation/device';
import { onClientReady } from '@src/foundation/dom';
import { useEventStream, usePolling, useSocket } from '@src/foundation/net';
import { memoryBroker } from '@src/foundation/storage';
import { cursorPaging, useLoadMore } from '@src/foundation/virtualization';

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/** A `matchMedia` stand-in whose every query answers `matches`, recording each listener it was given and taken back. */
function stubMatchMedia(matches: boolean) {
  const add = vi.fn();
  const remove = vi.fn();
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => ({ matches, media: query, addEventListener: add, removeEventListener: remove })),
  );
  return { add, remove };
}

/** Dispatches the `storage` event another tab's write would raise for a sync channel's key. */
function sendFromAnotherTab(name: string, message: string, seq: number): void {
  const envelope = { sender: 'another-tab', seq, timestamp: 1, message };
  window.dispatchEvent(new StorageEvent('storage', { key: `wod.sync.${name}`, newValue: JSON.stringify(envelope) }));
}

describe('onClientReady', () => {
  it('runs at once inside an effectScope with no component', () => {
    const ready = vi.fn();
    const scope = effectScope();
    scope.run(() => onClientReady(ready));
    expect(ready).toHaveBeenCalledTimes(1);
    scope.stop();
  });

  it('waits for mount inside a component', () => {
    const seen: Array<string> = [];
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

  it('useMediaQuery inside an effectScope removes its listener when the scope stops', () => {
    const { add, remove } = stubMatchMedia(false);
    const scope = effectScope();
    scope.run(() => useMediaQuery('(min-width: 768px)'));
    expect(add).toHaveBeenCalledTimes(1);
    expect(remove).not.toHaveBeenCalled();
    scope.stop();
    expect(remove).toHaveBeenCalledTimes(1);
    expect(remove.mock.calls[0]?.[1]).toBe(add.mock.calls[0]?.[1]);
  });

  it('useBreakpoint inside an effectScope tracks the query and releases it with the scope', () => {
    const { add, remove } = stubMatchMedia(true);
    const scope = effectScope();
    const active = scope.run(() => useBreakpoint({ sm: 640, md: 768 }))!;
    expect(active.value).toBe('md');
    expect(add).toHaveBeenCalledTimes(2);
    scope.stop();
    expect(remove).toHaveBeenCalledTimes(2);
  });

  it('useDeviceClass inside an effectScope reports the detected class at once', () => {
    // Every query answers false: below `md`, so the device reads as a phone as soon as the hook starts.
    stubMatchMedia(false);
    const scope = effectScope();
    const state = scope.run(() => useDeviceClass({ scale: { md: 768, lg: 1024 } }))!;
    expect(state.detected.value).toBe('phone');
    expect(state.effective.value).toBe('phone');
    scope.stop();
  });

  it('useOnlineStatus inside an effectScope re-reads the link on start', () => {
    vi.stubGlobal('navigator', { onLine: false });
    const scope = effectScope();
    const online = scope.run(() => useOnlineStatus())!;
    expect(online.value).toBe(false);
    scope.stop();
  });

  it('usePermissionState inside an effectScope reports the state', async () => {
    const status = Object.assign(new EventTarget(), { state: 'granted' });
    vi.stubGlobal('navigator', { permissions: { query: async () => status } });
    const scope = effectScope();
    const state = scope.run(() => usePermissionState('geolocation'))!;
    expect(state.value).toBeNull();
    await vi.advanceTimersByTimeAsync(0);
    expect(state.value).toBe('granted');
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

  it('useSocket inside an effectScope opens its connection and closes it with the scope', () => {
    const connection = {
      readyState: 0,
      send: vi.fn(),
      close: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    };
    const socket = vi.fn(() => connection);
    const scope = effectScope();
    scope.run(() => useSocket('wss://example.test/live', { socket }));
    expect(socket).toHaveBeenCalledTimes(1);
    expect(connection.close).not.toHaveBeenCalled();
    scope.stop();
    expect(connection.close).toHaveBeenCalled();
  });

  it('useEventStream inside an effectScope opens its source and closes it with the scope', () => {
    const source = { readyState: 0, close: vi.fn(), addEventListener: vi.fn(), removeEventListener: vi.fn() };
    const eventSource = vi.fn(() => source);
    const scope = effectScope();
    scope.run(() => useEventStream('https://example.test/events', { eventSource }));
    expect(eventSource).toHaveBeenCalledTimes(1);
    expect(source.close).not.toHaveBeenCalled();
    scope.stop();
    expect(source.close).toHaveBeenCalled();
  });

  it('useSyncChannel inside an effectScope receives a message', () => {
    const received: Array<string> = [];
    const scope = effectScope();
    scope.run(() =>
      useSyncChannel<string>('on-client-ready', (message) => received.push(message), {
        transport: 'storage',
        broker: memoryBroker(),
      }),
    );
    sendFromAnotherTab('on-client-ready', 'hello', 0);
    expect(received).toEqual(['hello']);
    scope.stop();
  });

  it('useSyncChannel inside an effectScope stops receiving after the scope stops', () => {
    const received: Array<string> = [];
    const scope = effectScope();
    scope.run(() =>
      useSyncChannel<string>('on-client-ready-stop', (message) => received.push(message), {
        transport: 'storage',
        broker: memoryBroker(),
      }),
    );
    sendFromAnotherTab('on-client-ready-stop', 'before', 0);
    scope.stop();
    sendFromAnotherTab('on-client-ready-stop', 'after', 1);
    expect(received).toEqual(['before']);
  });

  it('useLeaderElection inside an effectScope joins, leads, and leaves with the scope', async () => {
    const hub = memorySyncHub();
    const scope = effectScope();
    const election = scope.run(() =>
      useLeaderElection('on-client-ready', { channel: hub.channel('on-client-ready') }),
    )!;
    expect(election.id.value).not.toBeNull();
    await vi.advanceTimersByTimeAsync(200);
    expect(election.isLeader.value).toBe(true);
    scope.stop();
    expect(election.isLeader.value).toBe(false);
    expect(election.id.value).toBeNull();
  });

  it('provideDeviceTargets inside an effectScope sets the root attribute and restores it with the scope', () => {
    stubMatchMedia(false);
    // `provide` has no component to attach to here; Vue says so, and the hook still does its client work.
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const root = document.documentElement;
    root.removeAttribute('data-device-class');
    const scope = effectScope();
    const state = scope.run(() => provideDeviceTargets(undefined, { md: 768, lg: 1024 }))!;
    expect(root.getAttribute('data-device-class')).toBe(state.effective.value);
    scope.stop();
    expect(root.hasAttribute('data-device-class')).toBe(false);
  });
});

describe('useLoadMore', () => {
  interface Item {
    readonly id: number;
  }
  type Failure = { code: string; message: string };
  const page = { ok: true, value: { items: [{ id: 1 }, { id: 2 }], next: null, total: 2 } } as const;
  const options = (load = vi.fn(async () => page)) => ({
    key: (item: Item) => item.id,
    list: ref<HTMLElement | null>(null),
    isWindowed: false,
    source: cursorPaging<Item, number, undefined, Failure>(load),
  });
  const visibilityCalls = (spy: { mock: { calls: Array<Array<unknown>> } }) =>
    spy.mock.calls.filter(([type]) => type === 'visibilitychange');

  it('useLoadMore inside an effectScope loads the first page at once', async () => {
    const load = vi.fn(async () => page);
    const scope = effectScope();
    const loader = scope.run(() => useLoadMore<Item, number, undefined, Failure>(options(load)))!;
    await vi.advanceTimersByTimeAsync(0);
    expect(load).toHaveBeenCalledTimes(1);
    expect(loader.items.value).toEqual([{ id: 1 }, { id: 2 }]);
    scope.stop();
  });

  it('useLoadMore with no scope still loads the first page', async () => {
    const load = vi.fn(async () => page);
    const loader = useLoadMore<Item, number, undefined, Failure>(options(load));
    await vi.advanceTimersByTimeAsync(0);
    expect(load).toHaveBeenCalledTimes(1);
    expect(loader.items.value).toEqual([{ id: 1 }, { id: 2 }]);
  });

  it('useLoadMore with no scope adds no visibilitychange listener', () => {
    const add = vi.spyOn(document, 'addEventListener');
    useLoadMore<Item, number, undefined, Failure>(options());
    expect(visibilityCalls(add)).toHaveLength(0);
  });

  it('useLoadMore in a scope adds its visibilitychange listener and releases it with the scope', () => {
    const add = vi.spyOn(document, 'addEventListener');
    const remove = vi.spyOn(document, 'removeEventListener');
    const scope = effectScope();
    scope.run(() => useLoadMore<Item, number, undefined, Failure>(options()));
    expect(visibilityCalls(add)).toHaveLength(1);
    expect(visibilityCalls(remove)).toHaveLength(0);
    scope.stop();
    expect(visibilityCalls(remove)).toHaveLength(1);
    expect(visibilityCalls(remove)[0]?.[1]).toBe(visibilityCalls(add)[0]?.[1]);
  });
});
