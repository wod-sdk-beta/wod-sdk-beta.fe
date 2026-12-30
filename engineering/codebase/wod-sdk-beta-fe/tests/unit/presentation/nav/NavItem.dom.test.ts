import { describe, expect, it } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { h } from 'vue';
import { Inbox } from 'lucide-vue-next';
import { Navbar } from '@src/presentation/layout';
import { NavItem, NavItemVariant } from '@src/presentation/nav';

function mountItem(props: Record<string, unknown> = {}, slots: Record<string, () => unknown> = {}): VueWrapper {
  return mount(NavItem, { props, slots: { default: () => 'Inbox', ...slots } });
}

describe('NavItem', () => {
  it('fills the row by default and marks the current place', () => {
    const item = mountItem({ isActive: true });
    expect(item.classes()).toEqual(expect.arrayContaining(['w-full', 'rounded-md', 'h-9']));
    expect(item.attributes('aria-current')).toBe('page');
    expect(item.attributes('data-active')).toBe('');
  });

  it('is as wide as its label in a top bar', () => {
    const bar = mount(Navbar, { slots: { default: () => h(NavItem, null, () => 'Inbox') } });
    expect(bar.get('a').classes()).toEqual(expect.arrayContaining(['w-auto', 'shrink-0', 'whitespace-nowrap']));
    expect(bar.get('a').classes()).not.toContain('w-full');
  });

  it('draws a bordered pill as wide as its label, at every size', () => {
    const pill = mountItem({ variant: NavItemVariant.Pill, size: 'sm' });
    expect(pill.classes()).toEqual(expect.arrayContaining(['w-auto', 'rounded-full', 'border', 'h-8', 'px-3']));
    expect(pill.classes()).not.toContain('w-full');
    expect(pill.classes()).not.toContain('px-2');
  });

  it.each([
    ['xs', '12'],
    ['sm', '14'],
    ['md', '16'],
    ['lg', '18'],
    ['xl', '20'],
  ])('draws its icon prop at the %s step', (size, pixels) => {
    expect(mountItem({ icon: Inbox, size }).get('svg').attributes('width')).toBe(pixels);
  });

  it('lets the icon slot replace the icon prop', () => {
    const item = mountItem({ icon: Inbox }, { icon: () => h('i', { 'data-own': '' }) });
    expect(item.find('[data-own]').exists()).toBe(true);
    expect(item.find('svg').exists()).toBe(false);
  });
});
