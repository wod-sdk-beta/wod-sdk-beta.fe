// Item geometry as cumulative start offsets, so finding the item at a pixel is a binary search.

/** A non-finite or negative size would break the array's monotonicity, so it is floored to 0 at the boundary. */
function normalizeSize(size: number): number {
  return Number.isFinite(size) && size > 0 ? size : 0;
}

/** Cumulative item geometry for a list of a known length. Treat as immutable — build a new one to change it. */
export interface Measurements {
  /** Start offsets, `count + 1` long and non-decreasing; the last is the total size. */
  readonly offsets: ReadonlyArray<number>;

  /** The number of items described. Always a non-negative integer. */
  readonly count: number;
}

/** The zero-item measurements — a shared, identity-stable empty value. */
export const EmptyMeasurements: Measurements = { offsets: [0], count: 0 };

/**
 * Builds the cumulative offsets, once per item, on mount and count changes.
 * @param count - The item count, floored to a safe number.
 * @param sizeAt - The measured or estimated size of an item.
 * @returns The measurements.
 */
export function buildMeasurements(count: number, sizeAt: (index: number) => number): Measurements {
  const safeCount = Number.isFinite(count) ? Math.max(0, Math.floor(count)) : 0;
  if (safeCount === 0) return EmptyMeasurements;

  const offsets = new Array<number>(safeCount + 1);
  offsets[0] = 0;
  let running = 0;
  for (let index = 0; index < safeCount; index += 1) {
    running += normalizeSize(sizeAt(index));
    offsets[index + 1] = running;
  }
  return { offsets, count: safeCount };
}

/**
 * Returns the start edge of an item, or the total size at `count`; other indices clamp.
 * @param measurements - The geometry.
 * @param index - The item index.
 * @returns The offset in pixels.
 */
export function itemOffset(measurements: Measurements, index: number): number {
  const clamped = Math.min(Math.max(Math.floor(index), 0), measurements.count);
  // `clamped` is in range, so `?? 0` only satisfies `noUncheckedIndexedAccess`.
  return measurements.offsets[clamped] ?? 0;
}

/**
 * The size of the item at `index`, derived from its own start edge and the next one.
 *
 * @param measurements The geometry to read.
 * @param index The item index.
 * @returns The item's size in pixels, or 0 when the index is out of range.
 */
export function itemSize(measurements: Measurements, index: number): number {
  if (!Number.isInteger(index) || index < 0 || index >= measurements.count) return 0;
  return itemOffset(measurements, index + 1) - itemOffset(measurements, index);
}

/**
 * The list's total size — the tail entry of the prefix sum.
 *
 * @param measurements The geometry to read.
 * @returns The summed size of every item in pixels.
 */
export function measurementsTotalSize(measurements: Measurements): number {
  return itemOffset(measurements, measurements.count);
}

/**
 * Binary-searches for the last item starting at or before `offset`.
 * @param offsetAt - The non-decreasing start edge of an index.
 * @param count - The number of items.
 * @param offset - The pixel to locate; negative reads as 0.
 * @returns The index, or `-1` with no items.
 */
export function findIndexByOffsetAccessor(offsetAt: (index: number) => number, count: number, offset: number): number {
  if (count <= 0) return -1;
  const target = Number.isFinite(offset) ? Math.max(0, offset) : 0;

  let low = 0;
  let high = count - 1;
  // Item 0 starts at 0 and `target >= 0`, so index 0 always satisfies the predicate — the seed is never wrong.
  let best = 0;
  while (low <= high) {
    const mid = Math.floor(low + (high - low) / 2);
    if (offsetAt(mid) <= target) {
      best = mid;
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }
  return best;
}

/**
 * Locates the item occupying `offset` in O(log n).
 *
 * @param measurements The geometry to search.
 * @param offset The pixel offset to locate. Negative values are treated as 0.
 * @returns The item index at that offset, or `-1` for an empty list.
 */
export function findIndexAtOffset(measurements: Measurements, offset: number): number {
  return findIndexByOffsetAccessor((index) => itemOffset(measurements, index), measurements.count, offset);
}
