import { describe, expect, it, vi } from 'vitest';
import { h } from 'vue';
import { flushPromises, mount } from '@vue/test-utils';
import { LocaleProvider } from '@src/foundation/i18n';
import { PullToRefreshLayout } from '@src/presentation/layout';
import { settle } from '../../../support/Async';

/** Mounts the layout over one line of content, and pulls it past its threshold without releasing. */
async function pull(onRefresh: () => Promise<void> | void, button = 0) {
  const errorHandler = vi.fn();
  const wrapper = mount(PullToRefreshLayout, {
    props: { onRefresh },
    slots: { default: () => 'Inbox' },
    attachTo: document.body,
    global: { config: { errorHandler } },
  });
  const root = wrapper.element as HTMLElement;
  /** The height of the indicator above the content: the pulled distance. */
  const indicator = (): string => root.querySelector<HTMLElement>('[aria-hidden=true]')!.style.height;
  await settle();
  root.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button, buttons: 1, clientY: 0 }));
  root.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, buttons: 1, clientY: 200 }));
  await settle();
  return { wrapper, root, indicator, errorHandler };
}

/** The release inside the container reaches the root; one outside it reaches only the window. */
const releases = [
  ['inside the container', (root: Element) => root.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }))],
  ['outside the container', () => window.dispatchEvent(new PointerEvent('pointerup'))],
] as const;

describe('PullToRefreshLayout release', () => {
  it.each(releases)('refreshes once on a release %s', async (_where, release) => {
    const onRefresh = vi.fn();
    const { root } = await pull(onRefresh);

    release(root);
    await flushPromises();

    expect(onRefresh).toHaveBeenCalledTimes(1);
  });

  it.each(releases)('hands a failed refresh to the app and resets after a release %s', async (_where, release) => {
    const failure = new Error('offline');
    const { root, indicator, errorHandler } = await pull(() => Promise.reject(failure));
    expect(indicator()).not.toBe('0px');

    release(root);
    await flushPromises();

    expect(errorHandler).toHaveBeenCalledTimes(1);
    expect(errorHandler.mock.calls[0]![0]).toBe(failure);
    expect(indicator()).toBe('0px');
  });

  it.each([
    ['a short pull', {}, 20],
    ['a disabled layout', { isDisabled: true }, 200],
  ])('does not refresh after %s', async (_case, props, travel) => {
    const onRefresh = vi.fn();
    const wrapper = mount(PullToRefreshLayout, {
      props: { onRefresh, ...props },
      slots: { default: () => 'Inbox' },
      attachTo: document.body,
    });
    const root = wrapper.element as HTMLElement;
    await settle();
    root.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, buttons: 1, clientY: 0 }));
    root.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, buttons: 1, clientY: travel }));
    await settle();
    root.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));
    await flushPromises();

    expect(onRefresh).not.toHaveBeenCalled();
    expect(root.querySelector<HTMLElement>('[aria-hidden=true]')!.style.height).toBe('0px');
  });

  it('drops a pull that is disabled before the release', async () => {
    const onRefresh = vi.fn();
    const { wrapper, root, indicator } = await pull(onRefresh);
    await wrapper.setProps({ isDisabled: true });
    root.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));
    await flushPromises();
    expect(onRefresh).not.toHaveBeenCalled();
    expect(indicator()).toBe('0px');
  });

  it('ignores a press of the right mouse button', async () => {
    const { indicator } = await pull(vi.fn(), 2);
    expect(indicator()).toBe('0px');
  });

  it('announces the refresh in the words of the app', async () => {
    const messages = { 'PullToRefreshLayout.refreshing': 'Yangilanmoqda' };
    const wrapper = mount(
      () =>
        h(LocaleProvider, { messages }, () =>
          h(PullToRefreshLayout, { onRefresh: () => new Promise<void>(() => undefined) }, () => 'Inbox'),
        ),
      { attachTo: document.body },
    );
    await settle();
    const root = wrapper.getComponent(PullToRefreshLayout).element as HTMLElement;
    root.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, buttons: 1, clientY: 0 }));
    root.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, buttons: 1, clientY: 200 }));
    root.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));
    await vi.waitFor(() => expect(document.querySelector('[aria-live]')?.textContent).toBe('Yangilanmoqda'));
  });
});
