import { describe, expect, it, vi } from 'vitest';
import { h, nextTick, ref } from 'vue';
import { mount } from '@vue/test-utils';
import { AnchoredPositioner } from '@src/foundation/primitives';

/* The slot has an outlet of its own; `AnchoredPositioner.browser.test.ts` counts its draws through real moves. */

describe('AnchoredPositioner slot', () => {
  it('is left alone when only the floating element’s style changes, and drawn again for new content', async () => {
    const width = ref('10px');
    const label = ref('First');
    const draw = vi.fn(() => h('span', label.value));
    // A getter rather than a reactive object, which `h` would read and so redraw the whole tree from the top.
    const style = {
      get width() {
        return width.value;
      },
    };
    const wrapper = mount({ render: () => h(AnchoredPositioner, { anchor: null, style }, { default: draw }) });

    width.value = '20px';
    await nextTick();
    expect((wrapper.element as HTMLElement).style.width).toBe('20px');
    expect(draw).toHaveBeenCalledTimes(1);

    label.value = 'Second';
    await nextTick();
    expect(wrapper.text()).toBe('Second');
  });
});
