import { describe, expect, it, vi } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { h, type VNode } from 'vue';
import { EmojiCatalog, EmojiCategory, type EmojiCatalogEntry } from '@src/domain/emoji';
import { LocaleProvider } from '@src/foundation/i18n';
import { memoryBroker } from '@src/foundation/storage';
import { EmojiPicker, EmojiPickerPopover, Field, type EmojiPickerModel } from '@src/presentation/forms';
import CategoryNav from '@src/presentation/forms/emojiPicker/CategoryNav.vue';
import EmojiGrid from '@src/presentation/forms/emojiPicker/EmojiGrid.vue';
import { settle } from '../../../support/Async';

/* happy-dom lays nothing out, so the grid keeps its starting six columns and renders the rows of the overscan. */
const Columns = 6;

/** Waits for the catalog, which a picker loads as it mounts. */
async function ready(): Promise<void> {
  await vi.dynamicImportSettled();
  await settle();
}

async function mountPicker(props: Record<string, unknown> = {}): Promise<VueWrapper> {
  const wrapper = mount(EmojiPicker, {
    props: { storage: memoryBroker(), showFirstCategoryWhenRecentsEmpty: true, ...props },
    attachTo: document.body,
  });
  await ready();
  return wrapper;
}

/** Mounts a vnode and hands its picker back. */
async function mountInside(render: () => VNode): Promise<VueWrapper> {
  const host = mount({ render }, { attachTo: document.body });
  await ready();
  return host.getComponent(EmojiPicker) as unknown as VueWrapper;
}

const tiles = (wrapper: VueWrapper): Array<HTMLButtonElement> =>
  wrapper.findAll<HTMLButtonElement>('[role=option]').map((tile) => tile.element);
const glyphs = (wrapper: VueWrapper) => tiles(wrapper).map((tile) => tile.textContent?.trim());
const positionOf = (tile: Element | null | undefined) => Number(tile?.getAttribute('aria-posinset'));
const stops = (wrapper: VueWrapper) =>
  tiles(wrapper)
    .filter((tile) => tile.tabIndex === 0)
    .map(positionOf);
const none = (wrapper: VueWrapper) => wrapper.findAll('button').find((node) => node.text() === 'None')!;

async function search(wrapper: VueWrapper, text: string): Promise<void> {
  await wrapper.get('input[type=search]').setValue(text);
  await settle();
}

/** Presses a key on the focused element and returns the place of the tile then focused. */
async function press(key: string): Promise<number> {
  document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
  await settle();
  return positionOf(document.activeElement);
}

function lastPick(wrapper: VueWrapper): EmojiCatalogEntry | null | undefined {
  return wrapper.emitted('update:modelValue')?.at(-1)?.[0] as EmojiCatalogEntry | null | undefined;
}

describe('EmojiPicker', () => {
  it('opens on the empty recents, or on the first category when asked', async () => {
    const recents = await mountPicker({ showFirstCategoryWhenRecentsEmpty: false });
    expect(recents.text()).toContain('Your picks show up here.');
    expect(glyphs(await mountPicker())[0]).toBe(EmojiCatalog.byCategory(EmojiCategory.SmileysPeople)[0]!.glyph);
  });

  it('searches across categories, hides the category switch meanwhile and says when nothing matches', async () => {
    const wrapper = await mountPicker();
    expect(wrapper.find('[aria-label="Emoji categories"]').exists()).toBe(true);
    await search(wrapper, 'heart');
    expect(wrapper.find('[aria-label="Emoji categories"]').exists()).toBe(false);
    expect(tiles(wrapper)[0]!.getAttribute('aria-label')).toMatch(/^heart/i);
    await search(wrapper, 'zzzz-no-emoji');
    expect(wrapper.text()).toContain('No matches.');
    await search(wrapper, '');
    expect(wrapper.find('[aria-label="Emoji categories"]').exists()).toBe(true);
  });

  it('reports a pick, remembers it in recents and clears with None', async () => {
    const storage = memoryBroker();
    const wrapper = await mountPicker({ storage });
    const [first] = tiles(wrapper);
    first!.click();
    await settle();
    const picked = lastPick(wrapper)!;
    expect(picked.glyph).toBe(first!.textContent?.trim());

    await wrapper.setProps({ modelValue: picked });
    expect(tiles(wrapper)[0]!.getAttribute('aria-selected')).toBe('true');
    expect(none(wrapper).attributes('aria-pressed')).toBe('false');
    await none(wrapper).trigger('click');
    expect(lastPick(wrapper)).toBeNull();

    const recents = await mountPicker({ storage, showFirstCategoryWhenRecentsEmpty: false });
    expect(glyphs(recents)).toEqual([picked.glyph]);
  });

  it('opens on stored recents even when asked to skip empty ones', async () => {
    const storage = memoryBroker();
    const first = await mountPicker({ storage });
    tiles(first)[3]!.click();
    await settle();
    const { glyph } = lastPick(first)!;
    first.unmount();
    expect(glyphs(await mountPicker({ storage }))).toEqual([glyph]);
  });

  it('is a group its heading names, unless the caller does', async () => {
    const wrapper = await mountPicker({ label: 'Mood' });
    expect(wrapper.attributes('role')).toBe('group');
    expect(document.getElementById(wrapper.attributes('aria-labelledby')!)?.textContent).toBe('Mood');
    const named = await mountInside(() => h(EmojiPicker, { storage: memoryBroker(), 'aria-label': 'Reaction' }));
    expect(named.attributes('aria-label')).toBe('Reaction');
    expect(named.attributes('aria-labelledby')).toBeUndefined();
  });

  it('takes the height of its grid as `rowCount`, in the popover too', async () => {
    expect((await mountPicker({ rowCount: 3 })).getComponent(EmojiGrid).props('viewportRows')).toBe(3);

    const popover = mount(EmojiPickerPopover, { props: { storage: memoryBroker(), rowCount: 4 } });
    await settle();
    await popover.get('button').trigger('click');
    await ready();
    expect(popover.getComponent(EmojiGrid).props('viewportRows')).toBe(4);
  });

  it('holds the shown category as the model of its switch', async () => {
    const wrapper = await mountPicker();
    const nav = wrapper.getComponent(CategoryNav);
    expect(nav.props('modelValue')).toBe(EmojiCategory.SmileysPeople);

    await wrapper.get('button[title=Flags]').trigger('click');

    expect(nav.emitted('update:modelValue')).toEqual([[EmojiCategory.Flags]]);
    expect(nav.props('modelValue')).toBe(EmojiCategory.Flags);
  });

  it('speaks the language of the page', async () => {
    const messages = { 'CategoryNav.flags': 'Flaggen', 'EmojiPicker.noRecents': 'Leer' };
    const wrapper = await mountInside(() =>
      h(LocaleProvider, { messages }, () => h(EmojiPicker, { storage: memoryBroker() })),
    );
    expect(wrapper.find('button[title=Flaggen]').exists()).toBe(true);
    expect(wrapper.text()).toContain('Leer');
  });
});

