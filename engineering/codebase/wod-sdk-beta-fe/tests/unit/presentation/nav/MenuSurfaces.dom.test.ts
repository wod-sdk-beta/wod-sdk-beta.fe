import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import {
  Fragment,
  createCommentVNode,
  defineComponent,
  h,
  nextTick,
  ref,
  shallowRef,
  type Component,
  type VNode,
} from 'vue';
import { AnchoredPositioner, DismissableLayer, Portal } from '@src/foundation/primitives';
import { ContextMenu, ContextMenuContent, ContextMenuTrigger } from '@src/presentation/nav/contextMenu';
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '@src/presentation/nav/dropdownMenu';
import { Menu, MenuItem } from '@src/presentation/nav/menu';
import { Menubar, MenubarContent, MenubarMenu, MenubarTrigger } from '@src/presentation/nav/menubar';
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from '@src/presentation/nav/navigationMenu';
import { settle } from '../../../support/Async';

beforeEach(() => {
  // happy-dom lays nothing out, so FocusScope would treat every row as hidden and focus nothing.
  vi.spyOn(HTMLElement.prototype, 'checkVisibility').mockReturnValue(true);
});

function render(node: () => VNode | ReadonlyArray<VNode>): VueWrapper {
  return mount(defineComponent({ setup: () => () => node() }), { attachTo: document.body });
}

function surface(): HTMLElement | null {
  return document.querySelector<HTMLElement>('[role=menu]');
}

function row(text: string): HTMLElement {
  const found = [...document.querySelectorAll<HTMLElement>('[role=menuitem]')].find(
    (node) => node.textContent?.trim() === text,
  );
  if (!found) throw new Error(`No menu row labelled ${text}`);
  return found;
}

function key(target: Element, name: string): void {
  target.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }));
}

/** Stops the clock `Presence` ends an exit by, so a closing surface stays mounted. */
function holdExits(): void {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'requestAnimationFrame', 'cancelAnimationFrame'] });
}

const rows = (): Array<VNode> => [
  h(MenuItem, null, () => 'Rename'),
  h(MenuItem, null, () => 'Move'),
  h(MenuItem, { isDisabled: true }, () => 'Archive'),
];

/** Each wrapper that opens a `Menu`, open from its first render. */
const wrappers: ReadonlyArray<{ name: string; tree: (surfaceProps: Record<string, unknown>) => VNode }> = [
  {
    name: 'DropdownMenuContent',
    tree: (attrs) =>
      h(DropdownMenu, { defaultOpen: true }, () => [
        h(DropdownMenuTrigger, null, () => 'Actions'),
        h(DropdownMenuContent, attrs, rows),
      ]),
  },
  {
    name: 'MenubarContent',
    tree: (attrs) =>
      h(Menubar, { defaultValue: 'file' }, () =>
        h(MenubarMenu, { value: 'file' }, () => [
          h(MenubarTrigger, null, () => 'File'),
          h(MenubarContent, attrs, rows),
        ]),
      ),
  },
  {
    name: 'ContextMenuContent',
    tree: (attrs) =>
      h(ContextMenu, null, () => [
        h(ContextMenuTrigger, { 'data-trigger': '' }, () => 'Area'),
        h(ContextMenuContent, attrs, rows),
      ]),
  },
];

