import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import { defineComponent, h, nextTick, shallowRef } from 'vue';
import { KbdText } from '@src/presentation/display';

describe('KbdText', () => {
  it('lets the caller’s class win and forwards attributes first bound after mount', async () => {
    const bag = shallowRef<Record<string, unknown>>({});
    const wrapper = mount(defineComponent({ render: () => h(KbdText, bag.value, () => 'K') }));
    const key = () => wrapper.get('kbd');
    expect(key().classes()).toContain('h-5');

    bag.value = { class: 'h-8', title: 'Command K' };
    await nextTick();
    expect(key().classes()).toContain('h-8');
    expect(key().classes()).not.toContain('h-5');
    expect(key().attributes('title')).toBe('Command K');
    expect(key().text()).toBe('K');
  });

  it('exposes the key element', () => {
    const wrapper = mount(KbdText, { slots: { default: () => 'K' } });
    expect(wrapper.vm.el).toBe(wrapper.element);
  });
});
