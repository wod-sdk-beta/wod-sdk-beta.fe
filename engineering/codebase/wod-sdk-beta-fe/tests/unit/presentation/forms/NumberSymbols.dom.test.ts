import { afterEach, describe, expect, it } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { CurrencyInput, NumberInput, PercentInput } from '@src/presentation/forms';

const wrappers: VueWrapper[] = [];
afterEach(() => {
  for (const wrapper of wrappers.splice(0)) wrapper.unmount();
  document.body.innerHTML = '';
});

function mountControl(component: typeof NumberInput | typeof CurrencyInput | typeof PercentInput): VueWrapper {
  const wrapper = mount(component, { attachTo: document.body });
  wrappers.push(wrapper);
  return wrapper;
}

describe('NumberInput inputClass (FE3-05)', () => {
  it('puts inputClass on the input and class on the wrapper', () => {
    const wrapper = mount(NumberInput, { props: { inputClass: 'pl-7' }, attrs: { class: 'outer-class' } });
    wrappers.push(wrapper);

    expect(wrapper.find('input').classes()).toContain('pl-7');
    expect(wrapper.classes()).toContain('outer-class');
    expect(wrapper.classes()).not.toContain('pl-7');
  });
});

describe('CurrencyInput and PercentInput pad the text inside the input border (FE3-05)', () => {
  it('CurrencyInput: the symbol padding is on the input, not on the number wrapper', () => {
    const wrapper = mountControl(CurrencyInput);
    const input = wrapper.get('input');

    expect(input.classes()).toContain('pl-7');
    expect(input.element.parentElement!.classList.contains('pl-7')).toBe(false);
  });

  it('PercentInput: the symbol and stepper strip is padded on the input, not on the number wrapper', () => {
    const wrapper = mountControl(PercentInput);
    const input = wrapper.get('input');

    expect(input.classes()).toContain('pr-18');
    expect(input.classes()).not.toContain('pr-12');
    expect(input.element.parentElement!.classList.contains('pr-18')).toBe(false);
  });
});
