import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import { h, type Component } from 'vue';
import { createMemoryHistory, createRouter, RouterLink } from 'vue-router';
import { BottomNavMenuItem, LinkItem, NavItem, SidebarMenuItem } from '@src/presentation/nav';

const Parts: ReadonlyArray<[string, Component]> = [
  ['LinkItem', LinkItem],
  ['NavItem', NavItem],
  ['SidebarMenuItem', SidebarMenuItem],
  ['BottomNavMenuItem', BottomNavMenuItem],
];

describe.each(Parts)('the address of a %s', (_name, part) => {
  it('is dropped when its scheme cannot be navigated to', () => {
    const hrefOf = (href: string): string | undefined =>
      mount(part, { attrs: { href }, slots: { default: () => 'Docs' } })
        .get('a')
        .attributes('href');
    expect(hrefOf('javascript:alert(1)')).toBeUndefined();
    expect(hrefOf('/docs#start')).toBe('/docs#start');
  });

  it('stays the slotted router link’s own', () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/:path(.*)*', component: { render: () => null } }],
    });
    const wrapper = mount(part, {
      attrs: { asChild: true },
      slots: { default: () => h(RouterLink, { to: '/docs' }, () => 'Docs') },
      global: { plugins: [router] },
    });
    expect(wrapper.get('a').attributes('href')).toBe('/docs');
  });
});
