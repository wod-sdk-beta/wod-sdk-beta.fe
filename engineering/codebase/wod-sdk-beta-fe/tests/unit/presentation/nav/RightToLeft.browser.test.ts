import { afterEach, describe, expect, it } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { h, type VNode } from 'vue';
import { Breadcrumb, NavItem, Pagination, SidebarMenu, SidebarMenuGroup, TableOfContents } from '@src/presentation/nav';
import '@src/index.css';

/* The computed result of the logical classes and mirrored icons, which only a real engine resolves. */

let wrapper: VueWrapper | null = null;

afterEach(() => {
  wrapper?.unmount();
  wrapper = null;
  document.body.innerHTML = '';
});

function show(direction: 'ltr' | 'rtl', render: () => VNode): void {
  wrapper?.unmount();
  wrapper = mount({ render: () => h('div', { dir: direction }, [render()]) }, { attachTo: document.body });
}

const get = (selector: string): HTMLElement => document.querySelector<HTMLElement>(selector)!;

/** Returns which way the chevrons of a component point, mirrored or not, by their computed style. */
function turnsOf(selector: string): Array<string> {
  return [...document.querySelectorAll(selector)].map((icon) => {
    const { scale, rotate } = getComputedStyle(icon);
    return `${scale} ${rotate}`;
  });
}

describe('navigation in right-to-left', () => {
  it.each([
    ['Breadcrumb', () => h(Breadcrumb, { items: [{ label: 'Home', href: '#h' }, { label: 'June' }] }), 1],
    ['Pagination', () => h(Pagination, { page: 2, pageCount: 9 }), 4],
    ['SidebarMenuGroup', () => h(SidebarMenu, null, () => h(SidebarMenuGroup, { label: 'More' }, () => 'Item')), 1],
  ])('turns the chevrons of %s around', (_name, render, count) => {
    show('ltr', render);
    const ltr = turnsOf('svg');
    expect(ltr).toEqual(Array<string>(count).fill('none none'));
    show('rtl', render);
    const rtl = turnsOf('svg');
    expect(rtl).toHaveLength(count);
    for (const turn of rtl) expect(turn).not.toBe('none none');
  });

  it('sets a nav item flush to its start and indents a nested heading from there', () => {
    show('rtl', () =>
      h('div', { style: 'width: 300px' }, [
        h(NavItem, { href: '#a', id: 'item' }, () => 'Reports'),
        h(TableOfContents, {
          items: [
            { id: 'top', label: 'Top' },
            { id: 'nested', label: 'Nested', depth: 1 },
          ],
        }),
      ]),
    );
    expect(getComputedStyle([...get('#item').querySelectorAll('span')].at(-1)!).textAlign).toBe('start');
    const nested = getComputedStyle(get('[href="#nested"]').parentElement!);
    expect(nested.paddingLeft).toBe('0px');
    expect(nested.paddingRight).not.toBe('0px');
  });
});
