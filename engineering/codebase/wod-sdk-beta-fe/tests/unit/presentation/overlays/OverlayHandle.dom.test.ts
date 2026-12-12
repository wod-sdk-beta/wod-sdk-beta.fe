import { afterEach, describe, expect, it } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import OverlayHandle from '@src/presentation/overlays/OverlayHandle.vue';

const wrappers: VueWrapper[] = [];
afterEach(() => {
  wrappers.splice(0).forEach((wrapper) => wrapper.unmount());
});

function mountHandle(props: Record<string, unknown> = {}, attrs: Record<string, unknown> = {}) {
  const wrapper = mount(OverlayHandle, { props, attrs });
  wrappers.push(wrapper);
  return wrapper;
}

describe('OverlayHandle', () => {
  it('is drawn for the pointer only by default, hidden from assistive tech', () => {
    const root = mountHandle().get('[data-sheet-handle]').element;
    expect(root.getAttribute('aria-hidden')).toBe('true');
    expect(root.hasAttribute('tabindex')).toBe(false);
    expect(root.hasAttribute('role')).toBe(false);
  });

  it('an adjustable handle is a focusable separator that speaks its height', () => {
    const root = mountHandle({ isAdjustable: true, index: 1, count: 3 }).get('[data-sheet-handle]').element;
    expect(root.getAttribute('role')).toBe('separator');
    expect(root.getAttribute('aria-orientation')).toBe('horizontal');
    expect(root.getAttribute('tabindex')).toBe('0');
    expect(root.getAttribute('aria-valuenow')).toBe('1');
    expect(root.getAttribute('aria-valuemin')).toBe('0');
    expect(root.getAttribute('aria-valuemax')).toBe('2');
    expect(root.getAttribute('aria-valuetext')).toBe('Height 2 of 3');
    expect(root.getAttribute('aria-label')).toBe('Resize sheet');
    expect(root.hasAttribute('aria-hidden')).toBe(false);
  });

  it('lets the host bind listeners and classes on the root and exposes the element', () => {
    const wrapper = mountHandle({}, { class: 'sm:hidden' });
    const root = wrapper.get('[data-sheet-handle]').element;
    expect(root.className).toContain('sm:hidden');
    expect((wrapper.vm as unknown as { el: HTMLElement | null }).el).toBe(root);
  });
});
