import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import { NumberInput } from '@src/presentation/forms';

describe('NumberInput inputClass (FE3-05)', () => {
  it('puts inputClass on the input and class on the wrapper', () => {
    const wrapper = mount(NumberInput, { props: { inputClass: 'pl-7' }, attrs: { class: 'outer-class' } });
    expect(wrapper.find('input').classes()).toContain('pl-7');
    expect(wrapper.classes()).toContain('outer-class');
    expect(wrapper.classes()).not.toContain('pl-7');
  });
});
