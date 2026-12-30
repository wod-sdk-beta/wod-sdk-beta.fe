import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { Shape, Size } from '@src/foundation/styles';
import { Tag } from '@src/presentation/display';

describe('Tag size and shape', () => {
  it('keeps the compact tag by default', () => {
    const wrapper = mount(Tag, { slots: { default: 'beta' } });
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['rounded-md', 'px-2', 'py-0.5', 'text-xs']));
  });

  it.each([
    [Size.Md, ['h-7', 'px-2.5', 'text-xs']],
    [Size.Lg, ['h-8', 'px-3', 'text-sm']],
  ] as const)('draws the %s step at its own height', (size, expected) => {
    const wrapper = mount(Tag, { props: { size }, slots: { default: 'beta' } });
    expect(wrapper.classes()).toEqual(expect.arrayContaining([...expected]));
    expect(wrapper.classes()).not.toContain('py-0.5');
  });

  it('draws fully rounded ends for the pill shape', () => {
    const wrapper = mount(Tag, { props: { shape: Shape.Pill, size: Size.Lg }, slots: { default: 'beta' } });
    expect(wrapper.classes()).toContain('rounded-full');
    expect(wrapper.classes()).not.toContain('rounded-md');
  });
});
