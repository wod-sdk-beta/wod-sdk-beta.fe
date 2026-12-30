import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { Check } from 'lucide-vue-next';
import { defineComponent, h, shallowRef } from 'vue';
import { cn, Size } from '@src/foundation/styles';
import { InertPill } from '@src/presentation/display';
import { inertPillVariants } from '@src/presentation/display/inertPill/InertPill.variants';
import { settle } from '../../../support/Async';

describe('InertPill status form', () => {
  it('keeps a plain label unwrapped, so existing pills render as before', () => {
    const wrapper = mount(InertPill, { slots: { default: 'Beta' } });
    expect(wrapper.element.children).toHaveLength(0);
    expect(wrapper.text()).toBe('Beta');
    expect(wrapper.classes()).not.toContain('border');
  });

  it('puts a decorative leading icon before the label and the detail after it', () => {
    const wrapper = mount(InertPill, {
      props: { variant: 'warning', isOutlined: true, detail: 'v1.4.2' },
      slots: { default: 'prod', leading: () => h('svg', { 'data-icon': 'alert' }) },
    });
    const parts = [...wrapper.element.children] as Array<HTMLElement>;
    expect(parts.map((part) => part.textContent)).toEqual(['', 'prod', 'v1.4.2']);
    expect(parts[0]!.getAttribute('aria-hidden')).toBe('true');
    expect(parts[0]!.querySelector('[data-icon=alert]')).not.toBeNull();
    expect(parts[2]!.hasAttribute('data-detail')).toBe(true);
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['border', 'border-warning/45', 'whitespace-nowrap']));
  });

  it('mutes the detail on a neutral fill and keeps the tint on a tinted one', () => {
    const neutral = mount(InertPill, { props: { variant: 'surface', detail: '3' }, slots: { default: 'Hosts' } });
    const tinted = mount(InertPill, { props: { variant: 'danger', detail: 'failed' }, slots: { default: 'dev' } });
    expect(neutral.get('[data-detail]').classes()).toContain('text-muted-foreground');
    expect(tinted.get('[data-detail]').classes()).not.toContain('text-muted-foreground');
  });

  it('takes the detail slot over the prop', () => {
    const wrapper = mount(InertPill, {
      props: { detail: 'plain' },
      slots: { default: 'dev', detail: () => h('em', 'rich') },
    });
    expect(wrapper.get('[data-detail]').text()).toBe('rich');
  });

  it.each([
    ['dashed', 'border-dashed'],
    ['dotted', 'border-dotted'],
  ] as const)('draws a %s outline', (borderStyle, className) => {
    const wrapper = mount(InertPill, {
      props: { variant: 'quiet', isOutlined: true, borderStyle },
      slots: { default: 'x' },
    });
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['border', 'border-border', className]));
  });

  it.each([
    ['tint', ['surface-tint']],
    ['frost', ['surface-frost']],
    ['glassSuccess', ['surface-success']],
  ] as const)('draws the %s over-media fill with its border built in', (variant, expected) => {
    const plain = mount(InertPill, { props: { variant }, slots: { default: 'x' } });
    const outlined = mount(InertPill, { props: { variant, isOutlined: true }, slots: { default: 'x' } });
    expect(plain.classes()).toEqual(expect.arrayContaining([...expected]));
    // `isOutlined` adds only the plain `border` a media material already draws (same width and style), no colour.
    const added = outlined.classes().filter((name) => !plain.classes().includes(name));
    expect(added).toEqual(['border']);
    expect(plain.classes().filter((name) => !outlined.classes().includes(name))).toEqual([]);
    expect(
      plain
        .classes()
        .filter((name) => /^(backdrop-blur|surface-blur|bg-|border-frost|border-shade|text-white)/.test(name)),
    ).toEqual([]);
  });

  it.each([
    ['tint', 'surface-tint'],
    ['frost', 'surface-frost'],
  ] as const)('keeps the %s style when a caller adds classes', (variant, material) => {
    const wrapper = mount(InertPill, {
      props: { variant },
      attrs: { class: 'px-4 border-dashed bg-red-500 shadow-sm' },
      slots: { default: 'x' },
    });
    expect(wrapper.classes()).toEqual(expect.arrayContaining([material, 'px-4', 'border-dashed']));
    expect(cn(inertPillVariants({ variant }), 'px-4 border-dashed')).toContain(material);
  });

  it('keeps the light text on the detail of a frost pill', () => {
    const wrapper = mount(InertPill, { props: { variant: 'frost', detail: '4K' }, slots: { default: 'HDR' } });
    expect(wrapper.get('[data-detail]').classes()).not.toContain('text-muted-foreground');
  });

  it('spins only the leading icon, and holds it still under reduced motion', () => {
    const wrapper = mount(InertPill, {
      props: { isSpinning: true },
      slots: { default: 'deploying', leading: () => h('svg') },
    });
    const leading = wrapper.get('[data-pill-leading]');
    expect(leading.classes()).toEqual(expect.arrayContaining(['animate-spin', 'motion-reduce:animate-none']));
    expect(wrapper.classes()).not.toContain('animate-spin');
  });

  it('keeps the same padding beside a leading icon and pulls the icon back by its side bearing at each size', () => {
    for (const [size, padding] of [
      ['sm', 'px-2'],
      ['md', 'px-2.5'],
      ['lg', 'px-3'],
    ] as const) {
      const plain = mount(InertPill, { props: { size }, slots: { default: 'x' } });
      const withIcon = mount(InertPill, { props: { size }, slots: { default: 'x', leading: () => h('svg') } });
      expect(plain.classes()).toContain(padding);
      expect(withIcon.classes()).toContain(padding);
      expect(withIcon.classes().filter((name) => name.startsWith('ps-'))).toEqual([]);
      expect(withIcon.get('[data-pill-leading]').classes()).toContain('-ms-[1.5px]');
    }
  });
});

