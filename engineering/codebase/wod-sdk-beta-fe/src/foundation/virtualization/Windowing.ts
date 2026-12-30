// Pure windowing math over fixed or variable item sizes, clamped against any scroll input.

import { clamp } from '../numbers/NumberExtensions';
import { findIndexByOffsetAccessor } from './Measurements';

/** The default number of off-screen items kept mounted on each side — enough to cover a fast flick's first frames. */
export const DefaultOverscan = 3;

/** Defines where `scrollToIndex` lands the target item within the viewport. */
export const ScrollAlignment = {
  /** Refers to the item's top edge at the viewport's top edge. */
  Start: 'start',
  /** Refers to the item centred in the viewport. */
  Center: 'center',
  /** Refers to the item's bottom edge at the viewport's bottom edge. */
  End: 'end',
  /** Refers to the shortest scroll that brings the item fully into view, or none when it already is. */
  Auto: 'auto',
} as const;

export type ScrollAlignment = (typeof ScrollAlignment)[keyof typeof ScrollAlignment];

/** The slice of a list that must be rendered, plus the empty space standing in for everything else. */
export interface VirtualRange {
  /** First item index to render, overscan included. `0` when nothing renders. */
  readonly startIndex: number;

  /** The last index to render, overscan included; `-1` for an empty list. */
  readonly endIndex: number;

  /** Pixels of skipped content before `startIndex` — the leading spacer's size. */
  readonly paddingStart: number;

  /** Pixels of skipped content after `endIndex` — the trailing spacer's size. */
  readonly paddingEnd: number;
}

/** The empty-list range: renders nothing, reserves nothing. */
export const EmptyRange: VirtualRange = {
  startIndex: 0,
  endIndex: -1,
  paddingStart: 0,
  paddingEnd: 0,
};

/** Inputs to the windowing math. Supply `estimateSize` for a fixed list, `getOffset` for a variable one. */
export interface ComputeRangeOptions {
  /** Current scroll position of the container along the list's axis, in pixels. Clamped into the scrollable range. */
  readonly scrollOffset: number;

  /** Visible size of the container along the list's axis, in pixels — `clientHeight`, or `clientWidth` horizontal. */
  readonly viewportSize: number;

  /** How many items the list has. Floored to a non-negative integer. */
  readonly itemCount: number;

  /** A number is the fixed-size fast path; a function builds offsets in O(n), so pass `getOffset` when hot. */
  readonly estimateSize?: number | ((index: number) => number);

  /** Items rendered beyond each edge, 0 here and {@link DefaultOverscan} in `useVirtualList`. */
  readonly overscan?: number;

  /** The start offset of `0..itemCount`, the variable-size path, which wins over `estimateSize`. */
  readonly getOffset?: (index: number) => number;
}

/** Inputs to {@link computeScrollOffset} — the same geometry, plus which item to reveal and how. */
export interface ComputeScrollOffsetOptions extends ComputeRangeOptions {
  /** The item to bring into view. Clamped into `[0, itemCount - 1]`. */
  readonly index: number;

  /** Where the item should land. Defaults to `'auto'`. */
  readonly align?: ScrollAlignment;
}

/** Replaces NaN/Infinity with 0 so one bad input can never poison the arithmetic downstream. */
function finite(value: number): number {
  return Number.isFinite(value) ? value : 0;
}

/** Resolves the options to one offset accessor, so the math does not branch on sizing. */
function resolveOffsetAt(options: ComputeRangeOptions, itemCount: number): (index: number) => number {
  const { getOffset, estimateSize } = options;

  if (getOffset) {
    return (index) => finite(getOffset(clamp(Math.floor(index), 0, itemCount)));
  }

  if (typeof estimateSize === 'number') {
    const size = Math.max(0, finite(estimateSize));
    return (index) => clamp(Math.floor(index), 0, itemCount) * size;
  }

  if (typeof estimateSize === 'function') {
    const offsets = new Array<number>(itemCount + 1);
    offsets[0] = 0;
    let running = 0;
    for (let index = 0; index < itemCount; index += 1) {
      running += Math.max(0, finite(estimateSize(index)));
      offsets[index + 1] = running;
    }
    return (index) => offsets[clamp(Math.floor(index), 0, itemCount)] ?? 0;
  }

  // Neither sizing input given — every item is zero-sized. Degenerate but total, never NaN.
  return () => 0;
}