describe('the catalog of an EmojiPicker', () => {
  const props = { storage: memoryBroker(), showFirstCategoryWhenRecentsEmpty: true };

  it('loads apart from the picker, which says so meanwhile', async () => {
    const wrapper = mount(EmojiPicker, { props });
    expect(wrapper.get('[aria-busy=true]').text()).toBe('Loading emoji…');
    await ready();
    expect(wrapper.find('[aria-busy]').exists()).toBe(false);
    expect(tiles(wrapper).length).toBeGreaterThan(0);
  });

  it('is not needed to show the recents', () => {
    const wrapper = mount(EmojiPicker, { props: { storage: memoryBroker() } });
    expect(wrapper.find('[aria-busy]').exists()).toBe(false);
    expect(wrapper.text()).toContain('Your picks show up here.');
  });

  it('is asked for again after it did not load', async () => {
    /* A fresh copy of the module has no catalog from the pickers before it. */
    vi.resetModules();
    vi.doMock('@src/domain/emoji/EmojiCatalog', () => {
      throw new Error('offline');
    });
    const { useEmojiPicker } = await import('@src/presentation/forms/emojiPicker/UseEmojiPicker');
    let picker!: EmojiPickerModel;
    mount({
      setup() {
        picker = useEmojiPicker({ value: null, onChange: () => undefined, storage: memoryBroker() });
        return () => null;
      },
    });
    await ready();
    picker.activeCategory.value = EmojiCategory.Flags;
    expect([picker.hasLoadError.value, picker.isLoading.value, picker.visibleEmojis.value]).toEqual([true, false, []]);
    vi.doUnmock('@src/domain/emoji/EmojiCatalog');
    await ready();
    expect(picker.hasLoadError.value).toBe(false);
    expect(picker.visibleEmojis.value).toEqual(EmojiCatalog.byCategory(EmojiCategory.Flags));
  });
});

