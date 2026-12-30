// Immutable list operations: each returns a new array, and positional edits clamp instead of throwing.

import { NumberExtensions } from '../numbers/NumberExtensions';

import { Equality, type EqualityComparer } from './Equality';

/**
 * Removes duplicates, keeping each key's first occurrence and the input's order.
 * @param items - The source list.
 * @param keyFn - Extracts the key from an item and its index; the item itself by default.
 * @returns A new array with the first item per distinct key.
 */
export function unique<T, TKey = T>(items: ReadonlyArray<T>, keyFn?: (item: T, index: number) => TKey): Array<T> {
  const seen = new Set<TKey | T>();
  const result: Array<T> = [];
  items.forEach((item, index) => {
    const key = keyFn ? keyFn(item, index) : item;
    if (seen.has(key)) return;
    seen.add(key);
    result.push(item);
  });
  return result;
}

/**
 * Groups items by an extracted key into a `Map` in first-seen key order.
 * @param items - The source list.
 * @param keyFn - Extracts the group key from an item and its index.
 * @returns A new `Map` of key to that key's items.
 */
export function groupBy<T, TKey>(
  items: ReadonlyArray<T>,
  keyFn: (item: T, index: number) => TKey,
): Map<TKey, Array<T>> {
  const groups = new Map<TKey, Array<T>>();
  items.forEach((item, index) => {
    const key = keyFn(item, index);
    const group = groups.get(key);
    if (group) group.push(item);
    else groups.set(key, [item]);
  });
  return groups;
}

/**
 * Splits a list in two by a predicate, in one pass, preserving order in both halves.
 *
 * @param items The source list; never mutated.
 * @param predicate Decides whether an item belongs to the first half.
 * @returns A `[matched, rest]` tuple of two new arrays.
 */
export function partition<T>(
  items: ReadonlyArray<T>,
  predicate: (item: T, index: number) => boolean,
): [Array<T>, Array<T>] {
  const matched: Array<T> = [];
  const rest: Array<T> = [];
  items.forEach((item, index) => {
    (predicate(item, index) ? matched : rest).push(item);
  });
  return [matched, rest];
}

/**
 * Slices a list into consecutive groups of at most `size`.
 * @param items - The source list.
 * @param size - The group length, a positive integer.
 * @returns The groups; an empty input gives `[]`.
 * @throws {RangeError} When `size` is not a positive integer.
 */
export function chunk<T>(items: ReadonlyArray<T>, size: number): Array<Array<T>> {
  if (!Number.isInteger(size) || size < 1) {
    throw new RangeError(`chunk: size must be a positive integer, received ${String(size)}`);
  }
  const result: Array<Array<T>> = [];
  for (let index = 0; index < items.length; index += size) {
    result.push(items.slice(index, index + size));
  }
  return result;
}

/**
 * Moves one item as a drag would: removed first, then inserted at `to` in the shorter list.
 * @param items - The source list.
 * @param from - The index of the item, clamped into range.
 * @param to - The index it takes afterwards, clamped into range.
 * @returns A new array.
 */
export function move<T>(items: ReadonlyArray<T>, from: number, to: number): Array<T> {
  const result = [...items];
  if (result.length === 0) return result;
  const lastIndex = result.length - 1;
  const fromIndex = Math.min(Math.max(Math.trunc(from), 0), lastIndex);
  const toIndex = Math.min(Math.max(Math.trunc(to), 0), lastIndex);
  if (fromIndex === toIndex) return result;
  const [moved] = result.splice(fromIndex, 1);
  result.splice(toIndex, 0, moved as T);
  return result;
}

/**
 * Inserts one value at an index clamped to `[0, length]`.
 * @param items - The source list.
 * @param index - Where the value lands.
 * @param value - The value to insert.
 * @returns A new array one longer.
 */
export function insertAt<T>(items: ReadonlyArray<T>, index: number, value: T): Array<T> {
  const result = [...items];
  const at = Math.min(Math.max(Math.trunc(index), 0), result.length);
  result.splice(at, 0, value);
  return result;
}

