import { afterEach, describe, expect, it } from 'vitest';
import { h, nextTick } from 'vue';
import { mount, type VueWrapper } from '@vue/test-utils';
import { Carousel, CarouselSlides } from '@src/presentation/display';

/*
 * FE2-20: the pause button is a toggle, so its name stays put and `aria-pressed` carries the state; the slides track is
 * a polite live region whenever the carousel is not rotating by itself.
 */

let wrapper: VueWrapper | null = null;
afterEach(() => {
  wrapper?.unmount();
  wrapper = null;
});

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
});
