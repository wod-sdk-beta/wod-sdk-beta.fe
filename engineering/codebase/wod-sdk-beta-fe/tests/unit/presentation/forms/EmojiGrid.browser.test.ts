import { afterEach, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { mount, type VueWrapper } from '@vue/test-utils';
import { EmojiCatalog, EmojiCategory } from '@src/domain/emoji';
import { memoryBroker } from '@src/foundation/storage';
import { EmojiPicker, EmojiTileShape } from '@src/presentation/forms/emojiPicker';
import EmojiGrid from '@src/presentation/forms/emojiPicker/EmojiGrid.vue';
import '@src/index.css';

/* Columns, the rows near the view and the focus of a tile outside it need a real layout. */

let wrapper: VueWrapper | undefined;
afterEach(() => wrapper?.unmount());

const total = EmojiCatalog.byCategory(EmojiCategory.SmileysPeople).length;
const tiles = () => [...document.querySelectorAll<HTMLElement>('[role=option]')];
const box = () => document.querySelector('[role=listbox]')!.parentElement!;
const placeOf = (tile: Element | null | undefined) => Number(tile?.getAttribute('aria-posinset'));

/** Lists the places of the tiles a reader sees in the box, in order. */
function seen(): ReadonlyArray<number> {
  const view = box().getBoundingClientRect();
  return tiles()
    .filter((tile) => {
      const { top, bottom } = tile.getBoundingClientRect();
      return bottom > view.top + 1 && top < view.bottom - 1;
    })
    .map(placeOf);
}

/** Reads how many tiles share the first row. */
function columns(): number {
  const [first] = tiles();
  return tiles().filter((tile) => tile.offsetTop === first!.offsetTop && tile.parentElement === first!.parentElement)
    .length;
}

async function open(width: number): Promise<void> {
  wrapper = mount(EmojiPicker, {
    props: { storage: memoryBroker(), showFirstCategoryWhenRecentsEmpty: true },
    attrs: { style: `width: ${width}px` },
    attachTo: document.body,
  });
  await expect.poll(() => tiles().length).toBeGreaterThan(0);
}

it('fits its columns to the width, now and after a resize', async () => {
  await open(320);
  const narrow = columns();
  const widthOf = (tile: HTMLElement) => tile.getBoundingClientRect().width;
  expect(widthOf(tiles()[0]!)).toBeGreaterThanOrEqual(40);
  expect(box().scrollWidth).toBe(box().clientWidth);
  (wrapper!.element as HTMLElement).style.width = '640px';
  await expect.poll(columns).toBeGreaterThan(narrow);
  expect(widthOf(tiles()[0]!)).toBeGreaterThanOrEqual(40);
});

it('shows a gapless run of tiles wherever the box is scrolled, from a small part of the list', async () => {
  await open(320);
  for (const share of [0, 0.5, 1]) {
    box().scrollTop = (box().scrollHeight - box().clientHeight) * share;
    await expect.poll(() => seen().length).toBeGreaterThanOrEqual(columns() * 5);
    await expect.poll(() => seen().includes(share === 1 ? total : 1) || share === 0.5).toBe(true);
    const places = seen();
    expect(places).toEqual(places.map((_, index) => places[0]! + index));
    expect(tiles().length).toBeLessThan(120);
  }
});

it('reaches the last tile with End, in view, and the first with Home', async () => {
  await open(320);
  tiles()[0]!.focus();
  await userEvent.keyboard('{End}');
  await expect.poll(() => placeOf(document.activeElement)).toBe(total);
  expect(seen()).toContain(total);
  await userEvent.keyboard('{ArrowUp}');
  await expect.poll(() => placeOf(document.activeElement)).toBe(total - columns());
  await userEvent.keyboard('{Home}');
  await expect.poll(() => placeOf(document.activeElement)).toBe(1);
  expect(seen()).toContain(1);
});

it('is as tall without tiles as with them, so a panel stays in place while they load', async () => {
  const emojis = EmojiCatalog.byCategory(EmojiCategory.SmileysPeople);
  const grid = mount(EmojiGrid, {
    props: {
      emojis: [],
      selectedGlyph: null,
      size: 'md',
      shape: EmojiTileShape.Rounded,
      viewportRows: 6,
      emptyLabel: 'Loading emoji…',
      isLoading: true,
    },
    attachTo: document.body,
  });
  wrapper = grid;
  const height = () => grid.element.getBoundingClientRect().height;
  const loading = height();
  expect(loading).toBeGreaterThan(200);
  await grid.setProps({ isLoading: false, emptyLabel: 'No matches.' });
  expect(height()).toBe(loading);
  await grid.setProps({ emojis });
  await expect.poll(() => tiles().length).toBeGreaterThan(0);
  expect(height()).toBe(loading);
});
