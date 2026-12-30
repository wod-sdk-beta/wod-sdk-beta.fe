import { flushPromises, mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { defineComponent, h, ref } from 'vue';
import { createMemoryHistory, createRouter, RouterLink } from 'vue-router';
import { TabsGroup, TabsGroupList, TabsGroupPanel, TabsGroupTab } from '@src/presentation/display';
import { settle } from '../../../support/Async';

const Blank = defineComponent({ render: () => null });

async function mountLinkTabs(isSkeleton = false) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: Blank },
      { path: '/b', component: Blank },
    ],
  });
  await router.push('/');
  const selected = ref<Array<string>>([]);
  const wrapper = mount(
    defineComponent({
      setup: () => () =>
        h(
          TabsGroup,
          { defaultValue: 'a', isSkeleton, 'onUpdate:modelValue': (v: string) => selected.value.push(v) },
          () => [
            h(TabsGroupList, null, () => [
              h(TabsGroupTab, { value: 'a', asChild: true }, () => h(RouterLink, { to: '/' }, () => 'A')),
              h(TabsGroupTab, { value: 'b', asChild: true }, () => h(RouterLink, { to: '/b' }, () => 'B')),
              h(TabsGroupTab, { value: 'c', asChild: true, isDisabled: true }, () => h('a', { href: '/c' }, 'C')),
            ]),
            h(TabsGroupPanel, { value: 'a' }, () => 'Panel A'),
            h(TabsGroupPanel, { value: 'b' }, () => 'Panel B'),
          ],
        ),
    }),
    { global: { plugins: [router] }, attachTo: document.body },
  );
  await settle();
  const tabs = wrapper.findAll('[role=tab]');
  return { wrapper, router, selected, tabs };
}

function click(node: Element, init: MouseEventInit = {}): MouseEvent {
  const event = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0, ...init });
  node.dispatchEvent(event);
  return event;
}

describe('TabsGroupTab as a link', () => {
  it('renders the link itself as the tab, with no button attributes', async () => {
    const { wrapper, tabs } = await mountLinkTabs();
    expect(tabs.map((tab) => tab.element.tagName)).toEqual(['A', 'A', 'A']);
    expect(wrapper.find('button').exists()).toBe(false);
    expect(tabs[0]!.attributes()).toMatchObject({ href: '/', 'aria-selected': 'true', tabindex: '0' });
    expect(tabs[0]!.attributes('type')).toBeUndefined();
    expect(tabs[0]!.attributes('disabled')).toBeUndefined();
    expect(tabs[1]!.attributes('tabindex')).toBe('-1');
    expect(tabs[1]!.text()).toBe('B');
  });

  it('selects on a plain click that the router link handles itself, and follows it', async () => {
    const { wrapper, router, selected, tabs } = await mountLinkTabs();
    click(tabs[1]!.element);
    await flushPromises();
    expect(selected.value).toEqual(['b']);
    expect(wrapper.text()).toContain('Panel B');
    expect(router.currentRoute.value.path).toBe('/b');
  });

  it('selects nothing for a click that opens the link elsewhere, or on focus alone', async () => {
    const { selected, tabs } = await mountLinkTabs();
    click(tabs[1]!.element, { ctrlKey: true });
    click(tabs[1]!.element, { metaKey: true });
    (tabs[1]!.element as HTMLElement).focus();
    await settle();
    expect(selected.value).toEqual([]);
  });

  it('activates with Space, as a tab does', async () => {
    const { router, selected, tabs } = await mountLinkTabs();
    await tabs[1]!.trigger('keydown', { key: ' ' });
    await flushPromises();
    expect(selected.value).toEqual(['b']);
    expect(router.currentRoute.value.path).toBe('/b');
  });

  it('announces a disabled link and blocks its click', async () => {
    const { selected, tabs } = await mountLinkTabs();
    expect(tabs[2]!.attributes('aria-disabled')).toBe('true');
    expect(tabs[2]!.attributes('data-disabled')).toBe('');
    expect(click(tabs[2]!.element).defaultPrevented).toBe(true);
    expect(selected.value).toEqual([]);
  });

  it('turns the link box into its placeholder during a first load', async () => {
    const { tabs } = await mountLinkTabs(true);
    expect(tabs[0]!.attributes('data-skeleton')).toBe('true');
    expect(tabs[0]!.classes()).toContain('text-transparent');
    expect(tabs[0]!.text()).toBe('A');
  });
});

describe('TabsGroupTab as a button', () => {
  it('pairs a tab with its panel when the value holds spaces', async () => {
    const wrapper = mount(TabsGroup, {
      props: { defaultValue: 'Order  history' },
      slots: {
        default: () => [
          h(TabsGroupList, null, () => h(TabsGroupTab, { value: 'Order  history' }, () => 'Orders')),
          h(TabsGroupPanel, { value: 'Order  history' }, () => 'Panel'),
        ],
      },
      attachTo: document.body,
    });
    await settle();
    const [tab, panel] = [wrapper.get('[role=tab]'), wrapper.get('[role=tabpanel]')];
    for (const id of [tab.attributes('id'), panel.attributes('id')]) expect(id).not.toMatch(/\s/);
    expect(panel.attributes('aria-labelledby')).toBe(tab.attributes('id'));
    expect(tab.attributes('aria-controls')).toBe(panel.attributes('id'));
  });

  it("takes a caller's tabindex on a panel, else makes the panel a Tab stop", () => {
    const tabindexOf = (attrs: Record<string, unknown>): string | undefined =>
      mount(TabsGroup, {
        props: { defaultValue: 'a' },
        slots: { default: () => h(TabsGroupPanel, { value: 'a', ...attrs }, () => 'Panel') },
      })
        .get('[role=tabpanel]')
        .attributes('tabindex');
    expect([tabindexOf({}), tabindexOf({ tabindex: -1 })]).toEqual(['0', '-1']);
  });

  it('selects on focus and on click, and a caller preventDefault vetoes the click', async () => {
    const wrapper = mount(TabsGroup, {
      props: { defaultValue: 'a' },
      slots: {
        default: () =>
          h(TabsGroupList, null, () => [
            h(TabsGroupTab, { value: 'a' }, () => 'A'),
            h(TabsGroupTab, { value: 'b', onClick: (event: MouseEvent) => event.preventDefault() }, () => 'B'),
          ]),
      },
      attachTo: document.body,
    });
    await settle();
    const [first, second] = wrapper.findAll('button');
    expect(first!.attributes('type')).toBe('button');
    await second!.trigger('click');
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
    (second!.element as HTMLButtonElement).focus();
    await settle();
    expect(wrapper.emitted('update:modelValue')).toEqual([['b']]);
  });
});
