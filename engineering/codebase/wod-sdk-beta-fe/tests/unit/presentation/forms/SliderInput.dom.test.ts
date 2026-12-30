import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import { h, nextTick } from 'vue';
import { Field } from '@src/presentation/forms/field';
import { SliderInput } from '@src/presentation/forms/sliderInput';

const press = (element: Element, key: string): boolean => {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
  element.dispatchEvent(event);
  return event.defaultPrevented;
};

describe('SliderInput', () => {
  it('moves on a grid of 1 unless a step is given', async () => {
    const wrapper = mount(SliderInput, { props: { defaultValue: 40 } });
    expect(wrapper.attributes('step')).toBe('1');
    expect(wrapper.attributes('min')).toBe('0');
    expect(wrapper.attributes('max')).toBe('100');

    await wrapper.setProps({ step: 5 });
    expect(wrapper.attributes('step')).toBe('5');
  });

  it('starts at its lower bound', () => {
    const wrapper = mount(SliderInput, { props: { min: 10, max: 20 } });
    expect((wrapper.element as HTMLInputElement).value).toBe('10');
  });

  it('refuses the keys that move a read-only thumb and leaves the rest, Tab included, to the browser', () => {
    const wrapper = mount(SliderInput, { props: { isReadOnly: true } });
    for (const key of ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End', 'PageUp', 'PageDown'])
      expect(press(wrapper.element, key), key).toBe(true);
    for (const key of ['Tab', 'Escape', 'Enter', 'a']) expect(press(wrapper.element, key), key).toBe(false);
  });

  it('puts the thumb back when its owner declines the move', async () => {
    const wrapper = mount(SliderInput, { props: { modelValue: 20 } });
    const input = wrapper.element as HTMLInputElement;
    await wrapper.find('input').setValue('60');
    await nextTick();
    expect(wrapper.emitted('update:modelValue')).toEqual([[60]]);
    expect(input.value).toBe('20');
  });

  it('takes no key from an editable thumb', () => {
    const wrapper = mount(SliderInput);
    expect(press(wrapper.element, 'ArrowUp')).toBe(false);
  });

  it('takes the name of its field, with an id of its own too', () => {
    const host = mount({ render: () => h(Field, { label: 'Volume' }, () => h(SliderInput, { id: 'volume' })) });
    expect(host.get('input').attributes('aria-labelledby')).toBe(host.get('label').attributes('id'));
  });

  it('marks itself read only', () => {
    const wrapper = mount(SliderInput, { props: { isReadOnly: true } });
    expect(wrapper.attributes('aria-readonly')).toBe('true');
    expect(wrapper.attributes()).toHaveProperty('data-readonly');
  });
});
