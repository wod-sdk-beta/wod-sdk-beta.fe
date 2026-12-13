import { afterEach, describe, expect, it, vi } from 'vitest';
import { h, nextTick } from 'vue';
import { mount, type VueWrapper } from '@vue/test-utils';
import { Carousel, CarouselSlides } from '@src/presentation/display';

/*
 * FE2-20: the pause button is a toggle, so its name stays put and `aria-pressed` carries the state; the slides track is
 * a polite live region whenever the carousel is not rotating by itself (paused, hovered, focused or reduced motion).
 */

let wrapper: VueWrapper | null = null;
afterEach(() => {
  wrapper?.unmount();
  wrapper = null;
  vi.restoreAllMocks();
});

/** Answers `prefers-reduced-motion` with `reduced` and every other query with `false`. */
function stubReducedMotion(reduced: boolean): void {
  vi.spyOn(window, 'matchMedia').mockImplementation(
    (query: string) =>
      ({
        matches: query.includes('prefers-reduced-motion') && reduced,
        media: query,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
      }) as unknown as MediaQueryList,
  );
}

function carousel(): VueWrapper {
  wrapper = mount(Carousel, {
    props: { autoPlay: 5000, slidesCount: 2 },
    slots: { default: () => h(CarouselSlides, null, { default: () => [h('div', 'one'), h('div', 'two')] }) },
  });
  return wrapper;
}

describe('carousel pause', () => {
  it('the pause button keeps one name and flips aria-pressed', async () => {
    const view = carousel();
    const button = view.get('button');
    const name = button.text();
    expect(button.attributes('aria-pressed')).toBe('false');
    await button.trigger('click');
    expect(button.attributes('aria-pressed')).toBe('true');
    expect(button.text()).toBe(name);
    await button.trigger('click');
    expect(button.attributes('aria-pressed')).toBe('false');
    expect(button.text()).toBe(name);
  });

  it('slides are polite while paused', async () => {
    const view = carousel();
    await nextTick();
    const track = view.get('[aria-live]');
    expect(track.attributes('aria-live')).toBe('off');
    await view.get('button').trigger('click');
    expect(track.attributes('aria-live')).toBe('polite');
    await view.get('button').trigger('click');
    expect(track.attributes('aria-live')).toBe('off');
  });

  it('slides are polite when reduced motion is on', async () => {
    stubReducedMotion(true);
    const view = carousel();
    await nextTick();
    expect(view.find('button').exists()).toBe(false);
    expect(view.get('[aria-live]').attributes('aria-live')).toBe('polite');
  });

  it('slides are polite while hovered or focused', async () => {
    stubReducedMotion(false);
    const view = carousel();
    await nextTick();
    const track = view.get('[aria-live]');
    // The root has a leading comment, so the wrapper's element is the mount host: listen on the carousel itself.
    const root = view.get('[class~="group/carousel"]');
    expect(track.attributes('aria-live')).toBe('off');

    await root.trigger('mouseenter');
    expect(track.attributes('aria-live')).toBe('polite');
    await root.trigger('mouseleave');
    expect(track.attributes('aria-live')).toBe('off');

    await root.trigger('focusin');
    expect(track.attributes('aria-live')).toBe('polite');
    await root.trigger('focusout');
    expect(track.attributes('aria-live')).toBe('off');
  });
});
