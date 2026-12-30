import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { nextTick } from 'vue';
import { mount, type VueWrapper } from '@vue/test-utils';
import { stubIntersectionObserver, type IntersectionObserverStub } from '@src/testing';
import { ScrollRevealGroup, ScrollRevealGroupEffect } from '@src/presentation/display';
import { stubMotionPreference } from '../../../support/MotionPreference';

/* The revealed state is the inline style: content that never reveals stays at opacity 0. */

let observer: IntersectionObserverStub;
beforeEach(() => {
  observer = stubIntersectionObserver();
});
afterEach(() => observer.restore());

async function reveal(props: Record<string, unknown> = {}): Promise<VueWrapper> {
  const wrapper = mount(ScrollRevealGroup, { props, slots: { default: 'Content' } });
  await nextTick();
  return wrapper;
}

const styleOf = (wrapper: VueWrapper): CSSStyleDeclaration => (wrapper.element as HTMLElement).style;

async function scroll(isInView = true): Promise<void> {
  observer.fire(isInView);
  await nextTick();
}

describe('ScrollRevealGroup', () => {
  it('stays hidden until in view, then reveals once and stops watching', async () => {
    const wrapper = await reveal();
    expect(styleOf(wrapper).opacity).toBe('0');
    expect(wrapper.attributes('data-revealed')).toBeUndefined();
    await scroll(false);
    expect(styleOf(wrapper).opacity).toBe('0');
    await scroll();
    expect(styleOf(wrapper).opacity).toBe('1');
    expect(wrapper.attributes('data-revealed')).toBeDefined();
    expect(observer.watching()).toBe(0);
  });

  it('hides again on the way out when `isOnce` is false', async () => {
    const wrapper = await reveal({ isOnce: false });
    await scroll();
    expect(styleOf(wrapper).opacity).toBe('1');
    await scroll(false);
    expect(styleOf(wrapper).opacity).toBe('0');
    expect(observer.watching()).toBe(1);
  });

  it('watches again with a changed threshold, one observer at a time', async () => {
    const wrapper = await reveal();
    await wrapper.setProps({ threshold: 0.5 });
    expect(observer.watching()).toBe(1);
    await scroll();
    expect(styleOf(wrapper).opacity).toBe('1');
  });

  it('watches no more once revealed, whatever threshold it gets', async () => {
    const wrapper = await reveal();
    await scroll();
    await wrapper.setProps({ threshold: 0.5 });
    expect(observer.watching()).toBe(0);
  });

  it('reveals a run under way at once when reduced motion turns on', async () => {
    const preference = stubMotionPreference();
    const wrapper = await reveal();
    expect(styleOf(wrapper).opacity).toBe('0');
    await preference.set(true);
    expect(styleOf(wrapper).opacity).toBe('1');
    expect(observer.watching()).toBe(0);
  });

  it('stops watching when it unmounts', async () => {
    const wrapper = await reveal();
    expect(observer.watching()).toBe(1);
    wrapper.unmount();
    expect(observer.watching()).toBe(0);
  });

  it('reveals at once where there is no IntersectionObserver', async () => {
    vi.stubGlobal('IntersectionObserver', undefined);
    const wrapper = await reveal();
    expect(styleOf(wrapper).opacity).toBe('1');
  });

  it('shows the content with no transition and watches nothing under reduced motion', async () => {
    stubMotionPreference(true);
    const wrapper = await reveal({ effect: ScrollRevealGroupEffect.Zoom });
    expect(styleOf(wrapper).opacity).toBe('1');
    expect(styleOf(wrapper).transform).toBe('none');
    expect(styleOf(wrapper).transition).toBe('');
    expect(observer.watching()).toBe(0);
  });

  it.each([
    ['slideUp', 'translateY(20px)'],
    ['slideDown', 'translateY(-20px)'],
    ['slideLeft', 'translateX(20px)'],
    ['slideRight', 'translateX(-20px)'],
    ['zoom', 'scale(0.95)'],
  ])('starts the %s effect from %s', async (effect, transform) => {
    expect(styleOf(await reveal({ effect })).transform).toBe(transform);
    expect(Object.values(ScrollRevealGroupEffect)).toContain(effect);
  });
});
