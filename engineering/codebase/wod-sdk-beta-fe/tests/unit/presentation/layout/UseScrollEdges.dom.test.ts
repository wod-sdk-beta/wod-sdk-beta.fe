import { flushPromises, mount } from '@vue/test-utils';
import { describe, expect, it, vi } from 'vitest';
import { defineComponent, h, nextTick, shallowRef } from 'vue';
import { scrollEdgeMask, scrollEdgesOf, useScrollEdges, type ScrollEdgesHandle } from '@src/presentation/layout';

/** A scroller with stubbed measures: a 200px view over `content` px, scrolled where the test says. */
function scroller(content = 600, viewport = 200) {
  const element = document.createElement('div');
  let position = 0;
  let width = content;
  Object.defineProperties(element, {
    scrollWidth: { get: () => width, configurable: true },
    clientWidth: { value: viewport, configurable: true },
    scrollLeft: { get: () => position, configurable: true },
  });
  return {
    element,
    widen: (next: number) => {
      width = next;
    },
    scrollTo(value: number) {
      position = value;
      element.dispatchEvent(new Event('scroll'));
    },
  };
}

function track(element: HTMLElement) {
  let edges!: ScrollEdgesHandle;
  const target = shallowRef<HTMLElement | null>(element);
  const wrapper = mount(
    defineComponent({
      setup() {
        edges = useScrollEdges(target);
        return () => h('div');
      },
    }),
  );
  const sides = () => [edges.hasLeft.value, edges.hasRight.value];
  return { edges, sides, target, wrapper };
}

describe('useScrollEdges', () => {
  it('reports the right side at the start, both midway and the left side at the end', () => {
    const strip = scroller();
    const { sides } = track(strip.element);
    expect(sides()).toEqual([false, true]);

    strip.scrollTo(200);
    expect(sides()).toEqual([true, true]);

    strip.scrollTo(400);
    expect(sides()).toEqual([true, false]);

    strip.scrollTo(0);
    expect(sides()).toEqual([false, true]);
  });

  it('counts a position within a pixel of an end as that end', () => {
    expect(scrollEdgesOf({ scrollLeft: 0.4, clientWidth: 200, scrollWidth: 600 })).toEqual({
      hasLeft: false,
      hasRight: true,
    });
    expect(scrollEdgesOf({ scrollLeft: 399.6, clientWidth: 200, scrollWidth: 600 })).toEqual({
      hasLeft: true,
      hasRight: false,
    });
  });

  it('reads again on a window resize, a new child and when asked', async () => {
    const strip = scroller(200, 200);
    const { edges, sides } = track(strip.element);
    expect(sides()).toEqual([false, false]);

    strip.widen(600);
    window.dispatchEvent(new Event('resize'));
    expect(edges.hasRight.value).toBe(true);

    strip.widen(200);
    edges.update();
    expect(edges.hasRight.value).toBe(false);

    strip.widen(600);
    strip.element.append(document.createElement('span'));
    await vi.waitFor(() => expect(edges.hasRight.value).toBe(true));
  });

  it('reports neither side without an element and follows the element once it is set', async () => {
    const strip = scroller();
    const { sides, target } = track(strip.element);
    target.value = null;
    await nextTick();
    expect(sides()).toEqual([false, false]);

    target.value = strip.element;
    await flushPromises();
    expect(sides()).toEqual([false, true]);
  });

  it('stops listening to the element once its owner unmounts', () => {
    const strip = scroller();
    const { sides, wrapper } = track(strip.element);
    wrapper.unmount();
    strip.scrollTo(400);
    expect(sides()).toEqual([false, true]);
  });
});

describe('scrollEdgeMask', () => {
  it('draws nothing when neither side has more', () => {
    expect(scrollEdgeMask({ hasLeft: false, hasRight: false })).toBeUndefined();
  });

  it('fades the left side, the right side or both, over the size given', () => {
    expect(scrollEdgeMask({ hasLeft: true, hasRight: false }, '2rem')).toBe(
      'linear-gradient(to right, transparent, #000 2rem)',
    );
    expect(scrollEdgeMask({ hasLeft: false, hasRight: true }, '2rem')).toBe(
      'linear-gradient(to right, #000 calc(100% - 2rem), transparent)',
    );
    expect(scrollEdgeMask({ hasLeft: true, hasRight: true })).toBe(
      'linear-gradient(to right, transparent, #000 1.75rem, #000 calc(100% - 1.75rem), transparent)',
    );
  });
});
