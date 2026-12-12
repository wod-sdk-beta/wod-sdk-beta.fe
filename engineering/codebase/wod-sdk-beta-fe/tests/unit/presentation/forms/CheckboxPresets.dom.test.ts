import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import CheckboxInput from '@src/presentation/forms/checkboxInput/CheckboxInput.vue';

describe('CheckboxInput takes presets only', () => {
  it('color overrides no tone token', () => {
    const wrapper = mount(CheckboxInput, { props: { color: '#f00' } as never });
    try {
      const box = wrapper.get('span').element;
      expect(box.style.getPropertyValue('--color-primary')).toBe('');
    } finally {
      wrapper.unmount();
    }
  });

  it('a raw size writes no inline box', () => {
    const wrapper = mount(CheckboxInput, { props: { size: 20 as never } });
    try {
      const box = wrapper.get('span').element;
      expect(box.style.width).toBe('');
      expect(box.style.height).toBe('');
    } finally {
      wrapper.unmount();
    }
  });

  it('each step sets its box class', () => {
    const wrapper = mount(CheckboxInput, { props: { size: 'xl' } });
    try {
      const box = wrapper.get('span').element;
      expect(box.classList.contains('h-7')).toBe(true);
      expect(box.classList.contains('w-7')).toBe(true);
    } finally {
      wrapper.unmount();
    }
  });
});