/**
 * Removes the item at an index. An out-of-range index removes nothing and still returns a fresh copy.
 *
 * @param items The source list; never mutated.
 * @param index The index to drop.
 * @returns A new array, one shorter when the index was in range.
 */
export function removeAt<T>(items: ReadonlyArray<T>, index: number): Array<T> {
  const result = [...items];
  const at = Math.trunc(index);
  if (!Number.isFinite(at) || at < 0 || at >= result.length) return result;
  result.splice(at, 1);
  return result;
}

/**
 * Replaces the item at an index; an index out of range replaces nothing.
 * @param items - The source list.
 * @param index - The index to overwrite.
 * @param value - The replacement.
 * @returns A new array of the same length.
 */
export function replaceAt<T>(items: ReadonlyArray<T>, index: number, value: T): Array<T> {
  const result = [...items];
  const at = Math.trunc(index);
  if (!Number.isFinite(at) || at < 0 || at >= result.length) return result;
  result[at] = value;
  return result;
}

/**
 * Appends an item when absent and removes every match when present.
 * @param items - The source list.
 * @param item - The value to toggle.
 * @param equalsFn - Matches an entry to the item; `Object.is` by default.
 * @returns A new array.
 */
export function toggleItem<T>(
  items: ReadonlyArray<T>,
  item: T,
  equalsFn: EqualityComparer<T> = Equality.strictEquals,
): Array<T> {
  const remaining = items.filter((candidate) => !equalsFn(candidate, item));
  return remaining.length === items.length ? [...items, item] : remaining;
}

/**
 * Pairs two lists by position, stopping at the shorter one.
 * @param first - The list of first slots.
 * @param second - The list of second slots.
 * @returns A new array of tuples.
 */
export function zip<TFirst, TSecond>(
  first: ReadonlyArray<TFirst>,
  second: ReadonlyArray<TSecond>,
): Array<[TFirst, TSecond]> {
  const length = Math.min(first.length, second.length);
  const result: Array<[TFirst, TSecond]> = [];
  for (let index = 0; index < length; index += 1) {
    result.push([first[index] as TFirst, second[index] as TSecond]);
  }
  return result;
}

/**
 * Splits a list of pairs back into two lists — the inverse of {@link zip}.
 *
 * @param pairs The tuples to split.
 * @returns A `[firsts, seconds]` tuple of two new arrays, each as long as `pairs`.
 */
export function unzip<TFirst, TSecond>(
  pairs: ReadonlyArray<readonly [TFirst, TSecond]>,
): [Array<TFirst>, Array<TSecond>] {
  const first: Array<TFirst> = [];
  const second: Array<TSecond> = [];
  for (const pair of pairs) {
    first.push(pair[0]);
    second.push(pair[1]);
  }
  return [first, second];
}

/**
 * Builds numbers over `[start, end)`; a step pointing away from `end` gives an empty array.
 * @param start - The first value.
 * @param end - The exclusive bound.
 * @param step - The increment, 1 by default.
 * @returns A new array.
 * @throws {RangeError} When `step` is zero or an argument is not finite.
 */
export function range(start: number, end: number, step = 1): Array<number> {
  if (!Number.isFinite(start) || !Number.isFinite(end)) {
    throw new RangeError(`range: start and end must be finite, received ${String(start)}..${String(end)}`);
  }
  if (step === 0 || !Number.isFinite(step)) {
    throw new RangeError(`range: step must be a non-zero finite number, received ${String(step)}`);
  }
  const decimals = Math.max(NumberExtensions.decimalsOf(start), NumberExtensions.decimalsOf(step));
  const valueAt = (index: number): number => NumberExtensions.round(start + index * step, decimals);
  const result: Array<number> = [];
  // Multiplied, not summed: a sum of tenths drifts and yields one value too many.
  for (let value = start; step > 0 ? value < end : value > end; value = valueAt(result.length)) {
    if (result.at(-1) === value) throw new RangeError('range: step cannot advance at this magnitude.');
    result.push(value);
  }
  return result;
}