describe('a menu surface', () => {
  it.each(wrappers)('takes the class and the surface props of $name on one element', async ({ tree }) => {
    render(() => tree({ class: 'w-48', variant: 'glassMenu', 'aria-label': 'File actions' }));
    await settle();
    const area = document.querySelector('[data-trigger]');
    if (area) key(area, 'ContextMenu');
    await settle();
    const node = surface()!;
    expect(node.getAttribute('aria-label')).toBe('File actions');
    expect([...node.classList]).toEqual(expect.arrayContaining(['w-48', 'surface-glass-menu', 'gap-0.5']));
    expect(row('Rename').parentElement).toBe(node);
  });

  it('mounts no portal, positioner or layer while closed', async () => {
    const anchor = document.body.appendChild(document.createElement('button'));
    const open = ref(false);
    const wrapper = render(() => h(Menu, { open: open.value, anchor }, rows));
    await settle();
    for (const part of [Portal, AnchoredPositioner, DismissableLayer] as Array<Component>) {
      expect(wrapper.findAllComponents(part)).toHaveLength(0);
    }
    open.value = true;
    await settle();
    expect(surface()).not.toBeNull();
    open.value = false;
    await vi.waitFor(() => expect(surface()).toBeNull());
    await nextTick();
    expect(wrapper.findAllComponents(Portal)).toHaveLength(0);
  });

  it('focuses the requested end again when it reopens before its exit ends', async () => {
    holdExits();
    render(() =>
      h(DropdownMenu, null, () => [h(DropdownMenuTrigger, null, () => 'Actions'), h(DropdownMenuContent, null, rows)]),
    );
    const trigger = document.querySelector<HTMLElement>('button')!;
    trigger.focus();
    key(trigger, 'ArrowDown');
    await settle();
    expect(document.activeElement).toBe(row('Rename'));
    key(row('Rename'), 'Escape');
    await settle();
    expect(surface()?.dataset.state).toBe('closed');
    key(trigger, 'ArrowUp');
    await settle();
    expect(surface()?.dataset.state).toBe('open');
    expect(document.activeElement).toBe(row('Move'));
  });

  it('activates a row once when a second click lands while the menu closes', async () => {
    holdExits();
    const picked: Array<string> = [];
    const followed: Array<boolean> = [];
    const record = (event: MouseEvent): void => {
      if ((event.target as Element).closest('a')) followed.push(!event.defaultPrevented);
    };
    document.addEventListener('click', record);
    render(() =>
      h(DropdownMenu, { defaultOpen: true }, () => [
        h(DropdownMenuTrigger, null, () => 'Actions'),
        h(DropdownMenuContent, null, () => [
          h(MenuItem, { onSelect: () => picked.push('Delete') }, () => 'Delete'),
          h(MenuItem, { href: '#help', onSelect: () => picked.push('Help') }, () => 'Help'),
        ]),
      ]),
    );
    await settle();
    row('Delete').click();
    await settle();
    row('Delete').click();
    row('Help').click();
    document.removeEventListener('click', record);
    expect(picked).toEqual(['Delete']);
    expect(followed).toEqual([false]);
  });
});

describe('a menu trigger', () => {
  it('anchors the menu to a child whose template opens with a comment', async () => {
    const Commented = defineComponent({
      inheritAttrs: false,
      setup:
        (_, { attrs, slots }) =>
        () =>
          h(Fragment, null, [createCommentVNode('why'), h('button', attrs, slots.default?.())]),
    });
    const wrapper = render(() =>
      h(DropdownMenu, { defaultOpen: true }, () => [
        h(DropdownMenuTrigger, { asChild: true }, () => h(Commented, null, () => 'Actions')),
        h(DropdownMenuContent, null, rows),
      ]),
    );
    await settle();
    expect(wrapper.getComponent(Menu).props('anchor')).toBe(document.querySelector('button'));
  });
});

