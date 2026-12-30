import { afterEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h, nextTick } from 'vue';
import { mount, type VueWrapper } from '@vue/test-utils';
import {
  AppShell,
  AppShellContent,
  AppShellHeader,
  AppShellMain,
  AppShellSidebar,
  Navbar,
  useAppShell,
  type AppShellContextValue,
} from '@src/presentation/layout';
import { NavItem } from '@src/presentation/nav';
import { stubMediaQueries } from '../../../support/Viewport';

afterEach(() => {
  vi.restoreAllMocks();
});

function shell(props: Record<string, unknown>, children: () => Array<unknown>) {
  return mount(AppShell, { props, slots: { default: children }, attachTo: document.body });
}

/** The shell root is the first element; a dev-build leading comment may sit before it. */
function root(wrapper: VueWrapper): HTMLElement {
  return wrapper.element.nodeType === 1
    ? (wrapper.element as HTMLElement)
    : (wrapper.element.nextElementSibling as HTMLElement);
}

describe('app shell scrolling', () => {
  it('owns the viewport and scrolls only the main region by default', () => {
    const wrapper = shell({}, () => [
      h(AppShellHeader, null, () => 'Top'),
      h(AppShellMain, { class: 'main' }, () => h(AppShellContent, { class: 'content' }, () => 'Body')),
    ]);
    expect(root(wrapper).className).toContain('h-dvh');
    expect(root(wrapper).className).toContain('overflow-hidden');
    const main = wrapper.get('.main');
    expect(main.classes()).toEqual(expect.arrayContaining(['min-h-0', 'overflow-y-scroll']));
    expect(wrapper.get('.content').classes()).not.toContain('overflow-y-scroll');
  });

  it('scrolls the document when asked, as a page does', () => {
    const wrapper = shell({ scroll: 'document' }, () => [h(AppShellMain, { class: 'main' }, () => 'Body')]);
    expect(root(wrapper).className).toContain('min-h-svh');
    expect(root(wrapper).className).not.toContain('overflow-hidden');
    expect(wrapper.get('.main').classes()).not.toContain('overflow-y-scroll');
  });

  it('reserves no sidebar column for a top-bar app', () => {
    const wrapper = shell({}, () => [h(AppShellHeader, null, () => 'Top'), h(AppShellMain, null, () => 'Body')]);
    expect(root(wrapper).style.gridTemplate).not.toContain('sidebar');
  });

  it('floors the content column at zero so wide content cannot widen the shell', () => {
    const wrapper = shell({}, () => [h(AppShellHeader, null, () => 'Top'), h(AppShellMain, null, () => 'Body')]);
    expect(root(wrapper).style.gridTemplate).toMatch(/minmax\(0(px)?, 1fr\)$/);
  });

  it('places a sidebar column when the children include one, or when told to', async () => {
    // Every breakpoint query answers "wide", so the sidebar sits in the grid instead of a drawer.
    stubMediaQueries(() => true);
    const withSidebar = shell({}, () => [
      h(AppShellHeader, null, () => 'Top'),
      h(AppShellSidebar, null, () => 'Nav'),
      h(AppShellMain, null, () => 'Body'),
    ]);
    const explicit = shell({ navigation: 'vertical' }, () => [h(AppShellMain, null, () => 'Body')]);
    const forcedTop = shell({ navigation: 'horizontal' }, () => [
      h(AppShellSidebar, null, () => 'Nav'),
      h(AppShellMain, null, () => 'Body'),
    ]);
    await nextTick();
    expect(root(withSidebar).style.gridTemplate).toContain('sidebar');
    expect(root(explicit).style.gridTemplate).toContain('sidebar');
    expect(root(forcedTop).style.gridTemplate).not.toContain('sidebar');
  });

  it('lets the main region render outside a shell with document scrolling', () => {
    const wrapper = mount(AppShellMain, { attrs: { class: 'loose' }, slots: { default: () => 'Body' } });
    expect(wrapper.get('main').classes()).not.toContain('overflow-y-scroll');
  });
});

