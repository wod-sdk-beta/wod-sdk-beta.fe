import { computed, toValue, type ComputedRef, type MaybeRefOrGetter } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { replaceQuery } from '../../../QueryWrites';

/** Defines the typed search-params accessor — the current values plus a partial, merge-preserving setter. */
export interface TypedSearchParams<T extends Record<string, string>> {
  /** The current values — each key resolved from the URL, falling back to its default. */
  readonly values: ComputedRef<T>;

  /** Sets a partial subset of keys, preserving the hash and every untouched param already in the URL. */
  readonly setValues: (patch: Partial<T>) => void;
}

/** Typed query params merged over `defaults`, with a setter that keeps every other param. */
export function useTypedSearchParams<T extends Record<string, string>>(
  defaults: MaybeRefOrGetter<T>,
): TypedSearchParams<T> {
  const route = useRoute();
  const router = useRouter();

  const values = computed<T>(() => {
    const resolved = toValue(defaults);
    const merged: Record<string, string> = { ...resolved };
    for (const key of Object.keys(resolved)) {
      const raw = route.query[key];
      // A repeated param takes its first value and a valueless `?flag` the default.
      const value = Array.isArray(raw) ? raw[0] : raw;
      if (typeof value === 'string') merged[key] = value;
    }
    return merged as T;
  });

  const setValues = (patch: Partial<T>): void => {
    const written = Object.entries(patch).filter((entry): entry is [string, string] => entry[1] !== undefined);
    void replaceQuery(router, (query) => ({ ...query, ...Object.fromEntries(written) }));
  };

  return { values, setValues };
}