/**
 * Returns the items over the viewport plus overscan; one starting on the bottom edge is out.
 * @param options - Scroll position, viewport, count and sizing.
 * @returns The indices and spacer sizes, which add up to the total.
 */
export function computeRange(options: ComputeRangeOptions): VirtualRange {
  const itemCount = Number.isFinite(options.itemCount) ? Math.max(0, Math.floor(options.itemCount)) : 0;
  if (itemCount === 0) return EmptyRange;

  const overscan = Math.max(0, Math.floor(finite(options.overscan ?? 0)));
  const viewportSize = Math.max(0, finite(options.viewportSize));

  const offsetAt = resolveOffsetAt(options, itemCount);
  const totalSize = offsetAt(itemCount);

  // A stale or bouncing offset lands on the last window rather than an empty one.
  const maxScroll = Math.max(0, totalSize - viewportSize);
  const scrollOffset = clamp(finite(options.scrollOffset), 0, maxScroll);
  const bottomEdge = scrollOffset + viewportSize;

  // Arithmetic only for a positive uniform size, else the search, so both paths agree.
  const uniformSize =
    !options.getOffset && typeof options.estimateSize === 'number' ? Math.max(0, finite(options.estimateSize)) : 0;

  let firstVisible: number;
  let lastVisible: number;

  if (uniformSize > 0) {
    firstVisible = clamp(Math.floor(scrollOffset / uniformSize), 0, itemCount - 1);
    // `ceil(edge / size) - 1` is the last item STARTING before the bottom edge, which is the boundary rule.
    lastVisible = clamp(Math.ceil(bottomEdge / uniformSize) - 1, 0, itemCount - 1);
    if (lastVisible < firstVisible) lastVisible = firstVisible;
  } else {
    firstVisible = findIndexByOffsetAccessor(offsetAt, itemCount, scrollOffset);
    lastVisible = findIndexByOffsetAccessor(offsetAt, itemCount, bottomEdge);
    // An item starting on the bottom edge is off screen, unless nothing else would render.
    if (lastVisible > firstVisible && offsetAt(lastVisible) >= bottomEdge) lastVisible -= 1;
  }

  const startIndex = Math.max(0, firstVisible - overscan);
  const endIndex = Math.min(itemCount - 1, lastVisible + overscan);

  return {
    startIndex,
    endIndex,
    paddingStart: Math.max(0, offsetAt(startIndex)),
    paddingEnd: Math.max(0, totalSize - offsetAt(endIndex + 1)),
  };
}

/** The target offset for a given alignment, before clamping into the scrollable range. */
function alignedOffset(
  align: ScrollAlignment,
  start: number,
  end: number,
  viewportSize: number,
  current: number,
): number {
  switch (align) {
    case ScrollAlignment.Start:
      return start;
    case ScrollAlignment.End:
      return end - viewportSize;
    case ScrollAlignment.Center:
      return start + (end - start) / 2 - viewportSize / 2;
    case ScrollAlignment.Auto: {
      // Holds still when the item is visible or fills the viewport.
      if (start >= current && end <= current + viewportSize) return current;
      if (start <= current && end >= current + viewportSize) return current;
      // An item that cannot fit pins its top edge; otherwise take the shorter of the two edges.
      if (end - start >= viewportSize) return start;
      return start < current ? start : end - viewportSize;
    }
  }
}

/**
 * Returns the scroll offset that shows `index` under an alignment; `auto` leaves a visible item alone.
 * @param options - Geometry, the target index and alignment.
 * @returns The offset, clamped into the scrollable range.
 */
export function computeScrollOffset(options: ComputeScrollOffsetOptions): number {
  const itemCount = Number.isFinite(options.itemCount) ? Math.max(0, Math.floor(options.itemCount)) : 0;
  if (itemCount === 0) return 0;

  const viewportSize = Math.max(0, finite(options.viewportSize));
  const offsetAt = resolveOffsetAt(options, itemCount);
  const totalSize = offsetAt(itemCount);

  const maxScroll = Math.max(0, totalSize - viewportSize);
  const current = clamp(finite(options.scrollOffset), 0, maxScroll);

  const index = clamp(Math.floor(finite(options.index)), 0, itemCount - 1);
  const start = offsetAt(index);
  const end = offsetAt(index + 1);

  return clamp(alignedOffset(options.align ?? ScrollAlignment.Auto, start, end, viewportSize, current), 0, maxScroll);
}
