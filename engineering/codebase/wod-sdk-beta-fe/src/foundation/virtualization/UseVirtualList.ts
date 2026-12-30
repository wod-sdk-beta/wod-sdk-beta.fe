// Binds the windowing math to a scroll container and anchors the view when items above it are re-measured.

import {
  computed,
  shallowRef,
  toValue,
  watch,
  watchPostEffect,
  type ComputedRef,
  type MaybeRefOrGetter,
  type ShallowRef,
} from 'vue';

import { useDirectionChange } from '../dom/hooks/UseDirectionChange';
import { isRightToLeft } from '../dom/IsRightToLeft';
import { useResizeObserver } from '../observers';

import { buildMeasurements, itemOffset, itemSize, measurementsTotalSize, type Measurements } from './Measurements';
import { DefaultOverscan, computeRange, computeScrollOffset, ScrollAlignment, type VirtualRange } from './Windowing';

/** One rendered row: where to put it and how big it is. */
export interface VirtualItem {
  /** Index into the consumer's data array. */
  readonly index: number;

  /** Offset of the item's start edge from the list's start, in pixels — the value to position it at. */
  readonly start: number;

  /** The item's current size in pixels: its real measurement if one was recorded, otherwise the estimate. */
  readonly size: number;

  /** Stable key for `v-for` — `getKey(index)` when supplied, otherwise the index itself. */
  readonly key: string | number;
}

/** Configures a `useVirtualList` binding. */
export interface UseVirtualListOptions {
  /** How many items the full list has. */
  readonly count: MaybeRefOrGetter<number>;

  /**
   * Estimated size before measurement, in pixels. Reactive values read by this callback invalidate the geometry.
   */
  readonly estimateSize: (index: number) => number;

  /** The scrolling container, as a ref or getter. A `useTemplateRef` drops straight in. */
  readonly target?: MaybeRefOrGetter<HTMLElement | null | undefined>;

  /** Callback form of the same thing, for containers not held in a ref. Takes precedence over `target`. */
  readonly getScrollElement?: () => HTMLElement | null;

  /** Extra items rendered beyond each edge of the viewport. Defaults to {@link DefaultOverscan}. */
  readonly overscan?: MaybeRefOrGetter<number | undefined>;

  /** Whether the list scrolls horizontally (`scrollLeft`/`clientWidth`) instead of vertically. Defaults to `false`. */
  readonly isHorizontal?: MaybeRefOrGetter<boolean | undefined>;

  /** The viewport size before the first measure, for a server render; 0 by default. */
  readonly initialViewportSize?: number;

  /** Stable item identity for rendering and retained measurements across reorders. Defaults to the index. */
  readonly getKey?: (index: number) => string | number;
}

/** What a virtualized list hands back to its consumer. */
export interface VirtualList {
  /** The items to render right now, in index order, overscan included. Empty when the list is empty. */
  readonly virtualItems: ComputedRef<ReadonlyArray<VirtualItem>>;

  /** Combined size of every item — the size the scrollable spacer must have for the scrollbar to be honest. */
  readonly totalSize: ComputedRef<number>;

  /** The underlying window: rendered index bounds plus leading/trailing spacer sizes, for padding-based layouts. */
  readonly range: ComputedRef<VirtualRange>;

  /** Pixels of content skipped before the first rendered item. Same as `range.paddingStart`. */
  readonly paddingStart: ComputedRef<number>;

  /** Pixels of content skipped after the last rendered item. Same as `range.paddingEnd`. */
  readonly paddingEnd: ComputedRef<number>;

  /** The last observed position from the list's start, which a right-to-left horizontal list has at its right. */
  readonly scrollOffset: Readonly<ShallowRef<number>>;

  /** The container's measured viewport size along the list's axis. `0` until the container mounts. */
  readonly viewportSize: Readonly<ShallowRef<number>>;

