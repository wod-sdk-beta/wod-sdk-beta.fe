import { getCurrentScope, onScopeDispose, shallowRef, type ShallowRef } from 'vue';

import type { Result } from '../results';

/** The reactive state of one abortable call that runs when asked. */
export interface AbortableRequest<T, F, TArgs extends Array<unknown> = []> {
  /** The last successful value, kept through a later run and its failure; `null` before the first success. */
  readonly value: Readonly<ShallowRef<T | null>>;

  /** The failure of the last settled run, kept while the next one goes; a success sets it back to `null`. */
  readonly failure: Readonly<ShallowRef<F | null>>;

  /** Whether the latest run is still going. */
  readonly isPending: Readonly<ShallowRef<boolean>>;

  /** Runs the call, aborting the one before; resolves its value, or `null` for a failure or a superseded run. */
  readonly run: (...args: TArgs) => Promise<T | null>;
}

/** Runs a call on demand and keeps only the latest answer, aborting the older one and the rest on disposal. */
export function useAbortableRequest<T, F, TArgs extends Array<unknown> = []>(
  call: (signal: AbortSignal, ...args: TArgs) => Promise<Result<T, F>>,
): AbortableRequest<T, F, TArgs> {
  const value = shallowRef<T | null>(null);
  const failure = shallowRef<F | null>(null);
  const isPending = shallowRef(false);
  let controller: AbortController | null = null;

  async function run(...args: TArgs): Promise<T | null> {
    controller?.abort();
    const own = new AbortController();
    controller = own;
    isPending.value = true;

    let result: Result<T, F>;
    try {
      result = await call(own.signal, ...args);
    } catch (error) {
      if (own.signal.aborted) return null;
      isPending.value = false;
      failure.value = error as F;
      return null;
    }

    if (own.signal.aborted) return null;
    isPending.value = false;
    if (result.ok) {
      failure.value = null;
      value.value = result.value;
      return result.value;
    }
    failure.value = result.failure;
    return null;
  }

  if (getCurrentScope()) {
    onScopeDispose(() => {
      controller?.abort();
      isPending.value = false;
    });
  }

  return { value, failure, isPending, run };
}
