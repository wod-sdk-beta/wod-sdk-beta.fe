import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils';
import { CopyButton } from '@src/presentation/actions';

/*
 * FE2-25: an icon-only CopyButton is named by default, and the result of a copy reaches assistive technology through
 * a polite status, not only through a swapped `aria-label` on a focused button.
 */

let wrapper: VueWrapper | null = null;

beforeEach(() => {
  Object.defineProperty(navigator, 'clipboard', {
    value: { writeText: vi.fn().mockResolvedValue(undefined) },
    configurable: true,
  });
});
afterEach(() => {
  wrapper?.unmount();
  wrapper = null;
  delete (navigator as unknown as Record<string, unknown>).clipboard;
  vi.restoreAllMocks();
});

describe('CopyButton name and result', () => {
  it('an icon-only CopyButton is named Copy', () => {
    wrapper = mount(CopyButton, { props: { text: 'x' } });
    expect(wrapper.get('button').attributes('aria-label')).toBe('Copy');
  });

  it('a copy announces Copied', async () => {
    wrapper = mount(CopyButton, { props: { text: 'x', resetAfter: 0 } });
    expect(wrapper.get('[role="status"]').text()).toBe('');
    await wrapper.get('button').trigger('click');
    await flushPromises();
    expect(wrapper.get('[role="status"]').text()).toBe('Copied');
  });

  it('a caller aria-label wins', async () => {
    wrapper = mount(CopyButton, { props: { text: 'x', resetAfter: 0 }, attrs: { 'aria-label': 'Copy key' } });
    expect(wrapper.get('button').attributes('aria-label')).toBe('Copy key');
    await wrapper.get('button').trigger('click');
    await flushPromises();
    expect(wrapper.get('button').attributes('aria-label')).toBe('Copy key');
  });
});