describe('app shell sidebar collapse', () => {
  /** Answers every media query alike, so the viewport is wide past every breakpoint or narrow under all of them. */
  function viewport(isWide: boolean): void {
    stubMediaQueries(() => isWide);
  }

  /** Mounts a shell with a sidebar and a probe that reads the context the sidebar reads. */
  async function sidebarShell(props: Record<string, unknown>) {
    let context!: AppShellContextValue;
    const Probe = defineComponent({
      setup() {
        context = useAppShell();
        return () => h('i', { 'data-probe': '' });
      },
    });
    const wrapper = shell(props, () => [
      h(AppShellHeader, null, () => 'Top'),
      h(AppShellSidebar, null, () => 'Nav'),
      h(AppShellMain, null, () => h(Probe)),
    ]);
    await nextTick();
    return { wrapper, context };
  }

  it('renders the sidebar beside the page at a wide viewport when the prop is omitted', async () => {
    viewport(true);
    const { wrapper, context } = await sidebarShell({});
    expect(context.isSidebarCollapsed.value).toBe(false);
    expect(document.querySelector('aside')).not.toBeNull();
    expect(root(wrapper).style.gridTemplate).toContain('sidebar');
  });

  it('collapses the sidebar to a drawer at a wide viewport when isSidebarCollapsed is true', async () => {
    viewport(true);
    const { wrapper, context } = await sidebarShell({ isSidebarCollapsed: true });
    expect(context.isSidebarCollapsed.value).toBe(true);
    expect(document.querySelector('aside')).toBeNull();
    expect(root(wrapper).style.gridTemplate).not.toContain('sidebar');
  });

  it('still collapses below the breakpoint when the prop is omitted', async () => {
    viewport(false);
    const { wrapper, context } = await sidebarShell({});
    expect(context.isSidebarCollapsed.value).toBe(true);
    expect(document.querySelector('aside')).toBeNull();
    expect(root(wrapper).style.gridTemplate).not.toContain('sidebar');
  });

  it('follows the prop as it changes', async () => {
    viewport(true);
    const { wrapper, context } = await sidebarShell({});
    await wrapper.setProps({ isSidebarCollapsed: true });
    expect(context.isSidebarCollapsed.value).toBe(true);
    expect(document.querySelector('aside')).toBeNull();
    await wrapper.setProps({ isSidebarCollapsed: undefined });
    expect(context.isSidebarCollapsed.value).toBe(false);
    expect(document.querySelector('aside')).not.toBeNull();
  });
});

describe('navbar orientations', () => {
  it('renders a full-width top bar whose items size to their labels', () => {
    const wrapper = mount(Navbar, {
      slots: { start: () => h(NavItem, { class: 'item', isActive: true }, () => 'Deployments') },
    });
    const bar = wrapper.get('header');
    expect(bar.classes()).toEqual(expect.arrayContaining(['w-full', 'border-b', 'bg-card']));
    expect(wrapper.get('.item').classes()).toEqual(expect.arrayContaining(['w-auto', 'whitespace-nowrap']));
    expect(wrapper.get('.item').classes()).not.toContain('w-full');
  });

  it('renders a full-height rail whose items fill the row', () => {
    const wrapper = mount(Navbar, {
      props: { orientation: 'vertical' },
      slots: {
        start: () => 'Brand',
        center: () => h(NavItem, { class: 'item' }, () => 'Servers'),
        end: () => 'Account',
      },
    });
    const bar = wrapper.get('header');
    expect(bar.classes()).toEqual(expect.arrayContaining(['h-full', 'flex-col', 'border-e']));
    expect(bar.classes()).not.toContain('h-14');
    expect(wrapper.get('.item').classes()).toContain('w-full');
    expect(bar.text()).toBe('BrandServersAccount');
  });

  it('paints the requested surface, and a tone still wins', () => {
    const glass = mount(Navbar, { props: { variant: 'glass' }, slots: { start: () => 'Brand' } });
    const bare = mount(Navbar, { props: { variant: 'transparent' }, slots: { start: () => 'Brand' } });
    expect(glass.get('header').classes()).toEqual(
      expect.arrayContaining(['surface-glass', 'surface-blur', 'border-glass-edge', 'shadow-(--glass-shadow)']),
    );
    expect(bare.get('header').classes()).toContain('bg-transparent');
  });

  it('keeps a sidebar item full width outside any navbar', () => {
    const wrapper = mount(NavItem, { slots: { default: () => 'Secrets' } });
    expect(wrapper.get('a').classes()).toContain('w-full');
  });
});
