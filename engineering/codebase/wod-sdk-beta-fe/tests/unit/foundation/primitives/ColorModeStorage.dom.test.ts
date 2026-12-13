import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { defineComponent, h, nextTick } from 'vue';
import {
  ColorMode,
  ColorModeProvider,
  ColorModeStorageKey,
  useColorMode,
  type ColorModeContextValue,
} from '@src/foundation/primitives/colorModeProvider';
import { memoryStorageBroker, type StorageBroker } from '@src/foundation/storage';

const StorageKey = 'test.color-mode';

/** Stubs the OS preference as light, so only storage can make the mode dark. */
function preferLight(): void {
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => ({
      matches: false,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  );
}

/** Mounts a provider with the given props and returns its context. */
function mountProvider(props: Record<string, unknown>): { context: ColorModeContextValue; unmount: () => void } {
  let context: ColorModeContextValue | undefined;
  const Probe = defineComponent({
    setup() {
      context = useColorMode();
      return () => h('span');
    },
  });
  const wrapper = mount(
    defineComponent({
      setup: () => () => h(ColorModeProvider, props, () => h(Probe)),
    }),
  );
  return { context: context!, unmount: () => wrapper.unmount() };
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

beforeEach(() => {
  preferLight();
  localStorage.clear();
});

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

describe('color mode storage', () => {
  it('reads and writes the mode through the broker prop', async () => {
    const broker = memoryStorageBroker();
    broker.write(StorageKey, 'dark');
    const { context, unmount } = mountProvider({ defaultMode: ColorMode.Light, storageKey: StorageKey, broker });
    await nextTick();
    expect(context.mode).toBe(ColorMode.Dark);

    context.setMode(ColorMode.Light);
    expect(broker.read(StorageKey)).toBe('light');
    context.followSystem();
    expect(broker.read(StorageKey)).toBe('system');
    expect(localStorage.getItem(StorageKey)).toBeNull();
    unmount();
  });

  it('follows a mode another tab writes', async () => {
    const broker = sharedBroker();
    const { context, unmount } = mountProvider({ defaultMode: ColorMode.Light, storageKey: StorageKey, broker });
    await nextTick();
    expect(context.mode).toBe(ColorMode.Light);
    expect(broker.subscribers).toBe(1);

    broker.write(StorageKey, 'dark');
    broker.fire();
    await nextTick();
    expect(context.mode).toBe(ColorMode.Dark);
    expect(context.followsSystem).toBe(false);

    broker.write(StorageKey, 'system');
    broker.fire();
    await nextTick();
    expect(context.followsSystem).toBe(true);
    expect(context.mode).toBe(ColorMode.Light);

    unmount();
    expect(broker.subscribers).toBe(0);
  });

  it('the default broker keeps the wod-color-mode key', async () => {
    localStorage.setItem(ColorModeStorageKey, 'dark');
    const { context, unmount } = mountProvider({});
    await nextTick();
    expect(ColorModeStorageKey).toBe('wod-color-mode');
    expect(context.mode).toBe(ColorMode.Dark);

    context.setMode(ColorMode.Light);
    expect(localStorage.getItem('wod-color-mode')).toBe('light');
    context.followSystem();
    expect(localStorage.getItem('wod-color-mode')).toBe('system');
    unmount();
  });
});
