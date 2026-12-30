import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import { defineComponent, h, onMounted, useTemplateRef } from 'vue';
import { useGridEntryFocus } from '@src/presentation/forms/UseGridEntryFocus';

/** Mounts a panel with a paging button and two cells, the button focused on mount as a focus trap does. */
function mountPanel(isButtonFocused: boolean) {
  const Panel = defineComponent({
    setup() {
      const panel = useTemplateRef<HTMLElement>('panel');
      const grid = useTemplateRef<HTMLElement>('grid');
      useGridEntryFocus(panel, grid);
      onMounted(() => {
        if (isButtonFocused) panel.value?.querySelector('button')?.focus();
      });
      return () =>
        h('div', { ref: 'panel' }, [
          h('button', 'Previous'),
          h('div', { ref: 'grid' }, [h('button', { tabindex: -1 }, '1'), h('button', { tabindex: 0 }, '2')]),
        ]);
    },
  });
  return mount(Panel, { attachTo: document.body });
}

const frame = (): Promise<unknown> => new Promise((resolve) => requestAnimationFrame(resolve));

describe('useGridEntryFocus', () => {
  it('moves focus from the paging button onto the tab stop', async () => {
    mountPanel(true);
    expect(document.activeElement?.textContent).toBe('Previous');

    await frame();
    expect(document.activeElement?.textContent).toBe('2');
  });

  it('takes no focus that is not inside the panel', async () => {
    mountPanel(false);

    await frame();
    expect(document.activeElement).toBe(document.body);
  });

  it('leaves the focus alone once the panel is gone', async () => {
    const outside = document.createElement('button');
    document.body.append(outside);
    const wrapper = mountPanel(true);
    wrapper.unmount();
    outside.focus();

    await frame();
    expect(document.activeElement).toBe(outside);
  });
});
