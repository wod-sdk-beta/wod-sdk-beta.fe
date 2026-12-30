<script lang="ts">
import type { EmojiCatalogEntry } from '../../../domain/emoji';
import type { ControlSize } from '../../../foundation/styles';
import type { EmojiTileShape } from './EmojiPicker.variants';

/** Defines props for the scrolling grid of emoji. */
export interface EmojiGridProps {
  /** The emoji, in display order. Another list moves the tab stop and the scroll back to its start. */
  readonly emojis: ReadonlyArray<EmojiCatalogEntry>;

  /** The current emoji's glyph, or `null` for none. */
  readonly selectedGlyph: string | null;

  /** The tile size. */
  readonly size: ControlSize;

  /** The tiles' frame. */
  readonly shape: EmojiTileShape;

  /** The height of the scrolling box, in tile rows. */
  readonly viewportRows: number;

  /** The text shown in place of the tiles while there are none. */
  readonly emptyLabel: string;

  /** Whether the emoji are still on their way. */
  readonly isLoading?: boolean;

  /** The scrollbar thumb's CSS color. Default `var(--color-border-strong)`. */
  readonly scrollThumbColor?: string;

  /** Disables every tile. */
  readonly isDisabled?: boolean;

  /** Keeps the tiles reachable but refuses the pick. */
  readonly isReadOnly?: boolean;
}

/** Defines one row of tiles in the DOM. */
interface EmojiRow {
  readonly index: number;
  /** The distance from the top of the grid, in pixels. */
  readonly start: number;
}

/** Contains the column count until the browser measures the grid. */
const InitialColumns = 6;

/** Contains the slim scrollbar of WebKit and Blink; Firefox takes the `scrollbar-*` properties. */
const ScrollbarClass =
  '[&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar]:h-2 [&::-webkit-scrollbar-track]:bg-transparent ' +
  '[&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-[var(--emoji-scroll-thumb)]';
</script>

<script setup lang="ts">
import { computed, nextTick, ref, shallowRef, useTemplateRef, watch, watchPostEffect, type CSSProperties } from 'vue';
import { isRightToLeft, Key, KeyExtensions } from '../../../foundation/dom';
import { useLocale } from '../../../foundation/i18n';
import { NumberExtensions } from '../../../foundation/numbers';
import { useResizeObserver } from '../../../foundation/observers';
import { ScrollAlignment, useVirtualList } from '../../../foundation/virtualization';
import { EmojiPickerSizes } from './EmojiPicker.variants';
import EmojiTile from './EmojiTile.vue';

/** Renders emoji as a `listbox` of tiles with one tab stop, keeping only the rows near the view in the DOM. */
defineOptions({ name: 'EmojiGrid' });

const props = defineProps<EmojiGridProps>();

const emit = defineEmits<{
  /** Fires when the reader picks an emoji. */
  select: [entry: EmojiCatalogEntry];
}>();

const locale = useLocale();
const viewport = useTemplateRef<HTMLDivElement>('viewport');
const grid = useTemplateRef<HTMLDivElement>('grid');

const tokens = computed(() => EmojiPickerSizes[props.size]);
const rowSize = computed(() => tokens.value.tile + tokens.value.gap);
/* The empty state is as tall as the grid, so a panel keeps its size and place when the tiles come or go. */
const viewportHeight = computed(() => props.viewportRows * rowSize.value);

const columns = shallowRef(InitialColumns);
const rowCount = computed(() => Math.ceil(props.emojis.length / columns.value));

const list = useVirtualList({
  count: rowCount,
  estimateSize: () => rowSize.value,
  target: viewport,
  initialViewportSize: viewportHeight.value,
});

const activeIndex = ref(0);
/* Clamped for the render between a shorter list and the reset below. */
const activeStop = computed(() => Math.min(activeIndex.value, props.emojis.length - 1));

/** The rows in the DOM: those near the view, and the one with the tab stop, which must not vanish under the focus. */
const rows = computed<ReadonlyArray<EmojiRow>>(() => {
  const near = list.virtualItems.value;
  const index = rowOf(activeStop.value);
  if (near.length === 0 || near.some((row) => row.index === index)) return near;
  const active = { index, start: index * rowSize.value };
  return index < near[0]!.index ? [active, ...near] : [...near, active];
});

const gridStyle = computed<CSSProperties>(() => ({
  height: `${rowCount.value * rowSize.value - tokens.value.gap}px`,
}));

