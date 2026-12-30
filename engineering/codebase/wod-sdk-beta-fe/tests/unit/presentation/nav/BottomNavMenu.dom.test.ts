import { describe, expect, it } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { defineComponent, h } from 'vue';
import { Inbox } from 'lucide-vue-next';
import { LocaleProvider } from '@src/foundation/i18n';
import { BottomNavMenu, BottomNavMenuItem } from '@src/presentation/nav';

function mountBar(props: Record<string, unknown> = {}, attrs: Record<string, unknown> = {}): VueWrapper {
  return mount(BottomNavMenu, {
    props,
    attrs,
    slots: {
      default: () => [
        h(BottomNavMenuItem, { href: '/home', isActive: true }, { default: () => 'Home', icon: () => h('svg') }),
        h(BottomNavMenuItem, { href: '/inbox' }, { default: () => 'Inbox', badge: () => h('b', '3') }),
        h(BottomNavMenuItem, { asChild: true }, () => h('a', { href: '/me', 'data-router': '' }, 'Me')),
      ],
    },
  });
}

describe('BottomNavMenu', () => {
  it('names the landmark, lists destinations and marks the current place', () => {
    const wrapper = mountBar();
    const nav = wrapper.get('nav');
    expect(nav.attributes('aria-label')).toBe('Primary');
    expect(nav.classes()).toEqual(expect.arrayContaining(['fixed', 'bottom-0']));
    const links = wrapper.findAll('li > a');
    expect(links.map((link) => link.attributes('href'))).toEqual(['/home', '/inbox', '/me']);
    expect(links[0]!.attributes('aria-current')).toBe('page');
    expect(links[1]!.attributes('aria-current')).toBeUndefined();
    expect(links[1]!.text()).toContain('3');
  });

  it('merges onto a slotted router link and stays in flow on request', () => {
    const wrapper = mountBar({ isFixed: false }, { 'aria-label': 'Sections' });
    const routed = wrapper.get('[data-router]');
    expect(routed.classes()).toContain('flex-col');
    expect(wrapper.get('nav').attributes('aria-label')).toBe('Sections');
    expect(wrapper.get('nav').classes()).not.toContain('fixed');
  });

  it('keeps the solid page-background bar by default', () => {
    expect(mountBar().get('nav').classes().join(' ')).toBe(
      'border-t border-border bg-background pb-[env(safe-area-inset-bottom)] fixed inset-x-0 bottom-0 z-sticky',
    );
  });

  it('paints the chrome glass material, top edge and upward shadow as glass', () => {
    const nav = mountBar({ variant: 'glass', isFixed: false }, { class: 'z-sticky md:hidden' }).get('nav');
    expect(nav.classes()).toEqual(
      expect.arrayContaining([
        'surface-glass',
        'border-t',
        'border-glass-edge',
        'shadow-(--glass-bottom-shadow)',
        'pb-[env(safe-area-inset-bottom)]',
        'z-sticky',
        'md:hidden',
      ]),
    );
    expect(nav.classes()).not.toContain('bg-background');
    expect(nav.classes()).not.toContain('border-border');
    expect(nav.get('ul').classes()).toEqual(expect.arrayContaining(['mx-auto', 'grid', 'max-w-lg']));
  });

  it('paints no surface when transparent and keeps the border', () => {
    const nav = mountBar({ variant: 'transparent' }).get('nav');
    expect(nav.classes()).toEqual(expect.arrayContaining(['bg-transparent', 'border-t', 'border-border']));
    expect(nav.classes()).not.toContain('bg-background');
  });

  it('draws its icon prop at 20px, with the badge on its corner, and lets the icon slot replace it', () => {
    const item = mount(BottomNavMenuItem, {
      props: { icon: Inbox },
      slots: { default: () => 'Inbox', badge: () => h('b', '3') },
    });
    expect(item.get('svg').attributes('width')).toBe('20');
    expect(item.get('b').element.parentElement!.className).toContain('absolute');

    const own = mount(BottomNavMenuItem, {
      props: { icon: Inbox },
      slots: { default: () => 'Inbox', icon: () => h('i') },
    });
    expect(own.find('i').exists()).toBe(true);
    expect(own.find('svg').exists()).toBe(false);
  });

  it('localizes the default landmark name', () => {
    const wrapper = mount(
      defineComponent({
        render: () =>
          h(LocaleProvider, { messages: { 'BottomNavMenu.label': 'Hauptmenü' } }, () =>
            h(BottomNavMenu, null, () => h(BottomNavMenuItem, { href: '/' }, () => 'Start')),
          ),
      }),
    );
    expect(wrapper.get('nav').attributes('aria-label')).toBe('Hauptmenü');
  });
});