describe('the grid of an EmojiPicker', () => {
  it('keeps the rows near the view in the DOM, and tells the place of each tile in the whole list', async () => {
    const wrapper = await mountPicker();
    await search(wrapper, 'a');
    const found = EmojiCatalog.search('a').length;
    expect(found).toBeGreaterThan(1000);
    expect(tiles(wrapper).length).toBeLessThan(100);
    expect(tiles(wrapper).slice(0, 3).map(positionOf)).toEqual([1, 2, 3]);
    expect(tiles(wrapper)[0]!.getAttribute('aria-setsize')).toBe(String(found));
  });

  it('keeps one tab stop that the arrow keys move, starting from the tile the pointer focused', async () => {
    const wrapper = await mountPicker();
    const total = EmojiCatalog.byCategory(EmojiCategory.SmileysPeople).length;
    expect(stops(wrapper)).toEqual([1]);
    tiles(wrapper)[0]!.focus();
    expect(await press('ArrowRight')).toBe(2);
    expect(stops(wrapper)).toEqual([2]);
    expect(await press('ArrowDown')).toBe(2 + Columns);
    expect(await press('ArrowUp')).toBe(2);
    expect(await press('ArrowUp')).toBe(1);

    tiles(wrapper)[5]!.focus();
    expect(await press('ArrowLeft')).toBe(5);

    expect(await press('End')).toBe(total);
    expect(await press('ArrowRight')).toBe(total);
    expect(stops(wrapper)).toEqual([total]);
    expect(await press('Home')).toBe(1);
  });

  it('follows the reading direction', async () => {
    const wrapper = await mountPicker({ style: 'direction: rtl' });
    tiles(wrapper)[0]!.focus();
    expect(await press('ArrowLeft')).toBe(2);
    expect(await press('ArrowRight')).toBe(1);
  });

  it('holds the focused tile while it is scrolled away', async () => {
    const wrapper = await mountPicker();
    const [first] = tiles(wrapper);
    first!.focus();
    const box = wrapper.get('[role=listbox]').element.parentElement!;
    box.scrollTop = 2000;
    box.dispatchEvent(new Event('scroll'));
    await settle();
    expect(positionOf(tiles(wrapper)[Columns])).toBeGreaterThan(100);
    expect(document.activeElement).toBe(first);
    expect(stops(wrapper)).toEqual([1]);
  });

  it('starts another list at its top', async () => {
    const wrapper = await mountPicker();
    const box = wrapper.get('[role=listbox]').element.parentElement!;
    box.scrollTop = 2000;
    box.dispatchEvent(new Event('scroll'));
    await wrapper.get('button[title=Objects]').trigger('click');
    await settle();
    expect(box.scrollTop).toBe(0);
    expect(positionOf(tiles(wrapper)[0])).toBe(1);
  });

  it('keeps the keyboard on a recent emoji that a pick moves to the front', async () => {
    const storage = memoryBroker();
    const wrapper = await mountPicker({ storage });
    for (const tile of tiles(wrapper).slice(0, Columns + 2)) tile.click();
    await wrapper.get('button[title=Recent]').trigger('click');
    await settle();
    const last = tiles(wrapper).at(-1)!;
    const glyph = last.textContent;
    last.focus();
    last.click();
    await settle();
    expect(document.activeElement?.textContent).toBe(glyph);
    expect(positionOf(document.activeElement)).toBe(1);
  });
});

describe.each([
  ['disabled', { isDisabled: true }],
  ['read-only', { isReadOnly: true }],
])('a %s EmojiPicker', (_name, lock) => {
  const value = EmojiCatalog.all[3]!;

  it.each([
    ['by its own prop', {}, lock],
    ['by its Field', lock, {}],
  ])('keeps its emoji %s', async (_way, field, own) => {
    const wrapper = await mountInside(() =>
      h(Field, { label: 'Mood', ...field }, () =>
        h(EmojiPicker, {
          storage: memoryBroker(),
          modelValue: value,
          showFirstCategoryWhenRecentsEmpty: true,
          ...own,
        }),
      ),
    );
    const box = wrapper.get<HTMLInputElement>('input[type=search]').element;
    expect(box.disabled || box.readOnly).toBe(true);
    tiles(wrapper)[0]!.click();
    (none(wrapper).element as HTMLButtonElement).click();
    await settle();
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
  });
});

describe('EmojiPickerPopover', () => {
  const open = async (props: Record<string, unknown> = {}, slots = {}) => {
    const wrapper = mount(EmojiPickerPopover, { props: { storage: memoryBroker(), ...props }, slots });
    await settle();
    await wrapper.get('button').trigger('click');
    await ready();
    return wrapper;
  };

  it.each([
    ['its own trigger', {}],
    ['a custom trigger', { trigger: () => h('button', { type: 'button' }, 'Mood') }],
  ])('opens from %s, and from none while locked', async (_name, slots) => {
    expect((await open({}, slots)).emitted('update:open')).toEqual([[true]]);
    expect((await open({ isDisabled: true }, slots)).emitted('update:open')).toBeUndefined();
    const readOnly = await open({ isReadOnly: true }, slots);
    expect(readOnly.emitted('update:open')).toBeUndefined();
    const hint = readOnly.get('button').attributes('aria-describedby')!;
    expect(document.getElementById(hint) ?? readOnly.get(`[id="${hint}"]`).element).toHaveProperty(
      'textContent',
      'Read only',
    );
  });

  it('takes a trigger that arrives later', async () => {
    const wrapper = mount(
      (props: { hasTrigger: boolean }) =>
        h(
          EmojiPickerPopover,
          { storage: memoryBroker() },
          props.hasTrigger ? { trigger: () => h('button', { type: 'button' }, 'Mood') } : {},
        ),
      { props: { hasTrigger: false } },
    );
    expect(wrapper.get('button').attributes('aria-label')).toBe('Choose emoji');
    await wrapper.setProps({ hasTrigger: true });
    expect(wrapper.findAll('button').map((button) => button.text())).toEqual(['Mood']);
  });
});
