import { mount } from '@vue/test-utils';
import { describe, expect, it, vi } from 'vitest';
import { defineComponent, h, shallowRef, type Component } from 'vue';
import {
  AnnotationBadge,
  ColorSwatchPreview,
  FieldHelperText,
  LabelText,
  LegendText,
  Tag,
} from '@src/presentation/display';
import { settle } from '../../../support/Async';

describe('attributes first bound after mount', () => {
  it.each<[string, Component]>([
    ['ColorSwatchPreview', ColorSwatchPreview],
    ['FieldHelperText', FieldHelperText],
    ['LabelText', LabelText],
    ['LegendText', LegendText],
  ])('reach the root of %s', async (_name, component) => {
    const bag = shallowRef<Record<string, unknown>>({});
    const wrapper = mount(defineComponent({ render: () => h(component, bag.value) }));

    bag.value = { class: 'w-40', 'data-late': '1' };
    await settle();

    expect(wrapper.find('[data-late="1"]').exists()).toBe(true);
    expect(wrapper.get('[data-late="1"]').classes()).toContain('w-40');
  });
});

describe('listeners bound with a modifier', () => {
  it('draws the swatch as a button for a `.once` click listener', () => {
    const onClick = vi.fn();
    const wrapper = mount(ColorSwatchPreview, { attrs: { onClickOnce: onClick } });

    expect(wrapper.element.tagName).toBe('BUTTON');
  });

  it('draws the tag close button for a `.once` close listener', async () => {
    const onClose = vi.fn();
    const wrapper = mount(Tag, { attrs: { onCloseOnce: onClose }, slots: { default: 'vue' } });
    await settle();

    await wrapper.get('button').trigger('click');

    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe('a slot that arrives after mount', () => {
  it('turns an annotation pin into a marker around its content', async () => {
    const hasText = shallowRef(false);
    const wrapper = mount(
      defineComponent({
        render: () => h(AnnotationBadge, { index: 1 }, hasText.value ? { default: () => 'quoted' } : {}),
      }),
    );
    expect(wrapper.text()).toBe('1');

    hasText.value = true;
    await settle();

    expect(wrapper.text()).toContain('quoted');
    expect(wrapper.classes()).toContain('underline');
  });
});
