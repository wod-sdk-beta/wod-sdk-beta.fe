import { afterEach, expect, it } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { defineComponent, h, ref, type VNode } from 'vue';
import { userEvent } from 'vitest/browser';
import { FocusScope, Portal } from '@src/foundation/primitives';
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '@src/presentation/nav/dropdownMenu';
import { MenuItem } from '@src/presentation/nav/menu';
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from '@src/presentation/nav/navigationMenu';
import '@src/index.css';

let wrapper: VueWrapper | null = null;

afterEach(() => {
  wrapper?.unmount();
  wrapper = null;
  document.body.innerHTML = '';
  window.scrollTo(0, 0);
});

function render(node: () => VNode): void {
  wrapper = mount(defineComponent({ setup: () => () => node() }), { attachTo: document.body });
}

function query(selector: string): HTMLElement | null {
  return document.querySelector<HTMLElement>(selector);
}

/** Whether the element is what a reader sees at its own centre. */
function isOnTop(node: HTMLElement): boolean {
  const box = node.getBoundingClientRect();
  return node.contains(document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2));
}

/** A dialog on the modal tier, built from the primitives a `Modal` is built from. */
const inModal = (children: () => Array<VNode>): VNode =>
  h(Portal, null, () =>
    h('div', { role: 'dialog', class: 'fixed inset-0 z-modal bg-background p-10' }, [
      h(FocusScope, { isTrapped: true, isModal: true, canLoop: true }, children),
    ]),
  );

it('paints a dropdown menu opened from a modal above the modal', async () => {
  const picked: Array<string> = [];
  render(() =>
    inModal(() => [
      h(DropdownMenu, null, () => [
        h(DropdownMenuTrigger, null, () => 'Actions'),
        h(DropdownMenuContent, { class: 'w-48' }, () =>
          h(MenuItem, { onSelect: () => picked.push('New') }, () => 'New'),
        ),
      ]),
    ]),
  );
  await expect.poll(() => query('[aria-haspopup=menu]')).not.toBeNull();
  await userEvent.click(query('[aria-haspopup=menu]')!);
  await expect.poll(() => query('[role=menuitem]') !== null && isOnTop(query('[role=menuitem]')!)).toBe(true);
  await userEvent.click(query('[role=menuitem]')!);
  expect(picked).toEqual(['New']);
  expect(query('[role=dialog]')).not.toBeNull();
});

it('paints a navigation panel opened from a modal above the modal', async () => {
  render(() =>
    inModal(() => [
      h(NavigationMenu, null, () =>
        h(NavigationMenuList, null, () =>
          h(NavigationMenuItem, { value: 'docs' }, () => [
            h(NavigationMenuTrigger, null, () => 'Docs'),
            h(NavigationMenuContent, { 'data-panel': '' }, () => h(NavigationMenuLink, { href: '#a' }, () => 'Start')),
          ]),
        ),
      ),
    ]),
  );
  await expect.poll(() => query('nav button')).not.toBeNull();
  await userEvent.click(query('nav button')!);
  await expect.poll(() => query('[data-panel] a') !== null && isOnTop(query('[data-panel] a')!)).toBe(true);
});

it('hands focus back to the trigger of a panel that a hover switches away from', async () => {
  const entry = (name: string): VNode =>
    h(NavigationMenuItem, { value: name }, () => [
      h(NavigationMenuTrigger, null, () => name),
      h(NavigationMenuContent, { 'data-panel': name }, () => h(NavigationMenuLink, { href: '#a' }, () => 'Start')),
    ]);
  render(() => h(NavigationMenu, null, () => h(NavigationMenuList, null, () => [entry('Docs'), entry('Blog')])));
  await expect.poll(() => query('nav button')).not.toBeNull();
  const [docs, blog] = [...document.querySelectorAll<HTMLElement>('nav button')];
  docs!.focus();
  await userEvent.keyboard('{ArrowDown}');
  await expect.poll(() => query('[data-panel=Docs]')?.contains(document.activeElement)).toBe(true);
  await userEvent.hover(blog!);
  await expect.poll(() => query('[data-panel=Docs]')).toBeNull();
  expect(query('[data-panel=Blog]')).not.toBeNull();
  expect(document.activeElement).toBe(docs);
});

it.each(['menu', 'panel'] as const)('pops a %s in once and out whole, then unmounts it', async (kind) => {
  const isOpen = ref(false);
  const started: Array<string> = [];
  const record = (event: AnimationEvent): void => {
    if ((event.target as Element).closest('[data-surface]')) started.push(event.animationName);
  };
  document.addEventListener('animationstart', record);
  render(() =>
    kind === 'menu'
      ? h(DropdownMenu, { open: isOpen.value }, () => [
          h(DropdownMenuTrigger, null, () => 'Actions'),
          h(DropdownMenuContent, { 'data-surface': '' }, () => h(MenuItem, null, () => 'New')),
        ])
      : h(NavigationMenu, { modelValue: isOpen.value ? 'docs' : null }, () =>
          h(NavigationMenuList, null, () =>
            h(NavigationMenuItem, { value: 'docs' }, () => [
              h(NavigationMenuTrigger, null, () => 'Docs'),
              h(NavigationMenuContent, { 'data-surface': '' }, () => 'Guides'),
            ]),
          ),
        ),
  );
  isOpen.value = true;
  await expect.poll(() => started).toEqual(['pop-in']);
  await Promise.all(document.getAnimations().map((animation) => animation.finished));
  isOpen.value = false;
  await expect.poll(() => started).toEqual(['pop-in', 'pop-out']);
  const surface = query('[data-surface]')!;
  expect(surface.getAnimations().map((animation) => (animation as CSSAnimation).animationName)).toEqual(['pop-out']);
  expect(getComputedStyle(surface).borderTopWidth).toBe('1px');
  await expect.poll(() => query('[data-surface]')).toBeNull();
  document.removeEventListener('animationstart', record);
});

it('opens on the last row without moving the page, and scrolls its own list to it', async () => {
  render(() =>
    h('div', { style: 'height: 4000px; padding-top: 2000px' }, [
      h(DropdownMenu, null, () => [
        h(DropdownMenuTrigger, null, () => 'Actions'),
        h(DropdownMenuContent, { class: 'max-h-40 overflow-y-auto' }, () =>
          Array.from({ length: 30 }, (_, index) => h(MenuItem, { key: index }, () => `Row ${index}`)),
        ),
      ]),
    ]),
  );
  const trigger = query('[aria-haspopup=menu]')!;
  trigger.scrollIntoView({ block: 'center' });
  trigger.focus({ preventScroll: true });
  const before = window.scrollY;
  expect(before).toBeGreaterThan(1000);
  await userEvent.keyboard('{ArrowUp}');
  await expect.poll(() => document.activeElement?.textContent?.trim()).toBe('Row 29');
  await expect.poll(() => isOnTop(document.activeElement as HTMLElement)).toBe(true);
  expect(window.scrollY).toBe(before);
});
