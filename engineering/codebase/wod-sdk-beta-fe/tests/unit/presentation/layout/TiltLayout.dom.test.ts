import { describe, expect, it, vi } from 'vitest';
import { nextTick } from 'vue';
import { mount } from '@vue/test-utils';
import { TiltLayout } from '@src/presentation/layout';
import { settle } from '../../../support/Async';

/** Answers every media query with `matches`, which is how the reduced motion preference is read. */
function preferReducedMotion(matches: boolean): void {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches,
    media: query,
    onchange: null,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    addListener: () => undefined,
    removeListener: () => undefined,
    dispatchEvent: () => false,
  }));
}

/** Mounts the layout over a 200 x 100 box, so a pointer position reads as a share of it. */
async function render(props: Record<string, unknown> = {}, attrs: Record<string, unknown> = {}) {
  const wrapper = mount(TiltLayout, { props, attrs, slots: { default: () => 'Card' }, attachTo: document.body });
  const element = wrapper.element as HTMLElement;
  vi.spyOn(element, 'getBoundingClientRect').mockReturnValue({ left: 0, top: 0, width: 200, height: 100 } as DOMRect);
  await settle();
  const move = async (clientX: number, clientY: number): Promise<void> => {
    element.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, clientX, clientY }));
    await nextTick();
  };
  const leave = async (): Promise<void> => {
    element.dispatchEvent(new PointerEvent('pointerleave'));
    await nextTick();
  };
  return { wrapper, element, move, leave };
}

describe('TiltLayout', () => {
  it('tilts toward the pointer and rests again when it leaves', async () => {
    preferReducedMotion(false);
    const { element, move, leave } = await render({ maxAngle: 10, scale: 1.1 });

    await move(200, 0);
    expect(element.style.transform).toBe('rotateX(10deg) rotateY(10deg) scale(1.1)');

    await leave();
    expect(element.style.transform).toBe('rotateX(0) rotateY(0) scale(1)');
    expect(element.style.perspective).toBe('800px');
  });

  it('draws the glare only while tilted', async () => {
    preferReducedMotion(false);
    const { wrapper, move, leave } = await render({ hasGlare: true });
    expect(wrapper.find('[aria-hidden]').exists()).toBe(false);

    await move(50, 25);
    expect(wrapper.find('[aria-hidden]').exists()).toBe(true);

    await leave();
    expect(wrapper.find('[aria-hidden]').exists()).toBe(false);
  });

  it('stays still under reduced motion', async () => {
    preferReducedMotion(true);
    const { wrapper, element, move } = await render({ hasGlare: true });

    await move(200, 0);
    expect(element.style.transform).toBe('rotateX(0) rotateY(0) scale(1)');
    expect(wrapper.find('[aria-hidden]').exists()).toBe(false);
  });

  it('keeps the caller style, listener and element tag', async () => {
    preferReducedMotion(false);
    const onPointermove = vi.fn();
    const { element, move } = await render({ as: 'section' }, { style: 'perspective: 100px', onPointermove });

    await move(100, 50);
    expect(element.tagName).toBe('SECTION');
    expect(element.style.perspective).toBe('100px');
    expect(onPointermove).toHaveBeenCalledTimes(1);
  });
});
