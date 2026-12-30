// Keyed-collection helpers: list to lookup, and reshaping a `Map` or record without mutating it.

/**
 * Indexes a list by key into a `Map`; the last item wins a duplicate, unlike {@link groupBy}.
 * @param items - The source list.
 * @param keyFn - Extracts the key from an item and its index.
 * @returns A new `Map` in first-seen key order.
 */
export function keyBy<T, TKey>(items: ReadonlyArray<T>, keyFn: (item: T, index: number) => TKey): Map<TKey, T> {
  const result = new Map<TKey, T>();
  items.forEach((item, index) => {
    result.set(keyFn(item, index), item);
  });
  return result;
}

/**
 * Transforms every value of a `Map` or record, keeping keys, order and container kind.
 * @param source - The source.
 * @param mapFn - Produces the new value from the value and its key.
 * @returns A new container with the same keys.
 */
export function mapValues<TKey, TValue, TResult>(
  source: ReadonlyMap<TKey, TValue>,
  mapFn: (value: TValue, key: TKey) => TResult,
): Map<TKey, TResult>;
/**
 * Transforms every value, keeping the keys and their order.
 *
 * @param source The record whose values should be transformed; never mutated.
 * @param mapFn Produces the replacement value from the current value and its key.
 * @returns A new record with the same own enumerable string keys.
 */
export function mapValues<TKey extends PropertyKey, TValue, TResult>(
  source: Readonly<Record<TKey, TValue>>,
  mapFn: (value: TValue, key: TKey) => TResult,
): Record<TKey, TResult>;
export function mapValues(
  source: ReadonlyMap<unknown, unknown> | object,
  mapFn: (value: never, key: never) => unknown,
): Map<unknown, unknown> | Record<string, unknown> {
  if (source instanceof Map) {
    const mapped = new Map<unknown, unknown>();
    for (const [key, value] of source.entries()) {
      mapped.set(key, mapFn(value as never, key as never));
    }
    return mapped;
  }
  const record = source as Record<string, unknown>;
  const mapped: Record<string, unknown> = {};
  for (const key of Object.keys(record)) {
    defineEntry(mapped, key, mapFn(record[key] as never, key as never));
  }
  return mapped;
}

/**
 * Copies the named keys the source owns into a new object.
 * @param source - The source.
 * @param keys - The keys to keep.
 * @returns A new object; an absent key is not added as `undefined`.
 */
export function pickKeys<T extends object, TKey extends keyof T>(source: T, keys: ReadonlyArray<TKey>): Pick<T, TKey> {
  const result = {} as Pick<T, TKey>;
  for (const key of keys) {
    if (Object.prototype.hasOwnProperty.call(source, key)) defineEntry(result, key, source[key]);
  }
  return result;
}

/**
 * Copies every own string key except the named ones into a new object.
 * @param source - The source.
 * @param keys - The keys to drop.
 * @returns A new object without them.
 */
export function omitKeys<T extends object, TKey extends keyof T>(source: T, keys: ReadonlyArray<TKey>): Omit<T, TKey> {
  const omitted = new Set<PropertyKey>(keys.map((key) => (typeof key === 'number' ? String(key) : key)));
  const record = source as Record<string, unknown>;
  const result: Record<string, unknown> = {};
  for (const key of Object.keys(record)) {
    if (!omitted.has(key)) defineEntry(result, key, record[key]);
  }
  return result as Omit<T, TKey>;
}

/**
 * Collects key/value pairs into a record; the last pair wins a duplicate key.
 * @param entries - Any iterable of pairs.
 * @returns A new record.
 */
export function entriesToRecord<TKey extends PropertyKey, TValue>(
  entries: Iterable<readonly [TKey, TValue]>,
): Record<TKey, TValue> {
  const result = {} as Record<TKey, TValue>;
  for (const [key, value] of entries) defineEntry(result, key, value);
  return result;
}

/**
 * Lists a record's own string keys with their values, keeping the key type.
 * @param record - The record.
 * @returns A new array of tuples.
 */
export function recordToEntries<TKey extends PropertyKey, TValue>(
  record: Readonly<Record<TKey, TValue>>,
): Array<[TKey, TValue]> {
  const keys = Object.keys(record) as Array<TKey & string>;
  return keys.map((key) => [key, record[key]]);
}

/**
 * Swaps keys and values; the last key wins a shared value.
 * @param record - The record.
 * @returns A new record from value to key.
 */
export function invertRecord<TKey extends PropertyKey, TValue extends PropertyKey>(
  record: Readonly<Record<TKey, TValue>>,
): Record<TValue, TKey> {
  const result = {} as Record<TValue, TKey>;
  for (const [key, value] of recordToEntries(record)) defineEntry(result, value, key);
  return result;
}

/** Defines data without invoking Object.prototype's legacy __proto__ setter. */
function defineEntry(target: object, key: PropertyKey, value: unknown): void {
  Object.defineProperty(target, key, { value, writable: true, enumerable: true, configurable: true });
}
