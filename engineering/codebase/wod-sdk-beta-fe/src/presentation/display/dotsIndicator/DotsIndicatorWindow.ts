import { slidingWindowOf } from '../../../foundation/collections';
import { Align, type InlineSide } from '../../../foundation/styles';

/** Represents one dot of a windowed indicator. */
export interface DotsIndicatorDot {
  /** The item this dot stands for, zero-based. */
  readonly position: number;

  /** Whether it is the current item's dot. */
  readonly isActive: boolean;

  /** `start` or `end` when it is the window's edge dot and more items lie beyond it, so it is drawn smaller. */
  readonly edge?: InlineSide;
}

/** Returns the dots of a sliding window over the items, the edge dots marked where more items lie beyond them. */
export function dotsIndicatorWindowOf(
  count: number,
  index: number,
  maxVisible: number,
): ReadonlyArray<DotsIndicatorDot> {
  const window = slidingWindowOf(count, index, maxVisible);
  return Array.from({ length: window.size }, (_unused, offset): DotsIndicatorDot => {
    const position = window.start + offset;
    const isActive = offset === window.offset;
    if (!isActive && offset === 0 && window.hasBefore) return { position, isActive, edge: Align.Start };
    if (!isActive && offset === window.size - 1 && window.hasAfter) return { position, isActive, edge: Align.End };
    return { position, isActive };
  });
}
