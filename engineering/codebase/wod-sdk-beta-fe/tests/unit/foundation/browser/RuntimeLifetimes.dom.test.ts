import { flushPromises, mount } from '@vue/test-utils';
import { defineComponent, h, nextTick, shallowRef } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createSyncChannel } from '@src/foundation/channels';
import { useDrag, useLongPress } from '@src/foundation/gestures';
import {
  observeIntersection,
  observeMutation,
  useResizeObserver,
  useIntersectionObserver,
  useMutationObserver,
} from '@src/foundation/observers';
import { useEscape, useHotkeys, useHotkeyMap } from '@src/foundation/shortcuts';
import { memoryBroker } from '@src/foundation/storage';
import { xhrUploadTransport } from '@src/foundation/uploads';
import { useVirtualList, type VirtualList } from '@src/foundation/virtualization';

const wrappers: Array<{ unmount: () => void }> = [];
function setup(fn: () => void) {
  const wrapper = mount(
    defineComponent({
      setup() {
        fn();
        return () => h('div');
      },
    }),
  );
  wrappers.push(wrapper);
  return wrapper;
}
function pointer(target: EventTarget, type: string, button = 0, pointerId = 1) {
  const event = new MouseEvent(type, { button, clientX: 5, clientY: 5 });
  Object.defineProperties(event, { pointerId: { value: pointerId }, pointerType: { value: 'mouse' } });
  target.dispatchEvent(event);
}
afterEach(() => {
  for (const wrapper of wrappers.splice(0)) wrapper.unmount();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('browser hooks lifetime boundaries', () => {
  it('delivers both storage frames when the persisted value has already advanced', () => {
    const broker = memoryBroker();
    const channel = createSyncChannel<string>('burst', { transport: 'storage', broker });
    const messages: Array<string> = [];
    channel.subscribe((message) => messages.push(message));
    const first = { sender: 'sender', seq: 0, timestamp: 1, message: 'first' };
    const second = { sender: 'sender', seq: 1, timestamp: 2, message: 'second' };
    broker.write('wod.sync.burst', second);
    window.dispatchEvent(new StorageEvent('storage', { key: 'wod.sync.burst', newValue: JSON.stringify(first) }));
    window.dispatchEvent(new StorageEvent('storage', { key: 'wod.sync.burst', newValue: JSON.stringify(second) }));
    expect(messages).toEqual(['first', 'second']);
    channel.close();
  });

  it('does not invoke commands or dismissals during IME composition', async () => {
    const escape = vi.fn(),
      hotkey = vi.fn(),
      map = vi.fn();
    setup(() => {
      useEscape(escape);
      useHotkeys('ctrl+enter', hotkey);
      useHotkeyMap({ 'ctrl+k': map });
    });
    await nextTick();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', isComposing: true, bubbles: true }));
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', ctrlKey: true, isComposing: true }));
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, isComposing: true }));
    expect(escape).not.toHaveBeenCalled();
    expect(hotkey).not.toHaveBeenCalled();
    expect(map).not.toHaveBeenCalled();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(escape).toHaveBeenCalledOnce();
  });

  it('cancels an in-flight hold and drag when isEnabled turns off', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const isEnabled = shallowRef(true);
    const element = document.createElement('div');
    const press = vi.fn(),
      start = vi.fn(),
      move = vi.fn(),
      end = vi.fn();
    setup(() => {
      useLongPress(element, press, () => ({ isEnabled: isEnabled.value, delayMs: 20 }));
      useDrag(element, { onDragStart: start, onDragMove: move, onDragEnd: end }, () => ({
        isEnabled: isEnabled.value,
      }));
    });
    await nextTick();
    pointer(element, 'pointerdown');
    expect(start).toHaveBeenCalledOnce();
    isEnabled.value = false;
    await nextTick();
    pointer(window, 'pointermove');
    pointer(window, 'pointerup');
    await vi.advanceTimersByTimeAsync(30);
    expect(press).not.toHaveBeenCalled();
    expect(move).not.toHaveBeenCalled();
    expect(end).not.toHaveBeenCalled();
  });

  it('keeps a hold and a drag under way when their target getter re-runs with the same element', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const tick = shallowRef(0);
    const element = document.createElement('div');
    const target = () => (tick.value < 0 ? null : element);
    const press = vi.fn(),
      end = vi.fn();
    setup(() => {
      useLongPress(target, press, { delayMs: 200 });
      useDrag(target, { onDragEnd: end });
    });
    await nextTick();
    pointer(element, 'pointerdown');
    tick.value = 1;
    await nextTick();
    await vi.advanceTimersByTimeAsync(200);
    pointer(window, 'pointerup');
    expect(press).toHaveBeenCalledOnce();
    expect(end).toHaveBeenCalledOnce();
  });

  it('keeps a mutation record that is still queued when the getters re-run with the same answer', async () => {
    const tick = shallowRef(0);
    const element = document.createElement('div');
    const changed = vi.fn();
    setup(() =>
      useMutationObserver(
        () => (tick.value < 0 ? null : element),
        changed,
        () => ({ isEnabled: tick.value >= 0 }),
      ),
    );
    await nextTick();
    // The update is queued first, so it runs while the observer still holds the record.
    tick.value = 1;
    element.append(document.createElement('p'));
    await flushPromises();
    await new Promise((resolve) => setTimeout(resolve));
    expect(changed).toHaveBeenCalledOnce();
  });

  it('observes an element once while its getters answer the same', async () => {
    const observed: Array<Node> = [];
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe(node: Node) {
          observed.push(node);
        }
        disconnect() {}
      },
    );
    const tick = shallowRef(0);
    const element = document.createElement('div');
    setup(() =>
      useResizeObserver(
        () => (tick.value < 0 ? null : element),
        vi.fn(),
        () => tick.value >= 0,
      ),
    );
    await nextTick();
    tick.value = 1;
    await nextTick();
    expect(observed).toEqual([element]);
  });

  it('ignores secondary-button gestures', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const element = document.createElement('div');
    const start = vi.fn(),
      press = vi.fn();
    setup(() => {
      useLongPress(element, press, { delayMs: 20 });
      useDrag(element, { onDragStart: start });
    });
    await nextTick();
    pointer(element, 'pointerdown', 2, 1);
    pointer(element, 'pointerdown', 2, 2);
    await vi.advanceTimersByTimeAsync(30);
    expect(press).not.toHaveBeenCalled();
    expect(start).not.toHaveBeenCalled();
  });

  it('drops queued intersection and mutation callbacks after disposal', () => {
    let intersection!: IntersectionObserverCallback, mutation!: MutationCallback;
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(callback: IntersectionObserverCallback) {
          intersection = callback;
        }
        observe() {}
        disconnect() {}
      },
    );
    vi.stubGlobal(
      'MutationObserver',
      class {
        constructor(callback: MutationCallback) {
          mutation = callback;
        }
        observe() {}
        disconnect() {}
      },
    );
    const first = vi.fn(),
      second = vi.fn();
    const element = document.createElement('div');
    const offFirst = observeIntersection(element, first),
      offSecond = observeMutation(element, second);
    offFirst();
    offSecond();
    intersection([{ target: element } as unknown as IntersectionObserverEntry], {} as IntersectionObserver);
    mutation([], {} as MutationObserver);
    expect(first).not.toHaveBeenCalled();
    expect(second).not.toHaveBeenCalled();
  });

  it('drops a stale resize callback after a target is replaced', async () => {
    const callbacks: Array<ResizeObserverCallback> = [];
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback: ResizeObserverCallback) {
          callbacks.push(callback);
        }
        observe() {}
        disconnect() {}
      },
    );
    const first = document.createElement('div');
    const target = shallowRef(first);
    const changed = vi.fn();
    setup(() => useResizeObserver(target, changed));
    await nextTick();
    target.value = document.createElement('div');
    await nextTick();
    callbacks[0]!([{ target: first } as unknown as ResizeObserverEntry], {} as ResizeObserver);
    expect(changed).not.toHaveBeenCalled();
    callbacks[1]!([{ target: target.value } as unknown as ResizeObserverEntry], {} as ResizeObserver);
    expect(changed).toHaveBeenCalledOnce();
  });

  it('drops intersection entries for a removed target and a disconnected observer', async () => {
    const observers: Array<{ callback: IntersectionObserverCallback; self: IntersectionObserver }> = [];
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(callback: IntersectionObserverCallback) {
          observers.push({ callback, self: this as unknown as IntersectionObserver });
        }
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
    const first = document.createElement('div'),
      second = document.createElement('div');
    const targets = shallowRef([first]);
    const isEnabled = shallowRef(true);
    const changed = vi.fn();
    setup(() => useIntersectionObserver(targets, changed, () => ({ isEnabled: isEnabled.value })));
    await nextTick();
    targets.value = [second];
    await nextTick();
    const previous = observers[0]!;
    previous.callback([{ target: first } as unknown as IntersectionObserverEntry], previous.self);
    expect(changed).not.toHaveBeenCalled();
    previous.callback([{ target: second } as unknown as IntersectionObserverEntry], previous.self);
    expect(changed).toHaveBeenCalledOnce();
    isEnabled.value = false;
    await nextTick();
    previous.callback([{ target: second } as unknown as IntersectionObserverEntry], previous.self);
    expect(changed).toHaveBeenCalledOnce();
  });

  it('observes mutations by default and only while isEnabled', async () => {
    const observed: Array<Node> = [];
    let disconnects = 0;
    vi.stubGlobal(
      'MutationObserver',
      class {
        observe(node: Node) {
          observed.push(node);
        }
        disconnect() {
          disconnects += 1;
        }
      },
    );
    const gated = document.createElement('div'),
      plain = document.createElement('div');
    const isEnabled = shallowRef(false);
    setup(() => {
      useMutationObserver(gated, vi.fn(), () => ({ isEnabled: isEnabled.value }));
      useMutationObserver(plain, vi.fn());
    });
    await nextTick();
    expect(observed).toEqual([plain]);
    isEnabled.value = true;
    await nextTick();
    expect(observed).toEqual([plain, gated]);
    isEnabled.value = false;
    await nextTick();
    expect(disconnects).toBe(1);
  });

  it('retains measured sizes by item key when the data reorders', async () => {
    const keys = shallowRef(['a', 'b']);
    const isHorizontal = shallowRef(false);
    let list!: VirtualList;
    setup(() => {
      list = useVirtualList({
        count: () => keys.value.length,
        getKey: (index) => keys.value[index]!,
        estimateSize: () => 10,
        initialViewportSize: 100,
        isHorizontal,
      });
    });
    list.measureItem(0, 30);
    expect(list.virtualItems.value.map((item) => item.size)).toEqual([30, 10]);
    keys.value = ['b', 'a'];
    await nextTick();
    expect(list.virtualItems.value.map((item) => [item.key, item.size])).toEqual([
      ['b', 10],
      ['a', 30],
    ]);
    isHorizontal.value = true;
    await nextTick();
    expect(list.totalSize.value).toBe(20);
  });

  it('reads a batch of measured rows against one build of the offsets', async () => {
    const element = document.createElement('div');
    Object.defineProperty(element, 'clientHeight', { value: 100 });
    element.scrollTop = 200;
    let reads = 0;
    const count = shallowRef(100);
    let list!: VirtualList;
    setup(() => {
      list = useVirtualList({ count, estimateSize: () => (reads++, 10), target: element });
    });
    await nextTick();
    expect(list.totalSize.value).toBe(1000);
    reads = 0;
    list.measureItem(0, 15);
    list.measureItem(1, 18);
    /* Row 19 ends on the fold before the batch: it owes its growth whichever rows were measured first. */
    list.measureItem(19, 30);
    list.measureItem(0.5, 90);
    list.measureItem(100, 90);
    expect(reads).toBe(0);
    expect(list.totalSize.value).toBe(1033);
    expect(reads).toBe(97);
    await nextTick();
    expect(element.scrollTop).toBe(233);
    list.measureItem(0, 25);
    await nextTick();
    expect(element.scrollTop).toBe(243);
    /* A row added inside a batch is measured against a new build, not dropped as out of range. */
    list.measureItem(0, 26);
    count.value = 101;
    list.measureItem(100, 40);
    expect(list.totalSize.value).toBe(1084);
  });

  it('removes an upload abort listener if sending fails synchronously', async () => {
    vi.stubGlobal(
      'XMLHttpRequest',
      class extends EventTarget {
        upload = new EventTarget();
        open() {}
        setRequestHeader() {}
        send() {
          throw new Error('send failed');
        }
      },
    );
    const controller = new AbortController();
    const remove = vi.spyOn(controller.signal, 'removeEventListener');
    await expect(
      xhrUploadTransport({ url: '/upload' }).upload(new File(['x'], 'item'), {
        signal: controller.signal,
        onProgress: vi.fn(),
      }),
    ).rejects.toThrow('send failed');
    expect(remove).toHaveBeenCalledWith('abort', expect.any(Function));
  });
});
