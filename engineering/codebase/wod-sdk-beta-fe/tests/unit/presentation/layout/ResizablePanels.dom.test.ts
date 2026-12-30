import { afterEach, describe, expect, it, vi } from 'vitest';
import { h, nextTick, ref } from 'vue';
import { mount } from '@vue/test-utils';
import Layout from '@src/presentation/layout/resizablePanelsLayout/ResizablePanelsLayout.vue';
import Panel from '@src/presentation/layout/resizablePanelsLayout/ResizablePanel.vue';
import Separator from '@src/presentation/layout/resizablePanelsLayout/ResizableSeparator.vue';

afterEach(() => document.body.removeAttribute('style'));

function render(props = {}, panelProps = {}) {
  return mount(Layout, {
    props,
    slots: { default: () => [h(Panel, panelProps), h(Separator), h(Panel, panelProps)] },
  });
}

/** Two panes at 60 and 40 percent of a group 1000px wide. */
async function renderSized(separatorProps: Record<string, unknown> = {}) {
  const wrapper = mount(Layout, {
    props: { defaultSizes: [60, 40] },
    slots: { default: () => [h(Panel), h(Separator, separatorProps), h(Panel)] },
    attachTo: document.body,
  });
  await nextTick();
  vi.spyOn(wrapper.element, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 1000, 400));
  return wrapper;
}

