import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils';
import { CopyButton } from '@src/presentation/actions';
import { deferred } from '../../../support/Async';

/*
 * FE2-25: an icon-only CopyButton is named by default, and the result of a copy reaches assistive technology through
 * a polite status, not only through a swapped `aria-label` on a focused button.
 */

let wrapper: VueWrapper;
const writeText = vi.fn<(text: string) => Promise<void>>();

beforeEach(() => {
  writeText.mockReset().mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
});
afterEach(() => {
  delete (navigator as unknown as Record<string, unknown>).clipboard;
});

describe('CopyButton name and result', () => {
  it('an icon-only CopyButton is named Copy', () => {
    wrapper = mount(CopyButton, { props: { text: 'x' } });
    expect(wrapper.get('button').attributes('aria-label')).toBe('Copy');
  });

  it('a copy announces Copied', async () => {
    wrapper = mount(CopyButton, { props: { text: 'x', resetAfterMs: 0 } });
    expect(wrapper.get('[role="status"]').text()).toBe('');
    await wrapper.get('button').trigger('click');
    await flushPromises();
    expect(wrapper.get('[role="status"]').text()).toBe('Copied');
  });

  it('a caller aria-label wins', async () => {
    wrapper = mount(CopyButton, { props: { text: 'x', resetAfterMs: 0 }, attrs: { 'aria-label': 'Copy key' } });
    expect(wrapper.get('button').attributes('aria-label')).toBe('Copy key');
    await wrapper.get('button').trigger('click');
    await flushPromises();
    expect(wrapper.get('button').attributes('aria-label')).toBe('Copy key');
  });

  it('takes `copiedLabel` and `failedLabel` as the name and the announcement of each result', async () => {
    wrapper = mount(CopyButton, {
      props: { text: 'x', resetAfterMs: 0, copiedLabel: 'Key copied', failedLabel: 'Key not copied' },
    });
    const read = (): Array<string | undefined> => [
      wrapper.get('button').attributes('aria-label'),
      wrapper.get('[role="status"]').text(),
    ];
    await wrapper.get('button').trigger('click');
    await flushPromises();
    expect(read()).toEqual(['Key copied', 'Key copied']);

    writeText.mockRejectedValue(new Error('refused'));
    await wrapper.get('button').trigger('click');
    await flushPromises();
    expect(read()).toEqual(['Key not copied', 'Key not copied']);
  });

  it('emits `copied` with the text of each copy that lands, a repeat inside the window too', async () => {
    wrapper = mount(CopyButton, { props: { text: 'first', resetAfterMs: 0 } });
    await wrapper.get('button').trigger('click');
    await flushPromises();
    await wrapper.get('button').trigger('click');
    await flushPromises();
    expect(wrapper.emitted('copied')).toEqual([['first'], ['first']]);
  });

  it('emits the text that was written, not the one the prop holds by then', async () => {
    const write = deferred<void>();
    writeText.mockReturnValue(write.promise);
    wrapper = mount(CopyButton, { props: { text: 'old' } });
    await wrapper.get('button').trigger('click');
    await wrapper.setProps({ text: 'new' });
    write.resolve();
    await flushPromises();
    expect(wrapper.emitted('copied')).toEqual([['old']]);
  });

  it('emits no `copied` for a copy that fails', async () => {
    writeText.mockRejectedValue(new Error('refused'));
    wrapper = mount(CopyButton, { props: { text: 'x' } });
    await wrapper.get('button').trigger('click');
    await flushPromises();
    expect(wrapper.emitted('error')).toHaveLength(1);
    expect(wrapper.emitted('copied')).toBeUndefined();
  });
});