describe('InertPill detail prop', () => {
  it('draws a count of zero, and nothing for an empty text', () => {
    const detail = (value: string | number) =>
      mount(InertPill, { props: { detail: value }, slots: { default: 'Hosts' } }).find('[data-detail]');

    expect(detail(0).text()).toBe('0');
    expect(detail('').exists()).toBe(false);
  });
});

describe('InertPill placeholder', () => {
  it('leaves the tab order while it is hidden from assistive technology', async () => {
    const wrapper = mount(InertPill, { props: { isFocusable: true, isSkeleton: true }, slots: { default: 'x' } });
    expect(wrapper.attributes('aria-hidden')).toBe('true');
    expect(wrapper.attributes('tabindex')).toBeUndefined();

    await wrapper.setProps({ isSkeleton: false });
    expect(wrapper.attributes('tabindex')).toBe('0');
  });
});

describe('InertPill icon prop', () => {
  it.each([
    [Size.Xs, '10'],
    [Size.Sm, '12'],
    [Size.Md, '14'],
    [Size.Lg, '16'],
    [Size.Xl, '16'],
  ] as const)('draws a decorative leading icon at the %s step', (size, pixels) => {
    const wrapper = mount(InertPill, { props: { size, icon: Check }, slots: { default: 'x' } });
    const leading = wrapper.get('[data-pill-leading]');

    expect(leading.attributes('aria-hidden')).toBe('true');
    expect(leading.get('svg').attributes('width')).toBe(pixels);
    expect(wrapper.get('[data-pill-label]').text()).toBe('x');
  });

  it('takes the leading slot over the icon prop', () => {
    const wrapper = mount(InertPill, {
      props: { icon: Check },
      slots: { default: 'x', leading: () => h('em', 'own') },
    });

    expect(wrapper.get('[data-pill-leading]').text()).toBe('own');
    expect(wrapper.find('svg').exists()).toBe(false);
  });
});

describe('InertPill slots arriving after mount', () => {
  it.each([
    ['leading', '[data-pill-leading]'],
    ['detail', '[data-detail]'],
  ])('draws a %s slot that arrives after mount', async (slot, selector) => {
    const hasSlot = shallowRef(false);
    const wrapper = mount(
      defineComponent({
        render: () =>
          h(InertPill, null, { default: () => 'x', ...(hasSlot.value ? { [slot]: () => h('em', 'late') } : {}) }),
      }),
    );

    hasSlot.value = true;
    await settle();

    expect(wrapper.find(selector).exists()).toBe(true);
    expect(wrapper.text()).toContain('late');
  });
});
