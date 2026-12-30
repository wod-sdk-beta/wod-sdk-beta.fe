import { getCurrentInstance, toValue, watch, type MaybeRefOrGetter, type ShallowRef } from 'vue';

import type { Result } from '../results';

import { useAbortableRequest } from './UseAbortableRequest';

/** The reactive state of one abortable load. */
export interface AbortableResource<T, F> {
  /** The last successful value, kept through a later load and its failure; `null` before the first success. */
  readonly value: Readonly<ShallowRef<T | null>>;

  /** The failure of the last settled load, kept while a `reload()` runs; a success or a new source clears it. */
  readonly failure: Readonly<ShallowRef<F | null>>;

  /** Whether the latest load is still running. */
  readonly isPending: Readonly<ShallowRef<boolean>>;

  /** Starts the load again for the current source and resolves when that load settles; the latest call wins. */
  readonly reload: () => Promise<void>;
}

/** Loads a value for `source` and keeps only the latest answer, aborting the older load and the rest on disposal. */
export function useAbortableResource<TSource, T, F>(
  source: MaybeRefOrGetter<TSource>,
  load: (source: TSource, signal: AbortSignal) => Promise<Result<T, F>>,
): AbortableResource<T, F> {
  const { value, failure, isPending, run } = useAbortableRequest((signal) => load(toValue(source), signal));

  async function reload(): Promise<void> {
    await run();
  }

  // A server render sends no request, and renders what the client renders before the first answer: pending.
  if (getCurrentInstance() && typeof window === 'undefined') (isPending as ShallowRef<boolean>).value = true;
  else {
    watch(
      () => toValue(source),
      () => {
        /* The failure was the older source's own. */
        (failure as ShallowRef<F | null>).value = null;
        void reload();
      },
      { immediate: true },
    );
  }

  return { value, failure, isPending, reload };
}
