import { afterEach, expect, it } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { defineComponent, h, nextTick, ref, type VNode } from 'vue';
import { userEvent } from 'vitest/browser';
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '@src/presentation/nav/dropdownMenu';
import { MenuCheckboxItem, MenuItem, MenuSub, MenuSubContent, MenuSubTrigger } from '@src/presentation/nav/menu';
import { Menubar, MenubarContent, MenubarMenu, MenubarTrigger } from '@src/presentation/nav/menubar';
import '@src/index.css';

let wrapper: VueWrapper | null = null;
afterEach(() => {
  wrapper?.unmount();
  wrapper = null;
  document.body.innerHTML = '';
});

function row(text: string): HTMLElement {
  const found = [...document.querySelectorAll<HTMLElement>('[role^=menuitem]')].find(
    (node) => node.textContent?.trim() === text,
  );
  if (!found) throw new Error(`No menu row labelled ${text}`);
  return found;
}

function surfaces(): Array<HTMLElement> {
  return [...document.querySelectorAll<HTMLElement>('[role=menu]')];
}

function mountDropdown(): { open: ReturnType<typeof ref<boolean>>; picked: Array<string> } {
  const open = ref(false);
  const picked: Array<string> = [];
  wrapper = mount(
    defineComponent({
      setup: () => () =>
        h('div', { style: 'padding: 40px' }, [
          h(DropdownMenu, { open: open.value, 'onUpdate:open': (next: boolean) => (open.value = next) }, () => [
            h(DropdownMenuTrigger, null, () => 'Actions'),
            h(DropdownMenuContent, { class: 'w-48' }, () => [
              h(MenuItem, { onSelect: () => picked.push('New') }, () => 'New'),
              h(MenuSub, null, () => [
                h(MenuSubTrigger, null, () => 'Share'),
                h(MenuSubContent, { class: 'w-40' }, () => [
                  h(MenuItem, { onSelect: () => picked.push('Email') }, () => 'Email'),
                  h(MenuItem, { onSelect: () => picked.push('Link') }, () => 'Link'),
                ]),
              ]),
              h(MenuCheckboxItem, { canCloseOnSelect: false }, () => 'Pinned'),
            ]),
          ]),
        ]),
    }),
    { attachTo: document.body },
  );
  return { open, picked };
}

/** Mounts a bar of two menus, `File` and `Edit`, of one row each. */
function mountMenubar(): void {
  const entry = (name: string, row: string): VNode =>
    h(MenubarMenu, { value: name }, () => [
      h(MenubarTrigger, null, () => name),
      h(MenubarContent, { class: 'w-40' }, () => h(MenuItem, null, () => row)),
    ]);
  wrapper = mount(
    defineComponent({
      setup: () => () =>
        h('div', { style: 'padding: 40px' }, [h(Menubar, null, () => [entry('File', 'New'), entry('Edit', 'Undo')])]),
    }),
    { attachTo: document.body },
  );
}

const focusedText = (): string | undefined => document.activeElement?.textContent?.trim();

it.each(['arrow key', 'hover'])('hands focus to the bar trigger of the menu switched to by %s', async (by) => {
  mountMenubar();
  row('File').focus();
  await userEvent.keyboard('{ArrowDown}');
  await expect.poll(focusedText).toBe('New');
  if (by === 'hover') await userEvent.hover(row('Edit'));
  else await userEvent.keyboard('{ArrowRight}');
  await expect.poll(focusedText).toBe('Undo');
  await expect.poll(() => surfaces().length).toBe(1);
  await userEvent.keyboard('{Escape}');
  await expect.poll(() => surfaces().length).toBe(0);
  await expect.poll(() => document.activeElement).toBe(row('Edit'));
});

it('walks into a submenu beside its trigger with the keyboard and back out', async () => {
  const { open } = mountDropdown();
  const trigger = document.querySelector<HTMLElement>('[aria-haspopup=menu]')!;
  trigger.focus();
  await userEvent.keyboard('{Enter}');
  await expect.poll(() => surfaces().length).toBe(1);
  await expect.poll(() => document.activeElement?.textContent?.trim()).toBe('New');
  await userEvent.keyboard('{ArrowDown}{ArrowRight}');
  await expect.poll(() => surfaces().length).toBe(2);
  await expect.poll(() => document.activeElement?.textContent?.trim()).toBe('Email');
  const shareBox = row('Share').getBoundingClientRect();
  const submenuBox = surfaces()[1]!.getBoundingClientRect();
  expect(submenuBox.left).toBeGreaterThanOrEqual(shareBox.right - 8);
  await userEvent.keyboard('{ArrowLeft}');
  await expect.poll(() => surfaces().length).toBe(1);
  expect(document.activeElement).toBe(row('Share'));
  expect(open.value).toBe(true);
});

it('opens a submenu on mouse rest and closes the whole tree for a submenu pick', async () => {
  const { open, picked } = mountDropdown();
  await userEvent.click(document.querySelector<HTMLElement>('[aria-haspopup=menu]')!);
  await expect.poll(() => surfaces().length).toBe(1);
  await userEvent.hover(row('Share'));
  await expect.poll(() => surfaces().length).toBe(2);
  expect(document.activeElement).toBe(row('Share'));
  await userEvent.hover(row('Link'));
  await expect.poll(() => document.activeElement).toBe(row('Link'));
  await userEvent.click(row('Link'));
  await nextTick();
  expect(picked).toEqual(['Link']);
  expect(open.value).toBe(false);
});

it('keeps the menu open while an opted-out checkbox row toggles', async () => {
  const { open } = mountDropdown();
  await userEvent.click(document.querySelector<HTMLElement>('[aria-haspopup=menu]')!);
  await expect.poll(() => surfaces().length).toBe(1);
  await userEvent.click(row('Pinned'));
  expect(row('Pinned').getAttribute('aria-checked')).toBe('true');
  expect(open.value).toBe(true);
});

it('follows a link row once from a real Enter and Space, then closes the menu', async () => {
  for (const press of ['{Enter}', ' ']) {
    const open = ref(false);
    const clicks: Array<string> = [];
    /* Counts each activation and keeps the test page where it is. */
    const record = (event: MouseEvent): void => {
      const link = (event.target as Element).closest('a');
      if (!link) return;
      clicks.push(link.getAttribute('href') ?? '');
      event.preventDefault();
    };
    document.addEventListener('click', record);
    wrapper = mount(
      defineComponent({
        setup: () => () =>
          h(DropdownMenu, { open: open.value, 'onUpdate:open': (next: boolean) => (open.value = next) }, () => [
            h(DropdownMenuTrigger, null, () => 'Account'),
            h(DropdownMenuContent, { class: 'w-48' }, () => [
              h(MenuItem, { href: '#account-settings' }, () => 'Settings'),
              h(MenuItem, { href: 'https://example.com/help', target: '_blank' }, () => 'Help'),
            ]),
          ]),
      }),
      { attachTo: document.body },
    );
    document.querySelector<HTMLElement>('[aria-haspopup=menu]')!.focus();
    await userEvent.keyboard('{Enter}');
    await expect.poll(() => document.activeElement?.textContent?.trim()).toBe('Settings');
    expect(document.activeElement?.tagName).toBe('A');
    await userEvent.keyboard(press);
    await expect.poll(() => open.value).toBe(false);
    expect(clicks).toEqual(['#account-settings']);
    document.removeEventListener('click', record);
    wrapper.unmount();
    wrapper = null;
    document.body.innerHTML = '';
  }
});
