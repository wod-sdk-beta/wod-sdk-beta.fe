import { mount } from '@vue/test-utils';
import { defineComponent, h, nextTick, ref, type MaybeRefOrGetter, type ShallowRef } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { usePermissionState, type PermissionQueryName, type PermissionQueryState } from '@src/foundation/device';

afterEach(() => {
  vi.unstubAllGlobals();
});

type FakeStatus = EventTarget & { state: string };

/** A `PermissionStatus` stand-in: an event target whose `state` the test moves and then announces. */
function fakeStatus(state: string): FakeStatus {
  const status = new EventTarget() as FakeStatus;
  status.state = state;
  return status;
}

/** Moves a status to `state` and fires the browser's `change` event for it. */
function change(status: FakeStatus, state: string): void {
  status.state = state;
  status.dispatchEvent(new Event('change'));
}

function stubPermissions(query: (descriptor: { name: string }) => Promise<unknown>): void {
  vi.stubGlobal('navigator', { permissions: { query } });
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((yes) => {
    resolve = yes;
  });
  return { promise, resolve };
}

/** Mounts a component that calls `usePermissionState(name)` and hands back the state ref it returned. */
function follow(name: MaybeRefOrGetter<PermissionQueryName>) {
  let state!: Readonly<ShallowRef<PermissionQueryState | null>>;
  const wrapper = mount(
    defineComponent({
      setup() {
        state = usePermissionState(name);
        return () => h('span', String(state.value));
      },
    }),
  );
  return { state, wrapper };
}

describe('usePermissionState', () => {
  it('holds null until the first query answers, then the queried state', async () => {
    const status = fakeStatus('prompt');
    const first = deferred<FakeStatus>();
    const query = vi.fn(() => first.promise);
    stubPermissions(query);
    const { state, wrapper } = follow('notifications');
    expect(query).toHaveBeenCalledExactlyOnceWith({ name: 'notifications' });
    expect(state.value).toBeNull();
    first.resolve(status);
    await vi.waitFor(() => expect(state.value).toBe('prompt'));
    await nextTick();
    expect(wrapper.text()).toBe('prompt');
    wrapper.unmount();
  });

  it('follows the status through every change event', async () => {
    const status = fakeStatus('prompt');
    stubPermissions(async () => status);
    const { state, wrapper } = follow('geolocation');
    await vi.waitFor(() => expect(state.value).toBe('prompt'));
    change(status, 'granted');
    expect(state.value).toBe('granted');
    change(status, 'denied');
    expect(state.value).toBe('denied');
    await nextTick();
    expect(wrapper.text()).toBe('denied');
    wrapper.unmount();
  });

  it('answers unsupported where the browser has no Permissions API', async () => {
    vi.stubGlobal('navigator', {});
    const { state, wrapper } = follow('notifications');
    await vi.waitFor(() => expect(state.value).toBe('unsupported'));
    wrapper.unmount();
  });

  it('answers unsupported when the browser refuses the permission name', async () => {
    stubPermissions(async () => {
      throw new TypeError('unknown permission name');
    });
    const { state, wrapper } = follow('accelerometer');
    await vi.waitFor(() => expect(state.value).toBe('unsupported'));
    wrapper.unmount();
  });

  it('removes its change listener when the scope is disposed', async () => {
    const status = fakeStatus('prompt');
    const add = vi.spyOn(status, 'addEventListener');
    const remove = vi.spyOn(status, 'removeEventListener');
    stubPermissions(async () => status);
    const { state, wrapper } = follow('notifications');
    await vi.waitFor(() => expect(state.value).toBe('prompt'));
    expect(add).toHaveBeenCalledExactlyOnceWith('change', expect.any(Function));
    wrapper.unmount();
    expect(remove).toHaveBeenCalledExactlyOnceWith('change', add.mock.calls[0]?.[1]);
    change(status, 'denied');
    expect(state.value).toBe('prompt');
  });

  it('attaches no listener when the scope is disposed before the first answer', async () => {
    const status = fakeStatus('prompt');
    const add = vi.spyOn(status, 'addEventListener');
    const first = deferred<FakeStatus>();
    stubPermissions(() => first.promise);
    const { state, wrapper } = follow('notifications');
    wrapper.unmount();
    first.resolve(status);
    await nextTick();
    await Promise.resolve();
    expect(add).not.toHaveBeenCalled();
    expect(state.value).toBeNull();
  });

  it('resets to null and re-queries when the name changes, and drops the old name', async () => {
    const notifications = fakeStatus('granted');
    const geolocation = fakeStatus('denied');
    const second = deferred<FakeStatus>();
    const query = vi.fn((descriptor: { name: string }) =>
      descriptor.name === 'notifications' ? Promise.resolve(notifications) : second.promise,
    );
    stubPermissions(query);
    const name = ref<PermissionQueryName>('notifications');
    const { state, wrapper } = follow(name);
    await vi.waitFor(() => expect(state.value).toBe('granted'));

    name.value = 'geolocation';
    await nextTick();
    expect(query).toHaveBeenLastCalledWith({ name: 'geolocation' });
    expect(state.value).toBeNull();

    second.resolve(geolocation);
    await vi.waitFor(() => expect(state.value).toBe('denied'));
    change(notifications, 'prompt');
    expect(state.value).toBe('denied');
    change(geolocation, 'granted');
    expect(state.value).toBe('granted');
    wrapper.unmount();
  });
});
