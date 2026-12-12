import { afterEach, describe, expect, it, vi } from 'vitest';
import { h, nextTick } from 'vue';
import { mount, type VueWrapper } from '@vue/test-utils';
import { BackToTopButton } from '@src/presentation/actions';

let wrapper: VueWrapper | null = null;
afterEach(() => {
  wrapper?.unmount();
  wrapper = null;
  document.body.innerHTML = '';
  vi.restoreAllMocks();
});

async function scrolledDown(props: Record<string, unknown> = {}, slots?: () => unknown): Promise<HTMLButtonElement> {
  document.body.innerHTML = '<main id="content">Page</main><a id="first" href="#x">First</a>';
  Object.defineProperty(window, 'scrollY', { configurable: true, value: 800 });
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
  wrapper = mount(
    { render: () => h(BackToTopButton, props, slots ? { label: slots } : undefined) },
    { attachTo: document.body },
  );
  window.dispatchEvent(new Event('scroll'));
  await nextTick();
  return document.body.querySelector('button')!;
}

describe('BackToTopButton focus and name', () => {
  it('moves focus to the page content instead of dropping it to the body when it hides', async () => {
    const button = await scrolledDown();
    button.focus();
    button.click();
    await nextTick();
    expect(document.activeElement).toBe(document.getElementById('content'));
  });

  it('focuses the element a focusTarget selector names', async () => {
    const button = await scrolledDown({ focusTarget: '#first' });
    button.focus();
    button.click();
    await nextTick();
    expect(document.activeElement).toBe(document.getElementById('first'));
  });

  it('names an icon-only button, and leaves a labelled one to its visible text', async () => {
    const iconOnly = await scrolledDown();
    expect(iconOnly.getAttribute('aria-label')).toBe('Back to top');
    wrapper?.unmount();

    const labelled = await scrolledDown({}, () => 'Top');
    expect(labelled.hasAttribute('aria-label')).toBe(false);
    wrapper?.unmount();

    const explicit = await scrolledDown({ 'aria-label': 'Jump up' }, () => 'Top');
    expect(explicit.getAttribute('aria-label')).toBe('Jump up');
  });
});
