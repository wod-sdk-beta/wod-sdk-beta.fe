import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import Button from '@src/presentation/actions/button/Button.vue';

describe('Button takes presets only', () => {
  it('a raw size writes no inline box', () => {
    const wrapper = mount(Button, { props: { size: 36 } as never, slots: { default: 'Go' } });
    const button = wrapper.get('button').element;
    expect(button.style.width).toBe('');
    expect(button.style.height).toBe('');
  });

  it('padding and radius write no inline style', () => {
    const wrapper = mount(Button, { attrs: { padding: 'md', radius: 'lg' } as never, slots: { default: 'Go' } });
    const button = wrapper.get('button').element;
    expect(button.style.padding).toBe('');
    expect(button.style.borderRadius).toBe('');
  });

  it('color overrides no tone token', () => {
    const wrapper = mount(Button, { attrs: { color: '#f00' } as never, slots: { default: 'Go' } });
    const button = wrapper.get('button').element;
    expect(button.style.getPropertyValue('--color-primary')).toBe('');
  });

  it('the leading slot renders before the label', () => {
    const wrapper = mount(Button, { slots: { leading: '<i data-icon />', default: 'Go' } });
    const button = wrapper.get('button').element;
    const icon = button.querySelector('[data-icon]');
    expect(icon).not.toBeNull();
    expect(button.textContent).toBe('Go');
    const label = Array.from(button.querySelectorAll('span')).find((span) => span.textContent === 'Go');
    expect(label).toBeDefined();
    expect(icon!.compareDocumentPosition(label!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});
