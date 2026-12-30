import { mount, type VueWrapper } from '@vue/test-utils';
import type { Component } from 'vue';
import { describe, expect, it } from 'vitest';
import { ProgressBar, ProgressCircleIndicator } from '@src/presentation/feedback';

/* Both plain progress indicators read one scale: a value from 0 to `max`, or none while the share is unknown. */

/** The share a bar fills, in percent. */
const barShare = (wrapper: VueWrapper) =>
  Number.parseFloat(wrapper.get<HTMLElement>('[role=progressbar] > div').element.style.width);

/** The share a ring draws, in percent, read off its dash. */
const ringShare = (wrapper: VueWrapper) => {
  const arc = wrapper.findAll('circle')[1]!;
  const length = Number(arc.attributes('stroke-dasharray'));
  return Math.round((1 - Number(arc.attributes('stroke-dashoffset')) / length) * 100);
};

describe.each<[string, Component, (wrapper: VueWrapper) => number]>([
  ['ProgressBar', ProgressBar, barShare],
  ['ProgressCircleIndicator', ProgressCircleIndicator, ringShare],
])('%s scale', (_name, component, shareOf) => {
  const render = (props: Record<string, unknown>) => mount(component, { props });

  it('fills the share of `max` and says the value', () => {
    const wrapper = render({ value: 3, max: 4, label: 'Upload' });
    expect(shareOf(wrapper)).toBe(75);
    expect(wrapper.attributes()).toMatchObject({
      'aria-label': 'Upload',
      'aria-valuemin': '0',
      'aria-valuemax': '4',
      'aria-valuenow': '3',
    });
  });

  it.each([
    [140, 100, '100'],
    [-5, 0, '0'],
  ])('keeps a value of %i on the scale', (value, share, now) => {
    const wrapper = render({ value });
    expect(shareOf(wrapper)).toBe(share);
    expect(wrapper.attributes('aria-valuenow')).toBe(now);
  });

  it('draws nothing on a scale with no length', () => {
    const wrapper = render({ value: 0, max: 0 });
    expect(shareOf(wrapper)).toBe(0);
    expect(wrapper.attributes('aria-valuenow')).toBe('0');
  });

  it.each([undefined, Number.NaN])('is indeterminate for %s', (value) => {
    const wrapper = render({ value });
    expect(wrapper.attributes('aria-valuenow')).toBeUndefined();
    expect(wrapper.html()).not.toContain('NaN');
  });
});
