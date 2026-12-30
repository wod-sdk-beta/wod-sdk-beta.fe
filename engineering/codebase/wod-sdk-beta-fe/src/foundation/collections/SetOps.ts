// Set relations over arrays: de-duplicated, in the first list's order, with an optional key.

/** Indexes a list by its comparison key — the shared internal step of every relation below. */
function toKeySet<T, TKey>(items: ReadonlyArray<T>, keyFn?: (item: T) => TKey): Set<TKey | T> {
  const keys = new Set<TKey | T>();
  for (const item of items) keys.add(keyFn ? keyFn(item) : item);
  return keys;
}

/**
 * Lists everything in either list by key; on a shared key `first`'s item wins.
 * @param first - The list whose items and order come first.
 * @param second - The list adding what is new.
 * @param keyFn - Extracts the key; the item itself by default.
 * @returns A new array.
 */
export function union<T, TKey = T>(
  first: ReadonlyArray<T>,
  second: ReadonlyArray<T>,
  keyFn?: (item: T) => TKey,
): Array<T> {
  const seen = new Set<TKey | T>();
  const result: Array<T> = [];
  for (const item of first) {
    const key = keyFn ? keyFn(item) : item;
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(item);
  }
  for (const item of second) {
    const key = keyFn ? keyFn(item) : item;
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(item);
  }
  return result;
}

/**
 * Lists the items of `first` whose key is also in `second`.
 * @param first - The list giving items and order.
 * @param second - The membership test.
 * @param keyFn - Extracts the key; the item itself by default.
 * @returns A new array.
 */
export function intersection<T, TKey = T>(
  first: ReadonlyArray<T>,
  second: ReadonlyArray<T>,
  keyFn?: (item: T) => TKey,
): Array<T> {
  const other = toKeySet(second, keyFn);
  const seen = new Set<TKey | T>();
  const result: Array<T> = [];
  for (const item of first) {
    const key = keyFn ? keyFn(item) : item;
    if (!other.has(key) || seen.has(key)) continue;
    seen.add(key);
    result.push(item);
  }
  return result;
}

/**
 * Lists the items of `first` whose key is not in `second`.
 * @param first - The list to subtract from.
 * @param second - The list to subtract.
 * @param keyFn - Extracts the key; the item itself by default.
 * @returns A new array.
 */
export function difference<T, TKey = T>(
  first: ReadonlyArray<T>,
  second: ReadonlyArray<T>,
  keyFn?: (item: T) => TKey,
): Array<T> {
  const other = toKeySet(second, keyFn);
  const seen = new Set<TKey | T>();
  const result: Array<T> = [];
  for (const item of first) {
    const key = keyFn ? keyFn(item) : item;
    if (other.has(key) || seen.has(key)) continue;
    seen.add(key);
    result.push(item);
  }
  return result;
}

/**
 * Lists what is in exactly one list: `first`'s own entries, then `second`'s.
 * @param first - The left list.
 * @param second - The right list.
 * @param keyFn - Extracts the key; the item itself by default.
 * @returns A new array.
 */
export function symmetricDifference<T, TKey = T>(
  first: ReadonlyArray<T>,
  second: ReadonlyArray<T>,
  keyFn?: (item: T) => TKey,
): Array<T> {
  return [...difference(first, second, keyFn), ...difference(second, first, keyFn)];
}
