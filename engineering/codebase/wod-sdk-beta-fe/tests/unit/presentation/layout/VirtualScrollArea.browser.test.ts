import { afterEach, describe, expect, it } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { defineComponent, h, ref, shallowRef } from 'vue';
import { VirtualScrollArea, type VirtualScrollAreaProps } from '@src/presentation/layout/virtualScrollArea';
import type { ScrollAlignment } from '@src/foundation/virtualization';
import '@src/index.css';

/* Where the rows land, which only a real engine lays out. */

const Items = Array.from({ length: 1000 }, (_, index) => `Item ${index}`);

/** The width of one item and of the viewport, so five items fill it (px). */
const ItemWidth = 100;
const ViewportWidth = 500;

interface Handle {
  scrollToIndex(index: number, align?: ScrollAlignment): void;
}

let wrapper: VueWrapper | null = null;

afterEach(() => {
  wrapper?.unmount();
  wrapper = null;
  document.body.innerHTML = '';
});

/** Mounts a horizontal area of 1,000 items inside a box with a reading direction the test can change. */
function show(direction: 'ltr' | 'rtl', props: Partial<VirtualScrollAreaProps<string>> = {}, width = ItemWidth) {
  const dir = ref(direction);
  const area = shallowRef<Handle | null>(null);
  wrapper = mount(
    defineComponent({
      setup: () => () =>
        h('div', { dir: dir.value }, [
          h(
            VirtualScrollArea<string>,
            {
              ref: area,
              items: Items,
              itemSize: ItemWidth,
              isHorizontal: true,
              style: `width: ${ViewportWidth}px; height: 60px`,
              ...props,
            },
            { default: ({ item }: { item: string }) => h('div', { style: `width: ${width}px` }, item) },
          ),
        ]),
    }),
    { attachTo: document.body },
  );
  return { dir, area: () => area.value! };
}

const viewport = (): HTMLElement => document.querySelector<HTMLElement>('[data-orientation]')!;

/** The gaps between an item and the viewport's left and right edges; `undefined` while it is not rendered. */
function sides(index: number): Array<number> | undefined {
  const row = document.querySelector(`[data-index="${index}"]`);
  if (!row) return undefined;
  const box = row.getBoundingClientRect();
  const view = viewport().getBoundingClientRect();
  return [Math.round(box.left - view.left), Math.round(view.right - box.right)];
}

/** Waits until the window has rows. */
const ready = (): Promise<void> => expect.poll(() => sides(0)).toBeDefined();

const AtRight = [ViewportWidth - ItemWidth, 0];
const AtLeft = [0, ViewportWidth - ItemWidth];
const Centred = [(ViewportWidth - ItemWidth) / 2, (ViewportWidth - ItemWidth) / 2];

describe('a horizontal area in a right-to-left page', () => {
  it('shows the first items at the right edge', async () => {
    show('rtl');
    await ready();
    await expect.poll(() => sides(0)).toEqual(AtRight);
    expect(sides(1)).toEqual([300, 100]);
    expect(sides(4)).toEqual(AtLeft);
  });

  it('shows the last items once scrolled to the end', async () => {
    show('rtl');
    await ready();
    viewport().scrollLeft = -viewport().scrollWidth;
    await expect.poll(() => sides(999)).toEqual(AtLeft);
    expect(sides(995)).toEqual(AtRight);
  });

  it('lands on the item it is asked to scroll to', async () => {
    const { area } = show('rtl');
    await ready();
    area().scrollToIndex(500, 'start');
    await expect.poll(() => sides(500)).toEqual(AtRight);
    expect(sides(504)).toEqual(AtLeft);
    area().scrollToIndex(700, 'end');
    await expect.poll(() => sides(700)).toEqual(AtLeft);
    area().scrollToIndex(300, 'center');
    await expect.poll(() => sides(300)).toEqual(Centred);
    const position = viewport().scrollLeft;
    area().scrollToIndex(301);
    expect(viewport().scrollLeft).toBe(position);
    area().scrollToIndex(310);
    await expect.poll(() => sides(310)).toEqual(AtLeft);
  });

  it('holds the view when the items before it turn out wider than estimated', async () => {
    const { area } = show('rtl', { hasVariableSize: true }, 120);
    await ready();
    area().scrollToIndex(500, 'start');
    await expect.poll(() => sides(500)).toEqual([ViewportWidth - 120, 0]);
    await expect.poll(() => sides(497)?.[1]).toBe(-360);
    expect(sides(500)).toEqual([ViewportWidth - 120, 0]);
    await expect
      .poll(() => {
        area().scrollToIndex(999, 'end');
        return sides(999);
      })
      .toEqual([0, ViewportWidth - 120]);
  });
});

describe('a change of reading direction at run time', () => {
  it('keeps the same items in view, mirrored', async () => {
    const { dir, area } = show('ltr');
    await ready();
    area().scrollToIndex(500, 'start');
    await expect.poll(() => sides(500)).toEqual(AtLeft);

    dir.value = 'rtl';
    await expect.poll(() => sides(500)).toEqual(AtRight);
    expect(sides(504)).toEqual(AtLeft);
    viewport().scrollLeft -= ItemWidth;
    /* A row joins the far side once the list took the scroll; Firefox stops a part of a pixel short of the near one. */
    await expect.poll(() => sides(508)).toBeDefined();
    expect(sides(501)).toEqual(AtRight);

    dir.value = 'ltr';
    await expect.poll(() => sides(501)).toEqual(AtLeft);
  });
});