describe('a navigation panel', () => {
  const panelTree = (modelValue: string | null, onUpdate: (value: string | null) => void): VNode =>
    h(NavigationMenu, { modelValue, 'onUpdate:modelValue': onUpdate }, () =>
      h(NavigationMenuList, null, () =>
        h(NavigationMenuItem, { value: 'docs' }, () => [
          h(NavigationMenuTrigger, null, () => 'Docs'),
          h(NavigationMenuContent, { 'data-panel': '' }, () =>
            h(NavigationMenuLink, { href: '/start' }, () => 'Start'),
          ),
        ]),
      ),
    );

  it('hands Escape to the layer below once it closed, with no exit animation to end', async () => {
    const active = shallowRef<string | null>('docs');
    const below = vi.fn();
    render(() => [
      h(DismissableLayer, { onEscape: below }, () => h('p', 'Below')),
      panelTree(active.value, (value) => (active.value = value)),
    ]);
    await settle();
    expect(document.querySelector('[data-panel]')).not.toBeNull();
    key(document.body, 'Escape');
    expect(active.value).toBeNull();
    expect(below).not.toHaveBeenCalled();
    await vi.waitFor(() => expect(document.querySelector('[data-panel]')).toBeNull());
    await settle();
    key(document.body, 'Escape');
    expect(below).toHaveBeenCalledOnce();
  });

  it('is a group named by its trigger, whose links each stay in the tab order', async () => {
    render(() =>
      h(NavigationMenu, { defaultValue: 'docs' }, () =>
        h(NavigationMenuList, null, () =>
          h(NavigationMenuItem, { value: 'docs' }, () => [
            h(NavigationMenuTrigger, null, () => 'Docs'),
            h(NavigationMenuContent, { 'data-panel': '' }, () => [
              h(NavigationMenuLink, { href: '/start' }, () => 'Start'),
              h(NavigationMenuLink, { href: '/guides' }, () => 'Guides'),
            ]),
          ]),
        ),
      ),
    );
    await settle();
    const [trigger, panel] = [document.querySelector('button')!, document.querySelector('[data-panel]')!];
    expect(panel.getAttribute('role')).toBe('group');
    expect(panel.getAttribute('aria-labelledby')).toBe(trigger.id);
    expect(trigger.getAttribute('aria-controls')).toBe(panel.id);
    // `aria-haspopup` would announce a menu, whose keys this panel does not have.
    expect(trigger.hasAttribute('aria-haspopup')).toBe(false);
    expect(Array.from(panel.querySelectorAll('a'), (link) => link.tabIndex)).toEqual([0, 0]);
    trigger.focus();
    key(trigger, 'ArrowRight');
    await settle();
    expect(document.activeElement).toBe(trigger);
  });

  it('drops the address of a link with a scheme it cannot navigate to', async () => {
    render(() =>
      h(NavigationMenu, null, () =>
        h(NavigationMenuList, null, () => [
          h(NavigationMenuLink, { href: 'javascript:alert(1)' }, () => 'Unsafe'),
          h(NavigationMenuLink, { href: '/docs' }, () => 'Docs'),
        ]),
      ),
    );
    await settle();
    expect([...document.querySelectorAll('a')].map((node) => node.getAttribute('href'))).toEqual([null, '/docs']);
  });

  it('moves between links and triggers with the arrow keys as one tab stop', async () => {
    render(() =>
      h(NavigationMenu, null, () =>
        h(NavigationMenuList, null, () => [
          h(NavigationMenuItem, { value: 'products' }, () => h(NavigationMenuTrigger, null, () => 'Products')),
          h(NavigationMenuItem, { value: 'docs' }, () => h(NavigationMenuLink, { href: '/docs' }, () => 'Docs')),
        ]),
      ),
    );
    await settle();
    const [trigger, link] = [document.querySelector('button')!, document.querySelector('a')!];
    expect([trigger.tabIndex, link.tabIndex]).toEqual([0, -1]);
    trigger.focus();
    key(trigger, 'ArrowRight');
    await settle();
    expect(document.activeElement).toBe(link);
    expect([trigger.tabIndex, link.tabIndex]).toEqual([-1, 0]);
  });
});

describe('a trigger tapped while another one is open', () => {
  /** What a tap dispatches: the finger enters and leaves the trigger before its click. */
  async function tap(target: HTMLElement): Promise<void> {
    for (const type of ['pointerenter', 'pointerdown', 'pointerup', 'pointerleave']) {
      target.dispatchEvent(new PointerEvent(type, { bubbles: type.length < 12, pointerType: 'touch' }));
      await settle();
    }
    target.click();
    await settle();
  }

  it.each([
    {
      name: 'MenubarTrigger',
      tree: (value: string) =>
        h(MenubarMenu, { value }, () => [h(MenubarTrigger, null, () => value), h(MenubarContent, null, rows)]),
      bar: Menubar,
    },
    {
      name: 'NavigationMenuTrigger',
      tree: (value: string) =>
        h(NavigationMenuItem, { value }, () => [
          h(NavigationMenuTrigger, null, () => value),
          h(NavigationMenuContent, null, () => value),
        ]),
      bar: NavigationMenu,
    },
  ])('opens its own $name in place of the open one', async ({ bar, tree }) => {
    render(() => h(bar as Component, null, () => ['first', 'second'].map(tree)));
    await settle();
    const [first, second] = [...document.querySelectorAll('button')];
    const expanded = (): Array<string | null> => [first!, second!].map((node) => node.getAttribute('aria-expanded'));
    await tap(first!);
    expect(expanded()).toEqual(['true', 'false']);
    await tap(second!);
    expect(expanded()).toEqual(['false', 'true']);
    await tap(second!);
    expect(expanded()).toEqual(['false', 'false']);
  });
});