const viewportStyle = computed<CSSProperties>(() => {
  const thumb = props.scrollThumbColor ?? 'var(--color-border-strong, var(--color-border))';
  return {
    height: `${viewportHeight.value}px`,
    scrollbarGutter: 'stable',
    scrollbarWidth: 'thin',
    scrollbarColor: `${thumb} transparent`,
    '--emoji-scroll-thumb': thumb,
  };
});

watch(
  () => props.emojis,
  async () => {
    // Picking a recent emoji moves it to the front, and its focused tile with it.
    const hadFocus = grid.value?.contains(grid.value.ownerDocument.activeElement) ?? false;
    activeIndex.value = 0;
    await nextTick();
    list.scrollToIndex(0, ScrollAlignment.Start);
    if (hadFocus) focusActive();
  },
);

/* Before the first paint, then at every change of the width. */
watchPostEffect(measureColumns);
useResizeObserver(grid, measureColumns);

function rowOf(index: number): number {
  return Math.floor(index / columns.value);
}

function rowStyle(row: EmojiRow): CSSProperties {
  return {
    top: `${row.start}px`,
    gap: `${tokens.value.gap}px`,
    gridTemplateColumns: `repeat(${columns.value}, minmax(0, 1fr))`,
  };
}

/** Returns the emoji of a row, each with its place in the whole list. */
function tilesOf(row: EmojiRow): ReadonlyArray<{ entry: EmojiCatalogEntry; index: number }> {
  const first = row.index * columns.value;
  return props.emojis.slice(first, first + columns.value).map((entry, offset) => ({ entry, index: first + offset }));
}

/** Fits as many columns as the width holds. */
function measureColumns(): void {
  const width = grid.value?.clientWidth ?? 0;
  const { tile, gap } = tokens.value;
  if (width > 0) columns.value = Math.max(1, Math.floor((width + gap) / (tile + gap)));
}

/** Focuses the tile with the tab stop, already scrolled into view. */
function focusActive(): void {
  grid.value?.querySelector<HTMLElement>('[role=option][tabindex="0"]')?.focus({ preventScroll: true });
}

/** Returns the tile a key leads to, or `undefined` for a key the grid leaves alone. */
function targetOf(key: string): number | undefined {
  const { next, previous } = KeyExtensions.inlineKeys(isRightToLeft(grid.value));
  switch (key) {
    case next:
      return activeStop.value + 1;
    case previous:
      return activeStop.value - 1;
    case Key.ArrowDown:
      return activeStop.value + columns.value;
    case Key.ArrowUp:
      return activeStop.value - columns.value;
    case Key.Home:
      return 0;
    case Key.End:
      return props.emojis.length - 1;
    default:
      return undefined;
  }
}

async function onKeyDown(event: KeyboardEvent): Promise<void> {
  const target = targetOf(event.key);
  if (target === undefined) return;
  event.preventDefault();
  activeIndex.value = NumberExtensions.clamp(target, 0, props.emojis.length - 1);
  list.scrollToIndex(rowOf(activeIndex.value));
  await nextTick();
  focusActive();
}
</script>

<template>
  <p
    v-if="props.emojis.length === 0"
    role="status"
    class="py-6 text-center text-xs text-muted-foreground"
    :style="{ height: `${viewportHeight}px` }"
    :aria-busy="props.isLoading || undefined"
  >
    {{ props.emptyLabel }}
  </p>
  <div v-else ref="viewport" :class="['overflow-y-auto', ScrollbarClass]" :style="viewportStyle">
    <div
      ref="grid"
      role="listbox"
      :aria-label="locale.t('EmojiGrid.emoji', undefined, 'Emoji')"
      :aria-disabled="props.isDisabled || undefined"
      :aria-readonly="props.isReadOnly || undefined"
      class="relative"
      :style="gridStyle"
      @keydown="onKeyDown"
    >
      <div
        v-for="row in rows"
        :key="row.index"
        role="presentation"
        class="absolute inset-x-0 grid"
        :style="rowStyle(row)"
      >
        <!-- A pointer moves the tab stop too, so the next arrow starts from the tile the reader is on. -->
        <EmojiTile
          v-for="{ entry, index } in tilesOf(row)"
          :key="entry.glyph"
          :entry="entry"
          :is-selected="entry.glyph === props.selectedGlyph"
          :is-active="index === activeStop"
          :size="props.size"
          :shape="props.shape"
          :is-disabled="props.isDisabled"
          :is-read-only="props.isReadOnly"
          :aria-posinset="index + 1"
          :aria-setsize="props.emojis.length"
          @focus="activeIndex = index"
          @select="emit('select', $event)"
        />
      </div>
    </div>
  </div>
</template>
