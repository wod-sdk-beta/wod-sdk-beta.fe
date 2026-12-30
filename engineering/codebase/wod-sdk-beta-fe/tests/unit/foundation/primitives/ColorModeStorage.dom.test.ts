import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { defineComponent, h, nextTick } from 'vue';
import {
  ColorModeProvider,
  ColorModeStorageKey,
  colorModeScript,
  useColorMode,
  type ColorModeContextValue,
  type ColorModeScriptOptions,
} from '@src/foundation/primitives/colorModeProvider';
import { localStorageBroker, memoryBroker, type StorageBroker } from '@src/foundation/storage';
import { ColorMode } from '@src/foundation/styles';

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
  const inner = memoryBroker();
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

/** Runs the pre-paint script on a clean `<html>` and reports whether it made the page dark. */
function scriptMakesDark(options: ColorModeScriptOptions): boolean {
  document.documentElement.classList.remove('dark');
  document.documentElement.style.removeProperty('color-scheme');
  new Function(colorModeScript(options))();
  const isDark = document.documentElement.classList.contains('dark');
  document.documentElement.classList.remove('dark');
  document.documentElement.style.removeProperty('color-scheme');
  return isDark;
}

/** The `storage` event another tab's write to `localStorage` raises in this one. */
function storageEvent(key: string, newValue: string | null): void {
  window.dispatchEvent(new StorageEvent('storage', { key, newValue, storageArea: localStorage }));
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
    const broker = memoryBroker();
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

  it('the default broker adopts a storage event from another tab and returns to the default when the key is removed', async () => {
    const { context, unmount } = mountProvider({ defaultMode: ColorMode.Light });
    await nextTick();
    expect(context.mode).toBe(ColorMode.Light);

    localStorage.setItem(ColorModeStorageKey, 'dark');
    storageEvent(ColorModeStorageKey, 'dark');
    await nextTick();
    expect(context.mode).toBe(ColorMode.Dark);
    expect(context.followsSystem).toBe(false);

    localStorage.removeItem(ColorModeStorageKey);
    storageEvent(ColorModeStorageKey, null);
    await nextTick();
    expect(context.mode).toBe(ColorMode.Light);

    unmount();
    localStorage.setItem(ColorModeStorageKey, 'dark');
    storageEvent(ColorModeStorageKey, 'dark');
    await nextTick();
    expect(context.mode).toBe(ColorMode.Light);
  });

  it('colorModeScript applies the mode the default broker wrote', async () => {
    const { context, unmount } = mountProvider({ defaultMode: ColorMode.Light });
    await nextTick();
    expect(scriptMakesDark({ defaultMode: ColorMode.Light })).toBe(false);

    context.setMode(ColorMode.Dark);
    expect(localStorage.getItem(ColorModeStorageKey)).toBe('dark');
    expect(scriptMakesDark({ defaultMode: ColorMode.Light })).toBe(true);

    context.setMode(ColorMode.Light);
    expect(scriptMakesDark({ defaultMode: ColorMode.Dark })).toBe(false);
    unmount();
  });

  it('a localStorage JSON broker stores the quoted mode and reads a bare stored value as a miss', async () => {
    localStorage.setItem(StorageKey, 'dark');
    const { context, unmount } = mountProvider({
      defaultMode: ColorMode.Light,
      storageKey: StorageKey,
      broker: localStorageBroker,
    });
    await nextTick();
    expect(context.mode).toBe(ColorMode.Light);

    context.setMode(ColorMode.Dark);
    expect(localStorage.getItem(StorageKey)).toBe('"dark"');
    expect(scriptMakesDark({ storageKey: StorageKey, defaultMode: ColorMode.Light })).toBe(false);
    unmount();
  });
});