  /**
   * Scrolls the container so item `index` is in view.
   *
   * @param index Item to reveal; clamped into range.
   * @param align Where it should land. Defaults to `'auto'` — a no-op when the item is already fully visible.
   */
  scrollToIndex(index: number, align?: ScrollAlignment): void;

  /**
   * Records an item's measured size; an unchanged size does nothing, and the view stays put.
   * @param index - The item measured.
   * @param size - Its size in pixels.
   */
  measureItem(index: number, size: number): void;
}

/** @internal Returns the position from the list's start; a right-to-left scroller counts down from zero. */
function readPosition(element: HTMLElement, isHorizontal: boolean): number {
  if (!isHorizontal) return element.scrollTop;
  return isRightToLeft(element) ? 0 - element.scrollLeft : element.scrollLeft;
}

/** @internal Scrolls to a position from the list's start and returns where the browser put it. */
function scrollToPosition(element: HTMLElement, isHorizontal: boolean, position: number): number {
  if (!isHorizontal) element.scrollTop = position;
  else element.scrollLeft = isRightToLeft(element) ? 0 - position : position;
  return readPosition(element, isHorizontal);
}

/**
 * Virtualizes a list, reporting only the items over the viewport; the consumer renders them.
 * @param options - Item count, size estimate and container.
 * @returns The window, total size, `scrollToIndex` and `measureItem`.
 */