describe('resizable pair state and ownership', () => {
  it('does not overwrite controlled sizes while children register', async () => {
    const sizes = ref<ReadonlyArray<number>>([60, 40]);
    const wrapper = mount({
      setup: () => () =>
        h(
          Layout,
          {
            sizes: sizes.value,
            'onUpdate:sizes': (next) => {
              sizes.value = next;
            },
          },
          { default: () => [h(Panel), h(Separator), h(Panel)] },
        ),
    });
    await nextTick();
    expect(sizes.value).toEqual([60, 40]);
    expect(wrapper.findComponent(Layout).emitted('update:sizes')).toBeUndefined();
    expect(wrapper.get('[role="separator"]').attributes('aria-valuenow')).toBe('60');
  });
  it('keeps pair reset finite when both default weights are zero', async () => {
    const wrapper = render({ defaultSizes: [60, 40] }, { defaultSize: 0 });
    await nextTick();
    await wrapper.get('[role="separator"]').trigger('dblclick');
    expect(wrapper.emitted('update:sizes')?.at(-1)).toEqual([[50, 50]]);
  });
  it('does not emit an impossible pair when constraints cannot share the existing total', async () => {
    const wrapper = render({ defaultSizes: [50, 50] }, { minSize: 60, maxSize: 80 });
    await nextTick();
    await wrapper.get('[role="separator"]').trigger('keydown', { key: 'ArrowRight' });
    expect(wrapper.emitted('update:sizes')).toBeUndefined();
  });
  it('clamps both panels through one feasible pair interval', async () => {
    const wrapper = render({ defaultSizes: [50, 50] }, { minSize: 45, maxSize: 55 });
    await nextTick();
    await wrapper.get('[role="separator"]').trigger('keydown', { key: 'ArrowRight', shiftKey: true });
    expect(wrapper.emitted('update:sizes')?.at(-1)).toEqual([[55, 45]]);
  });
  it('follows a drag of any pointer, marks the separator and restores the page cursor', async () => {
    const wrapper = await renderSized();
    document.body.style.setProperty('cursor', 'crosshair', 'important');
    const separator = wrapper.get('[role="separator"]');
    await separator.trigger('pointerdown', { pointerType: 'touch', pointerId: 7, button: 0, clientX: 500, clientY: 9 });
    expect(wrapper.emitted('update:sizes'), 'a press alone moves nothing').toBeUndefined();
    expect(separator.attributes('data-dragging')).toBe('');
    expect(document.body.style.cursor).toBe('col-resize');
    await separator.trigger('pointermove', { pointerId: 7, clientX: 620, clientY: 9 });
    expect(wrapper.emitted('update:sizes')?.at(-1)).toEqual([[72, 28]]);
    await separator.trigger('pointerup', { pointerId: 7, clientX: 620, clientY: 9 });
    expect(separator.attributes('data-dragging')).toBeUndefined();
    expect(document.body.style.cursor).toBe('crosshair');
    expect(document.body.style.getPropertyPriority('cursor')).toBe('important');
  });
  it('restores the page cursor when it unmounts during a drag', async () => {
    const wrapper = await renderSized();
    await wrapper.get('[role="separator"]').trigger('pointerdown', { pointerId: 7, button: 0, clientX: 500 });
    expect(document.body.style.cursor).toBe('col-resize');
    wrapper.unmount();
    expect(document.body.style.cursor).toBe('');
  });
  it('leaves a press, a key and a double click its caller prevented alone', async () => {
    const prevent = (event: Event): void => event.preventDefault();
    const wrapper = await renderSized({ onPointerdown: prevent, onKeydown: prevent, onDblclick: prevent });
    const separator = wrapper.get('[role="separator"]');
    await separator.trigger('pointerdown', { pointerId: 7, button: 0, clientX: 500 });
    expect(separator.attributes('data-dragging')).toBeUndefined();
    await separator.trigger('keydown', { key: 'ArrowRight' });
    await separator.trigger('dblclick');
    expect(wrapper.emitted('update:sizes')).toBeUndefined();
  });
  it('mirrors the arrows and the drag in right-to-left', async () => {
    const wrapper = await renderSized({ style: 'direction: rtl' });
    const separator = wrapper.get('[role="separator"]');
    await separator.trigger('keydown', { key: 'ArrowLeft' });
    expect(wrapper.emitted('update:sizes')?.at(-1)).toEqual([[61, 39]]);
    await separator.trigger('keydown', { key: 'ArrowRight', shiftKey: true });
    expect(wrapper.emitted('update:sizes')?.at(-1)).toEqual([[51, 49]]);
    await separator.trigger('pointerdown', { pointerId: 7, button: 0, clientX: 500 });
    await separator.trigger('pointermove', { pointerId: 7, clientX: 400 });
    expect(wrapper.emitted('update:sizes')?.at(-1)).toEqual([[61, 39]]);
  });
  it('gives a pane that mounts again its own place and share', async () => {
    const hasSide = ref(true);
    const wrapper = mount(Layout, {
      props: { defaultSizes: [30, 70] },
      slots: {
        default: () => [
          hasSide.value ? h(Panel, { key: 'side', 'data-pane': 'side' }) : null,
          hasSide.value ? h(Separator, { key: 'rule' }) : null,
          h(Panel, { key: 'main', 'data-pane': 'main' }),
        ],
      },
    });
    const widths = (): Array<string | undefined> =>
      wrapper.findAll<HTMLElement>('[data-pane]').map((pane) => pane.element.style.width);
    await nextTick();
    expect(widths()).toEqual(['30%', '70%']);
    hasSide.value = false;
    await nextTick();
    expect(widths()).toEqual(['100%']);
    hasSide.value = true;
    await nextTick();
    await nextTick();
    expect(widths()).toEqual(['30%', '70%']);
    await wrapper.get('[role="separator"]').trigger('keydown', { key: 'ArrowRight' });
    expect(wrapper.emitted('update:sizes')?.at(-1)).toEqual([[31, 69]]);
  });
  it('nudges a vertical split with the up and down arrows only', async () => {
    const wrapper = render({ defaultSizes: [50, 50], orientation: 'vertical' });
    await nextTick();
    const separator = wrapper.get('[role="separator"]');
    expect(separator.attributes('aria-orientation')).toBe('horizontal');
    await separator.trigger('keydown', { key: 'ArrowRight' });
    expect(wrapper.emitted('update:sizes')).toBeUndefined();
    await separator.trigger('keydown', { key: 'ArrowDown' });
    expect(wrapper.emitted('update:sizes')?.at(-1)).toEqual([[51, 49]]);
    await separator.trigger('keydown', { key: 'ArrowUp', shiftKey: true });
    expect(wrapper.emitted('update:sizes')?.at(-1)).toEqual([[41, 59]]);
  });
});
