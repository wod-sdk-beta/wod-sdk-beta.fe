import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import { defineComponent, h, nextTick, shallowRef } from 'vue';
import { CenterLayout } from '@src/presentation/layout';

describe('CenterLayout', () => {
  it('lets the caller’s class win and forwards attributes first bound after mount', async () => {
    const bag = shallowRef<Record<string, unknown>>({});
    const wrapper = mount(defineComponent({ render: () => h(CenterLayout, bag.value, () => 'x') }));
    const box = () => wrapper.get('div');
    expect(box().classes()).toEqual(['flex', 'items-center', 'justify-center']);

    bag.value = { class: 'items-start', 'data-zone': 'hero' };
    await nextTick();
    expect(box().classes()).toEqual(['flex', 'justify-center', 'items-start']);
    expect(box().attributes('data-zone')).toBe('hero');
    expect(box().text()).toBe('x');
  });

  it('exposes the root element', () => {
    const wrapper = mount(CenterLayout, { slots: { default: () => 'x' } });
    expect(wrapper.vm.el).toBe(wrapper.element);
  });
});
