import { mount } from '@vue/test-utils';
import { defineComponent, h, nextTick, shallowRef } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useBreakpoint, type BreakpointScale } from '@src/foundation/device';
import { useLongPress } from '@src/foundation/gestures';
import { useTypeahead } from '@src/foundation/selection';
import { usePolling } from '@src/foundation/net';
import { useUploadQueue } from '@src/foundation/uploads';

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('browser hook scale and ownership', () => {
  it('observes every valid breakpoint and releases removed queries', async () => {
    const listeners = new Set<unknown>();
    const matchMedia = vi.fn((query: string) => ({
      matches: Number(/\d+/.exec(query)?.[0]) <= 150,
      addEventListener: (_: string, handler: unknown) => listeners.add(handler),
      removeEventListener: (_: string, handler: unknown) => listeners.delete(handler),
    }));
    vi.stubGlobal('matchMedia', matchMedia);
    const scale = shallowRef<BreakpointScale>(
      Object.fromEntries(Array.from({ length: 10 }, (_, i) => ['b' + i, i * 100])),
    );
    const wrapper = mount(
      defineComponent({
        setup() {
          const active = useBreakpoint(scale);
          return () => h('span', active.value ?? 'none');
        },
      }),
    );
    await nextTick();
    expect(wrapper.text()).toBe('b1');
    expect(listeners.size).toBe(10);
    scale.value = { small: 0, large: 1000 };
    await nextTick();
    expect(wrapper.text()).toBe('small');
    expect(listeners.size).toBe(2);
    expect(matchMedia).toHaveBeenCalledTimes(12);
    wrapper.unmount();
    expect(listeners.size).toBe(0);
  });

  it('awaits a direct async polling callback before scheduling another tick', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] });
    let resolve!: () => void;
    const pending = new Promise<void>((accept) => {
      resolve = accept;
    });
    const work = vi.fn(() => pending);
    const onError = vi.fn();
    const wrapper = mount(
      defineComponent({
        setup() {
          usePolling(work, {
            immediate: true,
            intervalMs: 10,
            pauseWhenHidden: false,
            pauseWhenOffline: false,
            onError,
          });
          return () => h('span');
        },
      }),
    );
    await vi.advanceTimersByTimeAsync(100);
    expect(work).toHaveBeenCalledTimes(1);
    expect(onError).not.toHaveBeenCalled();
    resolve();
    await vi.advanceTimersByTimeAsync(10);
    expect(work).toHaveBeenCalledTimes(2);
    wrapper.unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('aborts owned uploads on unmount without starting queued files', async () => {
    const signals: Array<AbortSignal> = [];
    const upload = vi.fn((_file: File, context: { signal: AbortSignal }) => {
      signals.push(context.signal);
      return new Promise<void>((resolve) => context.signal.addEventListener('abort', () => resolve(), { once: true }));
    });
    const wrapper = mount(
      defineComponent({
        setup() {
          const queue = useUploadQueue({ transport: { upload }, concurrency: 1, retry: false });
          queue.add([new File(['x'], 'a'), new File(['x'], 'b')]);
          return () => h('span');
        },
      }),
    );
    wrapper.unmount();
    await Promise.resolve();
    expect(signals[0]?.aborted).toBe(true);
    expect(upload).toHaveBeenCalledTimes(1);
  });
  it('does not cancel a held pointer when another pointer lifts', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const held = vi.fn();
    const target = document.createElement('div');
    const wrapper = mount(
      defineComponent({
        setup() {
          useLongPress(target, held, { delayMs: 500 });
          return () => h('span');
        },
      }),
    );
    await nextTick();
    target.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 1, clientX: 0, clientY: 0 }));
    window.dispatchEvent(new PointerEvent('pointerup', { pointerId: 2 }));
    await vi.advanceTimersByTimeAsync(500);
    expect(held).toHaveBeenCalledOnce();
    wrapper.unmount();
  });

  it('ignores input method composition in typeahead', () => {
    const onMatch = vi.fn();
    const wrapper = mount(
      defineComponent({
        setup() {
          const typeahead = useTypeahead({ items: ['alpha'], getLabel: (item: string) => item, onMatch });
          expect(typeahead.onKeydown(new KeyboardEvent('keydown', { key: 'a', isComposing: true }))).toBe(false);
          return () => h('span');
        },
      }),
    );
    expect(onMatch).not.toHaveBeenCalled();
    wrapper.unmount();
  });
});
