import { beforeEach, describe, expect, it, vi } from 'vitest';
import { h, type VNode } from 'vue';
import { mount, type VueWrapper } from '@vue/test-utils';
import {
  CommandPaletteModal,
  CommandPaletteModalContent,
  CommandPaletteModalEmpty,
  CommandPaletteModalGroup,
  CommandPaletteModalInput,
  CommandPaletteModalItem,
  CommandPaletteModalList,
  CommandPaletteModalSeparator,
} from '@src/presentation/overlays';
import { settle } from '../../../support/Async';

beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, 'checkVisibility').mockReturnValue(true);
});

interface Row {
  readonly value: string;
  readonly props?: Record<string, unknown>;
}

const Rows: ReadonlyArray<Row> = [
  { value: 'Open file' },
  { value: 'Rename', props: { isDisabled: true } },
  { value: 'Settings', props: { searchText: 'preferences theme' } },
  { value: 'Sign out', props: { canCloseOnSelect: false } },
];

function mountPalette(props: Record<string, unknown> = {}) {
  const onSelect = vi.fn<(value: string) => void>();
  const row = ({ value, props: rowProps }: Row): VNode =>
    h(CommandPaletteModalItem, { value, onSelect: () => onSelect(value), ...rowProps }, () => value);
  const wrapper = mount(CommandPaletteModal, {
    props: { defaultOpen: true, ...props },
    slots: {
      default: () =>
        h(CommandPaletteModalContent, null, () => [
          h(CommandPaletteModalInput),
          h(CommandPaletteModalList, null, () => [
            h(CommandPaletteModalEmpty, null, () => 'Nothing found'),
            h(CommandPaletteModalGroup, { label: 'File' }, () => Rows.slice(0, 2).map(row)),
            h(CommandPaletteModalSeparator, { class: 'my-4' }),
            h(CommandPaletteModalGroup, null, {
              label: () => h('b', 'Account'),
              default: () => Rows.slice(2).map(row),
            }),
          ]),
        ]),
    },
    attachTo: document.body,
  });
  return { wrapper, onSelect };
}

const input = (): HTMLInputElement => document.querySelector<HTMLInputElement>('input[role=combobox]')!;
const options = (): Array<string | null> =>
  [...document.querySelectorAll('[role=option]')].map((option) => option.textContent);
const active = (): HTMLElement | null =>
  document.getElementById(input().getAttribute('aria-activedescendant') ?? 'none');

async function press(key: string): Promise<void> {
  input().dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
  await settle();
}

async function search(text: string): Promise<void> {
  input().value = text;
  input().dispatchEvent(new Event('input', { bubbles: true }));
  await settle();
}

const lastOpen = (wrapper: VueWrapper): unknown => wrapper.emitted('update:open')?.at(-1);

describe('CommandPaletteModal', () => {
  it('focuses its field, wired to the list, with the first enabled item active', async () => {
    mountPalette();
    await settle();
    expect(document.activeElement).toBe(input());
    expect(document.getElementById(input().getAttribute('aria-controls')!)?.getAttribute('role')).toBe('listbox');
    expect(active()?.textContent).toBe('Open file');
    expect(active()?.getAttribute('aria-selected')).toBe('true');
  });

  it('keeps the items whose search text matches, and says when none does', async () => {
    const { wrapper } = mountPalette();
    await settle();
    expect(document.querySelector('[role=status]')).toBeNull();
    await search('THEME');
    expect(options()).toEqual(['Settings']);
    expect(active()?.textContent).toBe('Settings');
    expect(wrapper.emitted('update:inputValue')).toEqual([['THEME']]);

    await search('zzz');
    expect(options()).toEqual([]);
    expect(active()).toBeNull();
    expect(document.querySelector('[role=status]')?.textContent).toBe('Nothing found');
  });

  it('takes the caller predicate', async () => {
    mountPalette({ filter: (text: string, query: string) => text.startsWith(query) });
    await settle();
    await search('S');
    expect(options()).toEqual(['Sign out']);
  });

  it('walks the enabled items with the arrows and wraps', async () => {
    mountPalette();
    await settle();
    await press('ArrowDown');
    expect(active()?.textContent).toBe('Settings');
    await press('ArrowDown');
    await press('ArrowDown');
    expect(active()?.textContent).toBe('Open file');
    await press('ArrowUp');
    expect(active()?.textContent).toBe('Sign out');
  });

  it('scrolls the item Home and End reach into view', async () => {
    mountPalette();
    await settle();
    const scrolled = vi.spyOn(Element.prototype, 'scrollIntoView').mockImplementation(() => undefined);
    await press('End');
    expect(active()?.textContent).toBe('Sign out');
    expect(scrolled.mock.contexts).toEqual([active()]);
    await press('Home');
    expect(active()?.textContent).toBe('Open file');
    expect(scrolled.mock.contexts.at(-1)).toBe(active());
  });

  it('selects the active item with Enter and closes', async () => {
    const { wrapper, onSelect } = mountPalette();
    await settle();
    await press('Enter');
    expect(onSelect).toHaveBeenCalledExactlyOnceWith('Open file');
    expect(lastOpen(wrapper)).toEqual([false]);
  });

  it('stays open after an item that says so, by key and by click', async () => {
    const { wrapper, onSelect } = mountPalette();
    await settle();
    await press('End');
    await press('Enter');
    active()!.click();
    await settle();
    expect(onSelect.mock.calls).toEqual([['Sign out'], ['Sign out']]);
    expect(wrapper.emitted('update:open')).toBeUndefined();
  });

  it('follows the pointer and ignores a disabled item', async () => {
    const { wrapper, onSelect } = mountPalette();
    await settle();
    const [, rename, settings] = document.querySelectorAll<HTMLElement>('[role=option]');
    rename!.dispatchEvent(new PointerEvent('pointerenter'));
    rename!.click();
    await settle();
    expect(rename!.getAttribute('aria-disabled')).toBe('true');
    expect(active()?.textContent).toBe('Open file');
    expect(onSelect).not.toHaveBeenCalled();

    settings!.dispatchEvent(new PointerEvent('pointerenter'));
    await settle();
    expect(active()).toBe(settings);
    settings!.click();
    await settle();
    expect(onSelect).toHaveBeenCalledExactlyOnceWith('Settings');
    expect(lastOpen(wrapper)).toEqual([false]);
  });

  it('names its groups and lets a separator take a caller class', async () => {
    mountPalette();
    await settle();
    const names = [...document.querySelectorAll('[role=group]')].map(
      (group) => document.getElementById(group.getAttribute('aria-labelledby')!)?.textContent,
    );
    expect(names).toEqual(['File', 'Account']);
    const separator = document.querySelector('[role=separator]')!;
    expect(separator.className).toContain('my-4');
    expect(separator.className).not.toContain('my-1');
  });

  it('opens on its shortcut', async () => {
    const { wrapper } = mountPalette({ defaultOpen: false, triggerKey: 'k' });
    await settle();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true, cancelable: true }));
    await settle();
    expect(lastOpen(wrapper)).toEqual([true]);
  });
});
