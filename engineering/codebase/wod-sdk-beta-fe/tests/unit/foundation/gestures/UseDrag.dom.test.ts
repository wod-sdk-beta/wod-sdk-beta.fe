import { afterEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h, nextTick, shallowRef } from 'vue';
import { mount, type VueWrapper } from '@vue/test-utils';
import { useDrag } from '@src/foundation/gestures';

const wrappers: VueWrapper[] = [];
afterEach(() => {
  wrappers.splice(0).forEach((wrapper) => wrapper.unmount());
  document.body.innerHTML = '';
});

const PointerId = 7;

/** Mounts an element under `useDrag` with capture spied and reported held, so a release is reachable. */
async function mountDrag() {
  const Harness = defineComponent({
    setup() {
      const element = shallowRef<HTMLElement | null>(null);
      useDrag(element, {});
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
