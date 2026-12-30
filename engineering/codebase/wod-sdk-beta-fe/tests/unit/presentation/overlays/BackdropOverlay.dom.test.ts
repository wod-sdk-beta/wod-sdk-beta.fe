import { describe, expect, it } from 'vitest';
import { nextTick } from 'vue';
import { mount } from '@vue/test-utils';
import { BackdropOverlay, BackdropOverlayPointerEvents } from '@src/presentation/overlays';

const backdrop = (): HTMLElement => document.querySelector<HTMLElement>('.ui-backdrop-overlay')!;

describe('BackdropOverlay', () => {
  it('covers the window from a portal, or in place', async () => {
    const wrapper = mount({ template: '<main></main>' }, { attachTo: document.body });
    mount(BackdropOverlay, { attachTo: wrapper.element });
    await nextTick();
    expect(wrapper.element.contains(backdrop())).toBe(false);
    backdrop().remove();

    mount(BackdropOverlay, { props: { isInline: true }, attachTo: wrapper.element });
    await nextTick();
    expect(wrapper.element.contains(backdrop())).toBe(true);
  });

  it('lets the pointer through when asked, and a caller style over that', async () => {
    const wrapper = mount(BackdropOverlay, {
      props: { isInline: true, pointerEvents: BackdropOverlayPointerEvents.None },
      attachTo: document.body,
    });
    await nextTick();
    expect(backdrop().style.pointerEvents).toBe('none');
    await wrapper.setProps({ style: { pointerEvents: 'auto', opacity: '0.5' } } as Record<string, unknown>);
    expect(backdrop().style.pointerEvents).toBe('auto');
    expect(backdrop().style.opacity).toBe('0.5');
  });

  it('blurs when asked, and forwards what the caller adds', async () => {
    const wrapper = mount(BackdropOverlay, {
      props: { isInline: true },
      attrs: { class: 'bg-black', 'data-testid': 'shade' },
      attachTo: document.body,
    });
    await nextTick();
    expect(backdrop().className).not.toContain('blurred');
    expect(backdrop().className).toContain('bg-black');
    expect(backdrop().className).not.toContain('bg-shade-50');
    expect(backdrop().dataset.testid).toBe('shade');
    await wrapper.setProps({ isBlurred: true });
    expect(backdrop().className).toContain('ui-backdrop-overlay-blurred');
  });
});
