import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import { Check } from 'lucide-vue-next';
import { defineComponent, h, shallowRef } from 'vue';
import { Size } from '@src/foundation/styles';
import EmptyState from '@src/presentation/display/emptyState/EmptyState.vue';
import { settle } from '../../../support/Async';

describe('empty collection label', () => {
  it('renders plain centered copy without adding a card, heading, or action', () => {
    const wrapper = mount(EmptyState, { props: { title: 'No collections yet.' } });
    expect(wrapper.text()).toBe('No collections yet.');
    expect(wrapper.classes()).toContain('text-center');
    expect(wrapper.classes()).toContain('items-center');
    expect(wrapper.classes().some((name) => /^(border|bg-|shadow)/.test(name))).toBe(false);
    expect(wrapper.find('h3').exists()).toBe(false);
    expect(wrapper.find('button').exists()).toBe(false);
  });

  it.each([
    [Size.Sm, '20'],
    [Size.Md, '24'],
    [Size.Lg, '32'],
  ] as const)('draws the icon prop in the disc at the %s step', (size, pixels) => {
    const wrapper = mount(EmptyState, { props: { title: 'None', size, icon: Check } });

    expect(wrapper.get('svg').attributes('width')).toBe(pixels);
    expect(wrapper.get('svg').element.parentElement!.className).toContain('rounded-full');
  });

  it('takes the icon slot over the icon prop', () => {
    const wrapper = mount(EmptyState, {
      props: { title: 'None', icon: Check },
      slots: { icon: () => h('em', 'own') },
    });

    expect(wrapper.find('em').exists()).toBe(true);
    expect(wrapper.find('svg').exists()).toBe(false);
  });

  it('shows a description slot that arrives after mount', async () => {
    const hasDescription = shallowRef(false);
    const wrapper = mount(
      defineComponent({
        render: () =>
          h(EmptyState, { title: 'None' }, hasDescription.value ? { description: () => 'Add the first one.' } : {}),
      }),
    );

    hasDescription.value = true;
    await settle();

    expect(wrapper.text()).toContain('Add the first one.');
  });
});
