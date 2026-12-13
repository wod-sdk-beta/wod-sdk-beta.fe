import { afterEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, ref } from 'vue';
import { mount } from '@vue/test-utils';
import {
  localStorageStorageBroker,
  memoryStorageBroker,
  namespacedBroker,
  sessionStorageStorageBroker,
  usePersistentState,
  type PersistentState,
} from '@src/foundation/storage';

/* `dom` project (happy-dom): broker `subscribe` over the real `localStorage` and the window `storage` event. */

afterEach(() => {
  window.localStorage.clear();
});

/** Writes `value` as another tab would and dispatches the event this tab receives. */
function writeFromAnotherTab(key: string, value: string | null): void {
  if (value === null) window.localStorage.removeItem(key);
  else window.localStorage.setItem(key, value);
  window.dispatchEvent(new StorageEvent('storage', { key, newValue: value, storageArea: window.localStorage }));
}

/** Mounts a component that runs `fn` in `setup`. */
function setup(fn: () => void): { unmount: () => void } {
  return mount(
    defineComponent({
      setup() {
        fn();
        return () => null;
      },
    }),
  );
}

describe('StorageBroker.subscribe', () => {
  it('reports another tab writing, removing and clearing the key, and stops after the unsubscribe', () => {
    const onChange = vi.fn();
    const unsubscribe = localStorageStorageBroker.subscribe!('draft', onChange);

    writeFromAnotherTab('draft', '"a"');
    writeFromAnotherTab('draft', null);
    expect(onChange).toHaveBeenCalledTimes(2);

    window.dispatchEvent(new StorageEvent('storage', { key: null, storageArea: window.localStorage }));
    expect(onChange).toHaveBeenCalledTimes(3);

    unsubscribe();
    writeFromAnotherTab('draft', '"b"');
    expect(onChange).toHaveBeenCalledTimes(3);
  });

  it('ignores other keys and the session storage area', () => {
    const onChange = vi.fn();
    const unsubscribe = localStorageStorageBroker.subscribe!('draft', onChange);

    writeFromAnotherTab('other', '"a"');
    window.dispatchEvent(
      new StorageEvent('storage', { key: 'draft', newValue: '"a"', storageArea: window.sessionStorage }),
    );
    expect(onChange).not.toHaveBeenCalled();
    unsubscribe();
  });

  it('is absent on the tab-scoped and in-memory brokers, so nothing syncs there', () => {
    expect(sessionStorageStorageBroker.subscribe).toBeUndefined();
    expect(memoryStorageBroker().subscribe).toBeUndefined();
    expect(namespacedBroker(memoryStorageBroker(), 'app').subscribe).toBeUndefined();
  });

  it('is forwarded by a namespaced broker with the prefixed key', () => {
    const onChange = vi.fn();
    const unsubscribe = namespacedBroker(localStorageStorageBroker, 'app').subscribe!('draft', onChange);

    writeFromAnotherTab('draft', '"a"');
    expect(onChange).not.toHaveBeenCalled();
    writeFromAnotherTab('app:draft', '"a"');
    expect(onChange).toHaveBeenCalledTimes(1);
    unsubscribe();
  });
});

describe('usePersistentState over a subscribing broker', () => {
  it('adopts another tab through a namespaced localStorage broker and falls back to initial on removal', () => {
    let state!: PersistentState<string>;
    const wrapper = setup(() => {
      state = usePersistentState('draft', 'empty', { broker: namespacedBroker(localStorageStorageBroker, 'app') });
    });

    writeFromAnotherTab('app:draft', '"from other tab"');
    expect(state.value.value).toBe('from other tab');

    writeFromAnotherTab('app:draft', null);
    expect(state.value.value).toBe('empty');
    wrapper.unmount();
  });

  it('follows a key swap and detaches on unmount', () => {
    const key = ref('first');
    let state!: PersistentState<string>;
    const wrapper = setup(() => {
      state = usePersistentState(key, 'empty');
    });

    key.value = 'second';
    writeFromAnotherTab('first', '"stale"');
    expect(state.value.value).toBe('empty');
    writeFromAnotherTab('second', '"fresh"');
    expect(state.value.value).toBe('fresh');

    wrapper.unmount();
    writeFromAnotherTab('second', '"after unmount"');
    expect(state.value.value).toBe('fresh');
  });

  it('reads a stored value that decode rejects as initial, from storage and from another tab', () => {
    const isLevel = (stored: unknown): number | undefined =>
      typeof stored === 'number' && stored >= 0 && stored <= 3 ? stored : undefined;
    window.localStorage.setItem('level', '"loud"');
    let state!: PersistentState<number>;
    const wrapper = setup(() => {
      state = usePersistentState<number>('level', 1, { decode: isLevel });
    });

    expect(state.value.value).toBe(1);
    writeFromAnotherTab('level', '2');
    expect(state.value.value).toBe(2);
    writeFromAnotherTab('level', '9');
    expect(state.value.value).toBe(1);
    wrapper.unmount();
  });

  it('treats a throwing decode as a rejection', () => {
    window.localStorage.setItem('level', '2');
    let state!: PersistentState<number>;
    const wrapper = setup(() => {
      state = usePersistentState<number>('level', 1, {
        decode: () => {
          throw new Error('bad shape');
        },
      });
    });

    expect(state.value.value).toBe(1);
    wrapper.unmount();
  });
});
