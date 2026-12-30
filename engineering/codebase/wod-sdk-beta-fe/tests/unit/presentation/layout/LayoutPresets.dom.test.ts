import { describe, expect, it } from 'vitest';
import { defineComponent, h, nextTick, shallowRef, type Component } from 'vue';
import { mount } from '@vue/test-utils';
import { Align, Padding } from '@src/foundation/styles';
import {
  BoxLayout,
  CenterLayout,
  ClusterLayout,
  FieldsetLayout,
  FlexLayout,
  FrameLayout,
  FrameLayoutSurface,
  HStackLayout,
  InlineLayout,
  InputAddonLayout,
  InputGroup,
  VStackLayout,
} from '@src/presentation/layout';

/*
 * The preset layouts render their general form, so each is still one element with its own classes, the caller's class
 * and attributes on it and an `el` handle to it.
 */

const presets: ReadonlyArray<readonly [name: string, component: Component, classes: ReadonlyArray<string>]> = [
  ['BoxLayout', BoxLayout, []],
  ['FlexLayout', FlexLayout, ['flex']],
  ['CenterLayout', CenterLayout, ['flex', 'items-center', 'justify-center']],
  ['ClusterLayout', ClusterLayout, ['flex', 'flex-wrap', 'items-center', 'justify-center', 'gap-4']],
  ['FrameLayout', FrameLayout, ['bg-card', 'text-card-foreground', 'p-4', 'rounded-md', 'border', 'border-border']],
  ['HStackLayout', HStackLayout, ['flex', 'flex-row', 'gap-4']],
  ['VStackLayout', VStackLayout, ['flex', 'flex-col', 'gap-4']],
];

/** Mounts a component under an attribute bag that starts empty, and returns the bag with the wrapper. */
function mountWithBag(component: Component) {
  const bag = shallowRef<Record<string, unknown>>({});
  const wrapper = mount(defineComponent({ render: () => h(component, bag.value, () => 'x') }));
  return { bag, wrapper };
}

describe('preset layouts', () => {
  it.each(presets)('%s renders one element with its classes and exposes it', (_name, component, classes) => {
    const wrapper = mount(component, { slots: { default: () => 'x' } });
    const element = wrapper.element as HTMLElement;

    expect(element.tagName).toBe('DIV');
    expect(element.children).toHaveLength(0);
    expect(element.textContent).toBe('x');
    expect([...element.classList].sort()).toEqual([...classes].sort());
    expect((wrapper.vm as unknown as { el: HTMLElement }).el).toBe(element);
  });

  it.each(presets)('%s forwards a class, an attribute and a listener', async (_name, component) => {
    let clicks = 0;
    const wrapper = mount(component, {
      attrs: { class: 'mine', 'data-zone': 'hero', onClick: () => (clicks += 1) },
      slots: { default: () => 'x' },
      attachTo: document.body,
    });
    await nextTick();
    (wrapper.element as HTMLElement).click();

    expect(wrapper.classes()).toContain('mine');
    expect(wrapper.attributes('data-zone')).toBe('hero');
    expect(clicks).toBe(1);
  });

  it.each([
    ['BoxLayout', BoxLayout],
    ['FlexLayout', FlexLayout],
  ])('%s renders the element named by `as`', (_name, component) => {
    const wrapper = mount(component as Component, { props: { as: 'ul' }, slots: { default: () => 'x' } });
    expect(wrapper.element.tagName).toBe('UL');
    expect((wrapper.vm as unknown as { el: HTMLElement }).el).toBe(wrapper.element);
  });

  it('InlineLayout justifies its row on request, which ClusterLayout centers by default', () => {
    const classes = (component: Component, props: Record<string, unknown> = {}) =>
      mount(component, { props, slots: { default: () => 'x' } }).classes();

    expect(classes(InlineLayout).filter((name) => name.startsWith('justify-'))).toEqual([]);
    expect(classes(InlineLayout, { justify: Align.End })).toContain('justify-end');
    expect(classes(ClusterLayout)).toContain('justify-center');
    expect(classes(ClusterLayout, { justify: Align.Start })).toContain('justify-start');
  });

  it('FrameLayout drops its border and padding on request', () => {
    const wrapper = mount(FrameLayout, {
      props: { hasBorder: false, padding: Padding.None, surface: FrameLayoutSurface.Transparent },
      slots: { default: () => 'x' },
    });
    expect(wrapper.classes()).toEqual(['rounded-md']);
  });

  it.each([
    [Padding.Sm, 'p-2'],
    [Padding.Md, 'p-3'],
    [Padding.Xl, 'p-6'],
    [Padding.Xxl, 'p-8'],
  ])('FrameLayout pads by the %s step', (padding, utility) => {
    const wrapper = mount(FrameLayout, { props: { padding }, slots: { default: () => 'x' } });
    expect(wrapper.classes()).toContain(utility);
  });
});

describe('attributes first bound after mount', () => {
  it.each([
    ['FieldsetLayout', FieldsetLayout],
    ['InputAddonLayout', InputAddonLayout],
    ['InputGroup', InputGroup],
    ['FlexLayout', FlexLayout],
    ['ClusterLayout', ClusterLayout],
    ['FrameLayout', FrameLayout],
  ])('%s forwards them', async (_name, component) => {
    const { bag, wrapper } = mountWithBag(component as Component);
    bag.value = { 'data-zone': 'hero' };
    await nextTick();
    expect(wrapper.element.getAttribute('data-zone')).toBe('hero');
  });
});

it('InputAddonLayout shows an addon whose slot is first passed after mount', async () => {
  const hasAddon = shallowRef(false);
  const wrapper = mount(
    defineComponent({
      render: () =>
        h(InputAddonLayout, null, {
          default: () => h('input'),
          ...(hasAddon.value ? { leading: () => 'https://', trailing: () => '.com' } : {}),
        }),
    }),
  );
  expect(wrapper.text()).toBe('');

  hasAddon.value = true;
  await nextTick();
  expect(wrapper.text()).toBe('https://.com');
});
