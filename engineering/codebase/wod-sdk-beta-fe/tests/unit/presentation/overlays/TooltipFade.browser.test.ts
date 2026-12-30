import { afterEach, beforeAll, expect, it, vi } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { h } from 'vue';
import { userEvent } from 'vitest/browser';
import { Tooltip } from '@src/presentation/overlays';
import '@src/index.css';

/*
 * The browser keeps one real pointer per page, and it outlives a test and, when a page is reused, a test file. If it
 * rests where the trigger mounts, the browser fires a trusted `pointerenter` on it after the first layout, which can
 * land after the test's synthetic `pointerleave` and reopen the body. The file starts with the real pointer parked in
 * a corner nothing mounts into; no test here moves it.
 */
async function parkPointer(): Promise<void> {
  const corner = document.createElement('div');
  corner.style.cssText = 'position: fixed; left: 0; bottom: 0; width: 8px; height: 8px';
  document.body.append(corner);
  await userEvent.hover(corner);
  corner.remove();
}

let wrapper: VueWrapper | null = null;
beforeAll(parkPointer);
afterEach(() => {
  wrapper?.unmount();
  wrapper = null;
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

function mountTooltip(fadeDurationMs?: number): VueWrapper {
  wrapper = mount(
    {
      render: () =>
        h(Tooltip, { content: 'Every attempt', openDelayMs: 0, fadeDurationMs }, () =>
          h('button', { type: 'button' }, 'All'),
        ),
    },
    { attachTo: document.body },
  );
  return wrapper;
}

function body(): HTMLElement | null {
  return document.querySelector<HTMLElement>('[role=tooltip]');
}

function opacity(): number {
  return Number(getComputedStyle(body()!).opacity);
}

it('fades the body in from transparent and out again before it unmounts', async () => {
  const trigger = mountTooltip(1200).get('button');
  await trigger.trigger('pointerenter');
  await expect.poll(() => body() !== null).toBe(true);

  // Mid-transition: not yet opaque, and it never starts above zero and jumps.
  expect(opacity()).toBeLessThan(1);
  await expect.poll(opacity, { timeout: 4000 }).toBe(1);

  await trigger.trigger('pointerleave');
  await expect.poll(opacity, { timeout: 1000 }).toBeLessThan(1);
  expect(body()).not.toBeNull();
  await expect.poll(() => body(), { timeout: 4000 }).toBeNull();
  expect(document.querySelector('[data-portal-name]')).toBeNull();
});

it('shows and removes the body at once with a zero fade duration', async () => {
  const trigger = mountTooltip(0).get('button');
  await trigger.trigger('pointerenter');
  await expect.poll(() => body() !== null).toBe(true);
  expect(opacity()).toBe(1);
  expect(body()!.hasAttribute('style')).toBe(false);

  await trigger.trigger('pointerleave');
  await expect.poll(() => body()).toBeNull();
});

it('skips the fade when the reader asked for reduced motion', async () => {
  const matchMedia = window.matchMedia.bind(window);
  vi.spyOn(window, 'matchMedia').mockImplementation((query: string) =>
    query.includes('prefers-reduced-motion')
      ? ({
          matches: true,
          media: query,
          addEventListener: () => undefined,
          removeEventListener: () => undefined,
        } as unknown as MediaQueryList)
      : matchMedia(query),
  );
  const trigger = mountTooltip(1200).get('button');
  await trigger.trigger('pointerenter');
  await expect.poll(() => body() !== null).toBe(true);
  expect(opacity()).toBe(1);

  await trigger.trigger('pointerleave');
  await expect.poll(() => body(), { timeout: 500 }).toBeNull();
});
