import { mount } from '@vue/test-utils';
import { h } from 'vue';
import { Plus } from 'lucide-vue-next';
import { describe, expect, it } from 'vitest';
import { Button } from '@src/presentation/actions';
import { Size } from '@src/foundation/styles';

describe('Button icon', () => {
  it.each([
    [Size.Xs, '12'],
    [Size.Sm, '14'],
    [Size.Md, '16'],
    [Size.Lg, '18'],
    [Size.Xl, '20'],
  ])('draws the glyph before the label at the size of step %s', (size, pixels) => {
    const wrapper = mount(Button, { props: { icon: Plus, size }, slots: { default: 'Add' } });
    const glyph = wrapper.get('svg[data-icon]');
    expect(glyph.attributes('width')).toBe(pixels);
    expect(wrapper.get('button').element.firstElementChild).toBe(glyph.element);
    expect(wrapper.attributes('icon')).toBeUndefined();
  });

  it('takes the medium size when no step is named', () => {
    const wrapper = mount(Button, { props: { icon: Plus }, slots: { default: 'Add' } });
    expect(wrapper.get('svg[data-icon]').attributes('width')).toBe('16');
  });

  it('gives way to the `leading` slot', () => {
    const wrapper = mount(Button, {
      props: { icon: Plus },
      slots: { default: 'Add', leading: () => h('i', { 'data-own': '' }) },
    });
    expect(wrapper.find('[data-own]').exists()).toBe(true);
    expect(wrapper.find('svg[data-icon]').exists()).toBe(false);
  });

  it('gives its place to the spinner while loading', () => {
    const wrapper = mount(Button, { props: { icon: Plus, isLoading: true }, slots: { default: 'Add' } });
    expect(wrapper.find('svg[data-icon]').exists()).toBe(false);
    expect(wrapper.find('svg.animate-spin').exists()).toBe(true);
    // The label stays readable beside the spinner, so no layer turns transparent.
    expect(wrapper.find('.opacity-0').exists()).toBe(false);
  });

  it('stays beside a label that swaps on hover', () => {
    const wrapper = mount(Button, { props: { icon: Plus }, slots: { default: 'Add', hover: 'Now' } });
    expect(wrapper.get('button').element.firstElementChild).toBe(wrapper.get('svg[data-icon]').element);
  });
});
