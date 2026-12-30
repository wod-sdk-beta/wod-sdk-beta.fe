import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { h } from 'vue';
import { FocusRing, Shape } from '@src/foundation/styles';
import { InertPill, InertPillVariant } from '@src/presentation/display';

describe('InertPill shapes', () => {
  it.each([
    [Shape.Square, ['aspect-square', 'justify-center', 'px-0', 'gap-0', 'rounded-md']],
    [Shape.Circle, ['aspect-square', 'justify-center', 'px-0', 'gap-0']],
  ] as const)('draws the %s icon-only pill as wide as the size step is tall', (shape, expected) => {
    const wrapper = mount(InertPill, { props: { shape }, slots: { default: () => h('svg') } });
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['h-6', ...expected]));
    expect(wrapper.classes()).not.toContain('px-2.5');
    expect(wrapper.classes()).not.toContain('gap-1.5');
  });

  it('names the variant on the root and keeps an icon-only pill from shrinking', () => {
    const wrapper = mount(InertPill, {
      props: { variant: InertPillVariant.Success, shape: Shape.Circle },
      slots: { default: 'x' },
    });
    expect(wrapper.attributes('data-variant')).toBe('success');
    expect(wrapper.classes()).toContain('shrink-0');
  });

  it('keeps the circle round and the default shape text-wide', () => {
    const circle = mount(InertPill, { props: { shape: Shape.Circle }, slots: { default: 'x' } });
    const plain = mount(InertPill, { slots: { default: 'Beta' } });
    expect(circle.classes()).toContain('rounded-full');
    expect(plain.classes()).not.toContain('aspect-square');
    expect(plain.classes()).toContain('px-2.5');
  });

  it('drops the leading inset on an icon-only pill so the icon sits in the middle', () => {
    const only = mount(InertPill, {
      props: { shape: Shape.Circle },
      slots: { leading: () => h('svg') },
    });
    const text = mount(InertPill, { slots: { default: 'x', leading: () => h('svg') } });
    expect(only.get('[data-pill-leading]').classes()).not.toContain('-ms-[1.5px]');
    expect(text.get('[data-pill-leading]').classes()).toContain('-ms-[1.5px]');
  });

  it('draws the xl step at the height of a small button', () => {
    const wrapper = mount(InertPill, { props: { size: 'xl', shape: Shape.Circle }, slots: { default: 'x' } });
    expect(wrapper.classes()).toContain('h-8');
  });
});

describe('InertPill isWrapping', () => {
  it('lets the copy wrap and keeps the size step as the minimum height', () => {
    const wrapper = mount(InertPill, { props: { isWrapping: true, size: 'lg' }, slots: { default: 'A long summary' } });
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['h-auto', 'min-h-7', 'whitespace-normal']));
    expect(wrapper.classes()).not.toContain('h-7');
  });

  it('keeps a leading icon beside a wrapped label that does not truncate', () => {
    const wrapper = mount(InertPill, {
      props: { isWrapping: true },
      slots: { default: 'A long summary', leading: () => h('svg') },
    });
    expect(wrapper.classes()).toContain('whitespace-normal');
    expect(wrapper.classes()).not.toContain('whitespace-nowrap');
    expect(wrapper.find('[data-pill-leading]').exists()).toBe(true);
    expect(wrapper.get('[data-pill-label]').classes()).not.toContain('truncate');
  });

  it('ignores isShrinkable while wrapping', () => {
    const wrapper = mount(InertPill, { props: { isWrapping: true, isShrinkable: true }, slots: { default: 'x' } });
    expect(wrapper.classes()).not.toContain('shrink');
    expect(wrapper.classes()).not.toContain('whitespace-nowrap');
  });
});

describe('InertPill isFocusable', () => {
  it('becomes a tab stop with the focus ring', () => {
    const wrapper = mount(InertPill, { props: { isFocusable: true }, slots: { default: 'x' } });
    expect(wrapper.attributes('tabindex')).toBe('0');
    expect(wrapper.classes()).toEqual(expect.arrayContaining(FocusRing.Default.split(' ')));
  });

  it('stays out of the tab order by default, and lets a passed tabindex win', () => {
    const plain = mount(InertPill, { slots: { default: 'x' } });
    const passed = mount(InertPill, { props: { isFocusable: true }, attrs: { tabindex: -1 }, slots: { default: 'x' } });
    expect(plain.attributes('tabindex')).toBeUndefined();
    expect(plain.classes()).not.toContain('focus-visible:outline-2');
    expect(passed.attributes('tabindex')).toBe('-1');
  });
});

describe('InertPill dashed variant', () => {
  it('draws a dashed strong edge with muted text and keeps the detail muted', () => {
    const wrapper = mount(InertPill, {
      props: { variant: InertPillVariant.Dashed, detail: '3' },
      slots: { default: 'No collection yet' },
    });
    expect(wrapper.classes()).toEqual(
      expect.arrayContaining(['border', 'border-dashed', 'border-border-strong', 'text-muted-foreground']),
    );
    expect(wrapper.get('[data-detail]').classes()).toContain('text-muted-foreground');
  });
});
