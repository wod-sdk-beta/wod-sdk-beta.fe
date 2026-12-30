import { describe, expect, it } from 'vitest';
import type { Component } from 'vue';
import { mount } from '@vue/test-utils';
import { Carousel, GradientText, GradientTextDirection, MarqueeGroup, TypewriterText } from '@src/presentation/display';

/*
 * The pause control of the motion components is one toggle, `MotionPauseButton`: its name stays put and `aria-pressed`
 * carries the state.
 */

const Cases: ReadonlyArray<readonly [string, Component, Record<string, unknown>]> = [
  ['TypewriterText', TypewriterText as Component, { text: ['First', 'Second'] }],
  ['MarqueeGroup', MarqueeGroup as Component, {}],
  ['GradientText', GradientText as Component, { isAnimated: true }],
];

describe.each(Cases)('%s pause button', (_name, component, props) => {
  it('keeps one name and flips aria-pressed', async () => {
    const wrapper = mount(component, { props, slots: { default: 'Item' } });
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

  it('takes a caller pauseLabel as its name in both states', async () => {
    const wrapper = mount(component, { props: { ...props, pauseLabel: 'Stop motion' }, slots: { default: 'Item' } });
    const button = wrapper.get('button');
    expect(button.text()).toBe('Stop motion');
    await button.trigger('click');
    expect(button.text()).toBe('Stop motion');
    expect(button.attributes('aria-pressed')).toBe('true');
  });
});

describe('GradientText direction', () => {
  it.each([
    [GradientTextDirection.Right, 'right', '90deg'],
    [GradientTextDirection.TopRight, 'topRight', '45deg'],
    [GradientTextDirection.BottomLeft, 'bottomLeft', '225deg'],
  ])('spells %s as `%s` and sweeps at %s', (direction, word, angle) => {
    expect(direction).toBe(word);
    const props = { direction, from: 'red', to: 'blue' };
    mount(GradientText, { props, slots: { default: 'Item' }, attachTo: document.body });
    expect(document.body.querySelector<HTMLElement>('span')!.style.backgroundImage).toContain(`(${angle}`);
  });
});

describe('MotionPauseButton', () => {
  it.each([...Cases, ['Carousel', Carousel as Component, { autoPlayMs: 5000, slideCount: 2 }] as const])(
    'is what %s draws',
    (_name, component, props) => {
      const wrapper = mount(component, { props, slots: { default: 'Item' } });
      expect(wrapper.findAllComponents({ name: 'MotionPauseButton' })).toHaveLength(1);
    },
  );

  it('stays out of the element TypewriterText types into', () => {
    mount(TypewriterText, { props: { text: 'Hello', as: 'h1' }, attachTo: document.body });
    expect(document.querySelector('h1')!.textContent).not.toContain('Pause animation');
    expect(document.querySelector('button')!.textContent).toContain('Pause animation');
  });
});
