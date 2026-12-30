import { describe, expect, it } from 'vitest';
import { nextTick } from 'vue';
import { mount } from '@vue/test-utils';
import { Carousel, MarqueeGroup, TypewriterText } from '@src/presentation/display';

const advance = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

describe('marquee gap', () => {
  it('spaces the copies by a step of the spacing token, half of it at each end, `Step12` by default', async () => {
    const wrapper = mount(MarqueeGroup, { slots: { default: '<span>Item</span>' } });
    const copy = (): CSSStyleDeclaration => wrapper.get<HTMLElement>('[aria-hidden="false"]').element.style;
    expect(copy().gap).toBe('calc(var(--spacing) * 12)');
    expect(copy().paddingInline).toBe('calc(var(--spacing) * 12 / 2)');

    await wrapper.setProps({ gap: '3', direction: 'up' });
    expect(copy().gap).toBe('calc(var(--spacing) * 3)');
    expect(copy().paddingBlock).toBe('calc(var(--spacing) * 3 / 2)');
    expect(wrapper.get('[role="marquee"]').attributes('style')).toContain('--marquee-gap: calc(var(--spacing) * 3)');
  });
});

describe('persistent motion controls', () => {
  it('keeps marquee pause after the pointer leaves and makes the duplicate inert', async () => {
    const wrapper = mount(MarqueeGroup, { slots: { default: '<a href="#target">Item</a>' } });
    await wrapper.get('button').trigger('click');
    await wrapper.trigger('mouseleave');
    expect(wrapper.get('button').attributes('aria-pressed')).toBe('true');
    expect(wrapper.get('[aria-hidden="true"]').attributes()).toHaveProperty('inert');
    expect(wrapper.html()).toContain('animation-play-state: paused');
  });

  it('stops typewriter timers until the reader resumes', async () => {
    const wrapper = mount(TypewriterText, { props: { text: ['First', 'Second'], typeDelayMs: 10 } });
    await advance(30);
    await wrapper.get('button').trigger('click');
    const before = wrapper.get('[aria-hidden="true"]').text();
    await advance(100);
    expect(wrapper.get('[aria-hidden="true"]').text()).toBe(before);
    expect(wrapper.get('.sr-only').text()).toBe('First Second');
    await wrapper.get('button').trigger('click');
    await advance(30);
    expect(wrapper.get('[aria-hidden="true"]').text()).not.toBe(before);
  });

  it('pauses a carousel while hovered and keeps a reader pause after the pointer leaves', async () => {
    const wrapper = mount(Carousel, { props: { slideCount: 3, autoPlayMs: 20, canLoop: true } });
    await nextTick();
    // The root has a leading comment, so the wrapper's element is the mount host: use the carousel root for events.
    const root = wrapper.get('[class~="group/carousel"]');
    const slides = (): number => wrapper.emitted('update:index')?.length ?? 0;
    await advance(35);
    expect(slides()).toBeGreaterThan(0);

    await root.trigger('mouseenter');
    const hovered = slides();
    await advance(100);
    expect(slides()).toBe(hovered);
    await root.trigger('mouseleave');
    await advance(60);
    expect(slides()).toBeGreaterThan(hovered);

    await wrapper.get('button').trigger('click');
    await root.trigger('mouseenter');
    await root.trigger('mouseleave');
    const count = slides();
    await advance(100);
    expect(slides()).toBe(count);
  });
});
