import { afterEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h, nextTick, ref, shallowRef } from 'vue';
import { mount, type VueWrapper } from '@vue/test-utils';
import { useDrag, useLongPress, type DragHandlers, type DragOptions } from '@src/foundation/gestures';

const wrappers: Array<VueWrapper> = [];
afterEach(() => {
  wrappers.splice(0).forEach((wrapper) => wrapper.unmount());
  document.body.innerHTML = '';
});

const PointerId = 7;

/** Mounts an element under `useDrag` with capture spied and reported held, so a release is reachable. */
async function mountDrag(handlers: DragHandlers = {}, options?: () => DragOptions) {
  const Harness = defineComponent({
    setup() {
      const element = shallowRef<HTMLElement | null>(null);
      useDrag(element, handlers, options);
      return () => h('div', { ref: element, 'data-el': '' });
    },
  });
  const wrapper = mount(Harness, { attachTo: document.body });
  wrappers.push(wrapper);
  await nextTick();
  const element = wrapper.get('[data-el]').element as HTMLElement;
  element.setPointerCapture = vi.fn();
  element.hasPointerCapture = vi.fn(() => true);
  const release = vi.fn();
  element.releasePointerCapture = release;
  return { wrapper, element, release };
}

function pointer(type: string): PointerEvent {
  return new PointerEvent(type, {
    bubbles: true,
    cancelable: true,
    button: 0,
    pointerId: PointerId,
    clientX: 5,
    clientY: 5,
  });
}

describe('useDrag pointer capture', () => {
  it('releases capture on pointerup', async () => {
    const { element, release } = await mountDrag();
    element.dispatchEvent(pointer('pointerdown'));
    expect(release).not.toHaveBeenCalled();
    window.dispatchEvent(pointer('pointerup'));
    expect(release).toHaveBeenCalledExactlyOnceWith(PointerId);
  });

  it('releases capture on pointercancel', async () => {
    const { element, release } = await mountDrag();
    element.dispatchEvent(pointer('pointerdown'));
    window.dispatchEvent(pointer('pointercancel'));
    expect(release).toHaveBeenCalledExactlyOnceWith(PointerId);
  });

  it('releases capture when unmounted mid-drag', async () => {
    const { wrapper, element, release } = await mountDrag();
    element.dispatchEvent(pointer('pointerdown'));
    expect(release).not.toHaveBeenCalled();
    wrapper.unmount();
    expect(release).toHaveBeenCalledExactlyOnceWith(PointerId);
  });
});

describe('useDrag options that change during a drag', () => {
  it('ends the drag it started when another option changes', async () => {
    const threshold = ref(0);
    const onDragEnd = vi.fn();
    const { element } = await mountDrag({ onDragEnd }, () => ({ threshold: threshold.value }));
    element.dispatchEvent(pointer('pointerdown'));
    threshold.value = 4;
    await nextTick();
    window.dispatchEvent(pointer('pointerup'));
    expect(onDragEnd).toHaveBeenCalledTimes(1);
  });

  it('drops the drag without an end when it is disabled, and starts no other', async () => {
    const isEnabled = ref(true);
    const handlers = { onDragStart: vi.fn(), onDragEnd: vi.fn() };
    const { element, release } = await mountDrag(handlers, () => ({ isEnabled: isEnabled.value }));
    element.dispatchEvent(pointer('pointerdown'));
    isEnabled.value = false;
    await nextTick();
    window.dispatchEvent(pointer('pointerup'));
    expect(handlers.onDragEnd).not.toHaveBeenCalled();
    expect(release).toHaveBeenCalledExactlyOnceWith(PointerId);
    element.dispatchEvent(pointer('pointerdown'));
    expect(handlers.onDragStart).toHaveBeenCalledTimes(1);
  });
});

describe('useLongPress options that change during a hold', () => {
  /** Mounts an element whose 500 ms hold calls `onHold`. */
  async function mountHold(options: () => { readonly delayMs?: number; readonly isEnabled?: boolean }) {
    const onHold = vi.fn();
    const Harness = defineComponent({
      setup() {
        const element = shallowRef<HTMLElement | null>(null);
        useLongPress(element, onHold, options);
        return () => h('div', { ref: element, 'data-el': '' });
      },
    });
    const wrapper = mount(Harness, { attachTo: document.body });
    wrappers.push(wrapper);
    await nextTick();
    return { element: wrapper.get('[data-el]').element, onHold };
  }

  afterEach(() => {
    vi.useRealTimers();
  });

  it('completes the hold when another option changes', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const delayMs = ref(500);
    const { element, onHold } = await mountHold(() => ({ delayMs: delayMs.value }));
    element.dispatchEvent(pointer('pointerdown'));
    delayMs.value = 600;
    await nextTick();
    vi.advanceTimersByTime(500);
    expect(onHold).toHaveBeenCalledTimes(1);
  });

  it('drops the hold when it is disabled', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const isEnabled = ref(true);
    const { element, onHold } = await mountHold(() => ({ isEnabled: isEnabled.value }));
    element.dispatchEvent(pointer('pointerdown'));
    isEnabled.value = false;
    await nextTick();
    vi.advanceTimersByTime(1_000);
    expect(onHold).not.toHaveBeenCalled();
  });
});
