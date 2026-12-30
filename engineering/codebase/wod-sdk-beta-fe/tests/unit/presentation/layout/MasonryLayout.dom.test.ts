import { expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import { h } from 'vue';
import { Gap } from '@src/foundation/styles';
import { MasonryLayout } from '@src/presentation/layout';

it('balances children into columns and repeats the gap under each item', () => {
  const wrapper = mount(MasonryLayout, {
    props: { columns: 4, minColumnWidth: '16rem', gap: Gap.Step3 },
    slots: { default: () => [h('div', 'a'), h('div', 'b')] },
  });
  const style = wrapper.attributes('style') ?? '';
  expect(style).toContain('columns: 16rem 4');
  expect(style).toContain('--masonry-gap: calc(var(--spacing, 0.25rem) * 3)');
  expect(wrapper.attributes('data-columns')).toBe('4');
});

it('keeps at least one column for an invalid count', () => {
  const wrapper = mount(MasonryLayout, { props: { columns: Number.NaN }, slots: { default: () => 'x' } });
  expect(wrapper.attributes('data-columns')).toBe('3');
  const zero = mount(MasonryLayout, { props: { columns: 0 }, slots: { default: () => 'x' } });
  expect(zero.attributes('data-columns')).toBe('1');
});
