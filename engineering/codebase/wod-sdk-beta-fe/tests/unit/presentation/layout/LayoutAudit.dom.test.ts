import { afterEach, describe, expect, it } from 'vitest';
import { h, nextTick, type Component } from 'vue';
import { mount, type VueWrapper } from '@vue/test-utils';
import { AppShell, AppShellContent, AppShellMain, AppShellSidebar, DividerLayout } from '@src/presentation/layout';
import { SidebarMenu, SidebarMenuItem } from '@src/presentation/nav';

/*
 * FE3-16 / FE3-18 / FE3-27: a decorative rule carries no separator role, the shell content pads with the `lg` gutter
 * unless told otherwise, and the sidebar rail leaves the one navigation landmark to the menu inside it.
 */

const wrappers: VueWrapper[] = [];
afterEach(() => {
  wrappers.splice(0).forEach((wrapper) => wrapper.unmount());
  document.body.innerHTML = '';
});

describe('DividerLayout', () => {
  it('a decorative DividerLayout renders role none', () => {
    const plain = mount(DividerLayout as Component, { props: { orientation: 'vertical', isDecorative: true } });
    const labelled = mount(DividerLayout as Component, { props: { label: 'or', isDecorative: true } });
    wrappers.push(plain, labelled);
    for (const view of [plain, labelled]) {
      expect(view.attributes('role')).toBe('none');
      expect(view.attributes('aria-orientation')).toBeUndefined();
    }
    expect(labelled.text()).toBe('or');
  });

  it('a divider without isDecorative stays a separator', () => {
    const plain = mount(DividerLayout as Component, { props: { orientation: 'horizontal' } });
    const labelled = mount(DividerLayout as Component, { props: { label: 'or' } });
    wrappers.push(plain, labelled);
    expect(plain.attributes('role')).toBe('separator');
    expect(plain.attributes('aria-orientation')).toBe('horizontal');
    expect(labelled.attributes('role')).toBe('separator');
  });
});

describe('AppShellContent', () => {
  it('AppShellContent defaults to the lg gutter', () => {
    const wrapper = mount(AppShellContent as Component);
    wrappers.push(wrapper);
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['p-3', 'sm:p-6', 'xl:p-8']));
    expect(wrapper.classes()).not.toContain('p-6');
  });

  it('an md gutter is still asked for by name', () => {
    const wrapper = mount(AppShellContent as Component, { props: { gutter: 'md' } });
    wrappers.push(wrapper);
    expect(wrapper.classes()).toContain('p-6');
  });
});

describe('AppShellSidebar', () => {
  it('an AppShell with a SidebarMenu has one navigation landmark', async () => {
    const wrapper = mount(AppShell, {
      props: { sidebarBreakpoint: 'sm' },
      slots: {
        default: () => [
          h(AppShellSidebar, null, () =>
            h(SidebarMenu as Component, null, () => h(SidebarMenuItem, { href: '#/one' }, () => 'One')),
          ),
          h(AppShellMain, null, () => h('p', 'Page')),
        ],
      },
      attachTo: document.body,
    });
    wrappers.push(wrapper);
    await nextTick();
    expect(document.querySelectorAll('nav, [role=navigation]')).toHaveLength(1);
    const rail = document.querySelector('aside')!;
    expect(rail.querySelectorAll('nav')).toHaveLength(1);
    expect(rail.querySelector('nav')!.hasAttribute('aria-label')).toBe(true);
  });

  it('a sidebar with plain content renders a div, not a nav', async () => {
    const wrapper = mount(AppShell, {
      props: { sidebarBreakpoint: 'sm' },
      slots: { default: () => [h(AppShellSidebar, null, () => 'Links'), h(AppShellMain, null, () => h('p', 'Page'))] },
      attachTo: document.body,
    });
    wrappers.push(wrapper);
    await nextTick();
    const rail = document.querySelector('aside')!;
    expect(rail.querySelectorAll('nav')).toHaveLength(0);
    expect(rail.firstElementChild!.tagName).toBe('DIV');
    expect(rail.firstElementChild!.textContent).toBe('Links');
  });

  it('an open drawer sidebar has one navigation landmark and a div around plain content', async () => {
    const mountDrawer = (content: () => unknown) => {
      const wrapper = mount(AppShell, {
        props: { isSidebarCollapsed: true, sidebarOpen: true },
        slots: { default: () => [h(AppShellSidebar, null, content), h(AppShellMain, null, () => h('p', 'Page'))] },
        attachTo: document.body,
      });
      wrappers.push(wrapper);
      return wrapper;
    };
    mountDrawer(() => h(SidebarMenu as Component, null, () => h(SidebarMenuItem, { href: '#/one' }, () => 'One')));
    await nextTick();
    const drawer = document.querySelector('[role=dialog]')!;
    expect(drawer).not.toBeNull();
    expect(document.querySelectorAll('nav, [role=navigation]')).toHaveLength(1);
    expect(drawer.querySelectorAll('nav')).toHaveLength(1);

    wrappers.splice(0).forEach((wrapper) => wrapper.unmount());
    document.body.innerHTML = '';
    mountDrawer(() => 'Links');
    await nextTick();
    const plain = document.querySelector('[role=dialog]')!;
    expect(plain.querySelectorAll('nav')).toHaveLength(0);
    const box = [...plain.querySelectorAll('*')].find(
      (node) => node.children.length === 0 && node.textContent === 'Links',
    );
    expect(box!.tagName).toBe('DIV');
  });
});
