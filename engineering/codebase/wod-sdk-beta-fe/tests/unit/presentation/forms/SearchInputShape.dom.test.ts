import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { Shape } from '@src/foundation/styles';
import { SearchInput } from '@src/presentation/forms';

describe('SearchInput shape', () => {
  it('keeps the shape on the input, not the wrapper, and the consumer class on the wrapper', () => {
    const wrapper = mount(SearchInput, { props: { shape: Shape.Pill }, attrs: { class: 'w-64' } });
    expect(wrapper.classes()).toContain('w-64');
    expect(wrapper.classes()).not.toContain('rounded-full');
  });

  it('keeps the round clear button and its coarse hit area together, on every size', () => {
    for (const size of ['sm', 'md', 'lg'] as const) {
      const button = mount(SearchInput, { props: { shape: Shape.Pill, size, defaultValue: 'abc' } }).get('button');
      expect(button.classes(), size).toContain('rounded-full');
      expect(
        button.classes().some((name) => name.includes('pointer-coarse')),
        size,
      ).toBe(true);
    }
  });

  it('draws no clear button without a value, whatever the shape', () => {
    const pill = mount(SearchInput, { props: { shape: Shape.Pill } });
    expect(pill.find('button').exists()).toBe(false);
  });
});
