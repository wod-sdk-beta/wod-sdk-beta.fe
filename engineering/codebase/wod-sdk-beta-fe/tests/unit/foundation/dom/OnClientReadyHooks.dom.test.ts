import { flushPromises } from '@vue/test-utils';
import { effectScope } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useCommandRegistryVersion, type CommandRegistry } from '@src/foundation/commands';
import { useWatchPosition } from '@src/foundation/geolocation';
import { useHistoryVersion, type HistoryStore } from '@src/foundation/history';
import { GoogleIdentityStatus, provideGoogleIdentity } from '@src/foundation/oauth';
import { useFullscreen, useOrientation, useWakeLock } from '@src/foundation/screen';
import { memoryStorageBroker, usePersistentState, type StorageBroker } from '@src/foundation/storage';
import { useUploadQueueVersion, type UploadQueue } from '@src/foundation/uploads';

/*
 * Each browser hook below starts through `onClientReady`, so inside a bare `effectScope` (a Pinia setup store, a
 * plain module) it starts at once and `scope.stop()` releases what it started. No component is mounted anywhere here.
 */

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/** A store the version hooks can subscribe to: `bump()` is a mutation, `subscribers` the listeners still attached. */
function fakeStore() {
  let version = 0;
  const listeners = new Set<() => void>();
  return {
    version: () => version,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    bump(): void {
      version += 1;
      for (const listener of [...listeners]) listener();
    },
    get subscribers(): number {
      return listeners.size;
    },
  };
}

/** A memory broker that also reports another tab's write: `fire()` calls every subscriber. */
function sharedBroker(): StorageBroker & { fire(): void; readonly subscribers: number } {
  const inner = memoryStorageBroker();
  const listeners = new Set<() => void>();
  return {
    ...inner,
    subscribe(_key, onChange) {
      listeners.add(onChange);
      return () => listeners.delete(onChange);
    },
    fire: () => {
      for (const listener of [...listeners]) listener();
    },
    get subscribers() {
      return listeners.size;
    },
  };
}

/** The calls a spy on `addEventListener` / `removeEventListener` took for one event type. */
const callsFor = (spy: { mock: { calls: unknown[][] } }, type: string) =>
  spy.mock.calls.filter(([name]) => name === type);

describe('subscription hooks inside an effectScope', () => {
  it('useHistoryVersion subscribes at once, follows the store and unsubscribes with the scope', () => {
    const store = fakeStore();
    const scope = effectScope();
    const version = scope.run(() => useHistoryVersion(store as unknown as HistoryStore))!;
    expect(store.subscribers).toBe(1);
    store.bump();
    expect(version.value).toBe(1);
    scope.stop();
    expect(store.subscribers).toBe(0);
  });

  it('useUploadQueueVersion subscribes at once, follows the queue and unsubscribes with the scope', () => {
    const queue = fakeStore();
    const scope = effectScope();
    const version = scope.run(() => useUploadQueueVersion(queue as unknown as UploadQueue))!;
    expect(queue.subscribers).toBe(1);
    queue.bump();
    expect(version.value).toBe(1);
    scope.stop();
    expect(queue.subscribers).toBe(0);
  });

  it('useCommandRegistryVersion subscribes at once, follows the registry and unsubscribes with the scope', () => {
    const registry = fakeStore();
    const scope = effectScope();
    const version = scope.run(() => useCommandRegistryVersion(registry as unknown as CommandRegistry))!;
    expect(registry.subscribers).toBe(1);
    registry.bump();
    expect(version.value).toBe(1);
    scope.stop();
    expect(registry.subscribers).toBe(0);
  });
});

describe('platform hooks inside an effectScope', () => {
  it('useWatchPosition starts the watch at once and clears it with the scope', () => {
    const watchPosition = vi.fn(() => 7);
    const clearWatch = vi.fn();
    vi.stubGlobal('navigator', { geolocation: { getCurrentPosition: vi.fn(), watchPosition, clearWatch } });
    const scope = effectScope();
    const reading = scope.run(() => useWatchPosition())!;
    expect(watchPosition).toHaveBeenCalledTimes(1);
    expect(reading.value.status).toBe('locating');
    expect(clearWatch).not.toHaveBeenCalled();
    scope.stop();
    expect(clearWatch).toHaveBeenCalledWith(7);
  });

  it('useFullscreen listens for fullscreen changes at once and stops with the scope', () => {
    const add = vi.spyOn(document, 'addEventListener');
    const remove = vi.spyOn(document, 'removeEventListener');
    const scope = effectScope();
    scope.run(() => useFullscreen());
    expect(callsFor(add, 'fullscreenchange')).toHaveLength(1);
    expect(callsFor(remove, 'fullscreenchange')).toHaveLength(0);
    scope.stop();
    expect(callsFor(remove, 'fullscreenchange')).toHaveLength(1);
  });

  it('useWakeLock takes the lock at once and releases it with the scope', async () => {
    const sentinel = {
      released: false,
      release: vi.fn(async () => undefined),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    };
    const request = vi.fn(async () => sentinel);
    vi.stubGlobal('navigator', { wakeLock: { request } });
    const scope = effectScope();
    scope.run(() => useWakeLock(true));
    await flushPromises();
    expect(request).toHaveBeenCalledTimes(1);
    expect(sentinel.release).not.toHaveBeenCalled();
    scope.stop();
    await flushPromises();
    expect(sentinel.release).toHaveBeenCalledTimes(1);
  });

  it('useOrientation reads the orientation at once, follows changes and stops with the scope', () => {
    const orientation = Object.assign(new EventTarget(), { type: 'portrait-primary', angle: 0 });
    vi.stubGlobal('screen', { orientation });
    const scope = effectScope();
    const controls = scope.run(() => useOrientation())!;
    expect(controls.orientation.value).toBe('portrait-primary');

    orientation.type = 'landscape-primary';
    orientation.dispatchEvent(new Event('change'));
    expect(controls.orientation.value).toBe('landscape-primary');

    scope.stop();
    orientation.type = 'portrait-primary';
    orientation.dispatchEvent(new Event('change'));
    expect(controls.orientation.value).toBe('landscape-primary');
  });
});

describe('state hooks inside an effectScope', () => {
  it('usePersistentState hydrates at once, follows another tab and stops with the scope', () => {
    const broker = sharedBroker();
    broker.write('theme', 'stored');
    const scope = effectScope();
    const state = scope.run(() => usePersistentState('theme', 'initial', { broker }))!;
    expect(state.value.value).toBe('stored');
    expect(broker.subscribers).toBe(1);

    broker.write('theme', 'other-tab');
    broker.fire();
    expect(state.value.value).toBe('other-tab');

    scope.stop();
    expect(broker.subscribers).toBe(0);
  });

  it('provideGoogleIdentity initializes at once and goes quiet with the scope', async () => {
    const api = { initialize: vi.fn(), renderButton: vi.fn(), prompt: vi.fn(), disableAutoSelect: vi.fn() };
    vi.stubGlobal('google', { accounts: { id: api } });
    // `provide` has no component to attach to here; Vue says so, and the owner still does its client work.
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const scope = effectScope();
    const identity = scope.run(() => provideGoogleIdentity({ clientId: 'client-id', onCredential: vi.fn() }))!;
    await flushPromises();
    expect(api.initialize).toHaveBeenCalledTimes(1);
    expect(identity.status.value).toBe(GoogleIdentityStatus.Ready);

    scope.stop();
    identity.prompt();
    expect(api.prompt).not.toHaveBeenCalled();
  });
});