export function useVirtualList(options: UseVirtualListOptions): VirtualList {
  const horizontal = computed(() => toValue(options.isHorizontal) ?? false);
  const count = computed(() => toValue(options.count));
  const overscan = computed(() => toValue(options.overscan) ?? DefaultOverscan);

  const scrollOffset = shallowRef(0);
  const viewportSize = shallowRef(Math.max(0, options.initialViewportSize ?? 0));
  const measurementVersion = shallowRef(0);

  const scrollElement = computed<HTMLElement | null>(
    () => options.getScrollElement?.() ?? toValue(options.target) ?? null,
  );

  /** Real sizes reported through `measureItem`, keyed by index; absent entries fall back to the estimate. */
  const measuredSizes = new Map<string | number, number>();

  /** Scroll correction owed to items that grew/shrank above the fold, applied after the next patch. */
  let pendingScrollDelta = 0;

  /** The geometry sizes measured since the last patch are read against, so a batch of rows rebuilds offsets once. */
  let batchBase: Measurements | null = null;

  const measurements = computed<Measurements>(() => {
    // The measured sizes are a plain `Map`, so this version is what tracks them.
    void measurementVersion.value;
    return buildMeasurements(count.value, (index) => {
      const measured = measuredSizes.get(options.getKey?.(index) ?? index);
      return measured ?? options.estimateSize(index);
    });
  });

  watch(
    horizontal,
    () => {
      batchBase = null;
      measuredSizes.clear();
      pendingScrollDelta = 0;
      measurementVersion.value += 1;
    },
    { flush: 'sync' },
  );

  const totalSize = computed(() => measurementsTotalSize(measurements.value));

  // Passive and post-flush, so scrolling stays on its thread and nothing runs on the server.
  watchPostEffect((onCleanup) => {
    const element = scrollElement.value;
    if (!element) return;
    const isHorizontal = horizontal.value;

    const sync = (): void => {
      const next = readPosition(element, isHorizontal);
      if (scrollOffset.value !== next) scrollOffset.value = next;
    };

    // Adopts an existing scroll position, as after a restore or deep link.
    sync();
    element.addEventListener('scroll', sync, { passive: true });
    onCleanup(() => element.removeEventListener('scroll', sync));
  });

  // A flip moves the scroll origin to the other side, so the list takes the same place from its start again.
  useDirectionChange(
    () => (horizontal.value ? scrollElement.value : null),
    () => {
      const element = scrollElement.value;
      if (element) scrollOffset.value = scrollToPosition(element, true, scrollOffset.value);
    },
  );

  function readViewportSize(): void {
    const element = scrollElement.value;
    if (!element) return;
    // `clientHeight` and `clientWidth` include padding and exclude the scrollbar.
    const next = horizontal.value ? element.clientWidth : element.clientHeight;
    if (viewportSize.value !== next) viewportSize.value = next;
  }

  useResizeObserver(scrollElement, readViewportSize, () => scrollElement.value !== null);

  // Read before the first paint, since the observer's first report lands a frame later.
  watchPostEffect(readViewportSize);

  // Applies the anchoring correction after the spacer is patched and before paint.
  watch(
    [measurementVersion, horizontal],
    () => {
      batchBase = null;
      const delta = pendingScrollDelta;
      if (delta === 0) return;
      pendingScrollDelta = 0;

      const element = scrollElement.value;
      if (!element) return;

      const isHorizontal = horizontal.value;
      const next = Math.max(0, readPosition(element, isHorizontal) + delta);

      // Read back rather than trusting the arithmetic — the browser clamps to the container's real scroll range.
      const applied = scrollToPosition(element, isHorizontal, next);
      if (scrollOffset.value !== applied) scrollOffset.value = applied;
    },
    { flush: 'post' },
  );

  const range = computed<VirtualRange>(() =>
    computeRange({
      scrollOffset: scrollOffset.value,
      viewportSize: viewportSize.value,
      itemCount: count.value,
      overscan: overscan.value,
      // Always the variable-size path, since any list can become non-uniform.
      getOffset: (index) => itemOffset(measurements.value, index),
    }),
  );

  const virtualItems = computed<ReadonlyArray<VirtualItem>>(() => {
    const window = range.value;
    if (window.endIndex < window.startIndex) return [];

    const { getKey } = options;
    const current = measurements.value;
    const items: Array<VirtualItem> = [];
    for (let index = window.startIndex; index <= window.endIndex; index += 1) {
      items.push({
        index,
        start: itemOffset(current, index),
        size: itemSize(current, index),
        key: getKey ? getKey(index) : index,
      });
    }
    return items;
  });

  function measureItem(index: number, size: number): void {
    if (!Number.isFinite(size) || size < 0) return;

    const base = batchBase?.count === count.value ? batchBase : measurements.value;
    if (!Number.isInteger(index) || index < 0 || index >= base.count) return;

    const key = options.getKey?.(index) ?? index;
    const previous = measuredSizes.get(key) ?? itemSize(base, index);
    // The guard that stops a measure -> render -> measure loop dead. Everything below re-derives.
    if (previous === size) return;

    measuredSizes.set(key, size);
    // Held only once a size is recorded: the version bump below is what releases it.
    batchBase = base;

    // Only an item wholly above the fold is compensated, and a batch of them accumulates.
    const endsAboveFold = itemOffset(base, index) + previous <= scrollOffset.value;
    if (endsAboveFold) pendingScrollDelta += size - previous;

    measurementVersion.value += 1;
  }

  function scrollToIndex(index: number, align: ScrollAlignment = ScrollAlignment.Auto): void {
    const element = scrollElement.value;
    if (!element) return;

    const isHorizontal = horizontal.value;
    const current = measurements.value;
    // Read from the DOM, since `scrollToIndex` often follows a mutation not yet in state.
    const next = computeScrollOffset({
      index,
      align,
      scrollOffset: readPosition(element, isHorizontal),
      viewportSize: isHorizontal ? element.clientWidth : element.clientHeight,
      itemCount: current.count,
      getOffset: (target) => itemOffset(current, target),
    });

    const applied = scrollToPosition(element, isHorizontal, next);
    if (scrollOffset.value !== applied) scrollOffset.value = applied;
  }

  return {
    virtualItems,
    totalSize,
    range,
    paddingStart: computed(() => range.value.paddingStart),
    paddingEnd: computed(() => range.value.paddingEnd),
    scrollOffset,
    viewportSize,
    scrollToIndex,
    measureItem,
  };
}
