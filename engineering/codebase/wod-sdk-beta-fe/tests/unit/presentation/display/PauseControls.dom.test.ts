import { afterEach, describe, expect, it } from 'vitest';
import type { Component } from 'vue';
import { mount, type VueWrapper } from '@vue/test-utils';
import { GradientText, MarqueeGroup, TypewriterText } from '@src/presentation/display';

/*
 * The pause control of the motion components is a toggle, as the Carousel's is: its name stays put and `aria-pressed`
 * carries the state.
 */

const wrappers: VueWrapper[] = [];
afterEach(() => {
  for (const wrapper of wrappers.splice(0)) wrapper.unmount();
});

const Cases: ReadonlyArray<readonly [string, Component, Record<string, unknown>]> = [
  ['TypewriterText', TypewriterText as Component, { text: ['First', 'Second'] }],
  ['MarqueeGroup', MarqueeGroup as Component, {}],
  ['GradientText', GradientText as Component, { isAnimated: true }],
];

describe.each(Cases)('%s pause button', (_name, component, props) => {
  it('the pause button keeps one name and flips aria-pressed', async () => {
    const wrapper = mount(component, { props, slots: { default: 'Item' } });
    wrappers.push(wrapper);
    const button = wrapper.get('button');
    expect(button.text()).toBe('Pause animation');
    expect(button.attributes('aria-pressed')).toBe('false');
    await button.trigger('click');
    expect(button.attributes('aria-pressed')).toBe('true');
    expect(button.text()).toBe('Pause animation');
    await button.trigger('click');
    expect(button.attributes('aria-pressed')).toBe('false');
    expect(button.text()).toBe('Pause animation');
  });

  it('a caller pauseLabel names the button in both states', async () => {
    const wrapper = mount(component, { props: { ...props, pauseLabel: 'Stop motion' }, slots: { default: 'Item' } });
    wrappers.push(wrapper);
    const button = wrapper.get('button');
    expect(button.text()).toBe('Stop motion');
    await button.trigger('click');
    expect(button.text()).toBe('Stop motion');
    expect(button.attributes('aria-pressed')).toBe('true');
  });
});
