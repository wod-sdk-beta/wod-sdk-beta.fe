import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import { Padding } from '@src/foundation/styles';
import { Section } from '@src/presentation/layout';

describe('Section paddingY', () => {
  it.each([
    [undefined, 'py-10'],
    [Padding.None, 'py-0'],
    [Padding.Sm, 'py-6'],
    [Padding.Xl, 'py-24'],
  ])('pads the band top and bottom by %s', (paddingY, utility) => {
    const wrapper = mount(Section, { props: { paddingY }, slots: { default: () => 'x' } });
    expect(wrapper.classes()).toContain(utility);
  });
});
