import { describe, expect, it, vi } from 'vitest';
import { h, nextTick } from 'vue';
import { mount, type VueWrapper } from '@vue/test-utils';
import { Carousel, CarouselSlides } from '@src/presentation/display';
import { stubMotionPreference } from '../../../support/MotionPreference';

/*
 * FE2-20: the pause button is a toggle, so its name stays put and `aria-pressed` carries the state; the slides track is
 * a polite live region whenever the carousel is not rotating by itself (paused, hovered, focused or reduced motion).
 */

function carousel(): VueWrapper {
  return mount(Carousel, {
    props: { autoPlayMs: 5000, slideCount: 2 },
    slots: { default: () => h(CarouselSlides, null, { default: () => [h('div', 'one'), h('div', 'two')] }) },
  });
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

  it.each([
    ['stands on the last slide of a carousel that does not loop', { defaultIndex: 1, slideCount: 2 }],
    ['has one slide', { slideCount: 1, canLoop: true }],
  ])('slides are polite and nothing ticks when auto-play %s', async (_when, props) => {
    vi.useFakeTimers();
    const view = mount(Carousel, {
      props: { autoPlayMs: 5000, ...props },
      slots: { default: () => h(CarouselSlides, null, { default: () => h('div', 'one') }) },
    });
    await nextTick();
    expect(view.get('[aria-live]').attributes('aria-live')).toBe('polite');
    expect(vi.getTimerCount()).toBe(0);
  });

  it('slides are polite and stop when reduced motion turns on', async () => {
    vi.useFakeTimers();
    const preference = stubMotionPreference();
    const view = carousel();
    await nextTick();
    expect(vi.getTimerCount()).toBe(1);
    await preference.set(true);
    expect(view.find('button').exists()).toBe(false);
    expect(view.get('[aria-live]').attributes('aria-live')).toBe('polite');
    expect(vi.getTimerCount()).toBe(0);
  });

  it('holds auto-play while the document is hidden, and gives the slide its whole time again', async () => {
    vi.useFakeTimers();
    const state = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible');
    const view = carousel();
    await nextTick();
    await vi.advanceTimersByTimeAsync(4_000);

    state.mockReturnValue('hidden');
    document.dispatchEvent(new Event('visibilitychange'));
    await nextTick();
    expect(vi.getTimerCount()).toBe(0);
    await vi.advanceTimersByTimeAsync(60_000);
    expect(view.emitted('update:index')).toBeUndefined();
    expect(view.get('[aria-live]').attributes('aria-live')).toBe('polite');

    state.mockReturnValue('visible');
    document.dispatchEvent(new Event('visibilitychange'));
    await nextTick();
    await vi.advanceTimersByTimeAsync(4_999);
    expect(view.emitted('update:index')).toBeUndefined();
    await vi.advanceTimersByTimeAsync(1);
    expect(view.emitted('update:index')).toEqual([[1]]);
  });

  it('slides are polite while hovered or focused', async () => {
    stubMotionPreference(false);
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
