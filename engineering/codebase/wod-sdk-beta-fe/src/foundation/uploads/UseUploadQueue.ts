// Vue bindings over the upload queue, keyed on its version; options are read once but `transport` is live.

import { computed, onScopeDispose, toValue, type ComputedRef, type MaybeRefOrGetter, type ShallowRef } from 'vue';

import { useStoreVersion } from '../state/hooks/UseStoreVersion';

import type { UploadItem } from './UploadItem';
import { createUploadQueue, type UploadQueue, type UploadQueueOptions, type UploadQueueState } from './UploadQueue';

/** Tracks a queue's version, for deriving a custom projection. */
export function useUploadQueueVersion<TResult = unknown>(queue: UploadQueue<TResult>): Readonly<ShallowRef<number>> {
  return useStoreVersion(queue);
}

/** The item list plus the aggregate state of an explicitly-owned queue, updating the caller on every change. */
export function useUploadQueueSnapshot<TResult = unknown>(
  queue: UploadQueue<TResult>,
): {
  readonly items: ComputedRef<ReadonlyArray<UploadItem<TResult>>>;
  readonly state: ComputedRef<UploadQueueState>;
} {
  const version = useUploadQueueVersion(queue);
  // `version` is the mutation cursor that invalidates both reads — touched, then discarded.
  return {
    items: computed(() => {
      void version.value;
      return queue.items();
    }),
    state: computed(() => {
      void version.value;
      return queue.state();
    }),
  };
}

/** What {@link useUploadQueue} hands a component — live state plus every queue action. */
export interface UseUploadQueueControls<TResult = unknown> {
  /** The underlying queue, for anything the flattened actions don't cover (`get`, `subscribe`, passing it down). */
  readonly queue: UploadQueue<TResult>;

  /** Every item in admission order, refreshed on each change. */
  readonly items: ComputedRef<ReadonlyArray<UploadItem<TResult>>>;

  /** The aggregate snapshot — counts, byte totals, overall progress. */
  readonly state: ComputedRef<UploadQueueState>;

  /** Admits one file or many; returns the new item ids. See `UploadQueue.add`. */
  readonly add: UploadQueue<TResult>['add'];

  /** Aborts one item. See `UploadQueue.cancel`. */
  readonly cancel: UploadQueue<TResult>['cancel'];

  /** Aborts every queued and uploading item. */
  readonly cancelAll: UploadQueue<TResult>['cancelAll'];

  /** Re-queues a failed or cancelled item. */
  readonly retry: UploadQueue<TResult>['retry'];

  /** Drops an item, aborting it first when in flight. */
  readonly remove: UploadQueue<TResult>['remove'];

  /** Drops every item, cancelling anything still in flight. */
  readonly clear: UploadQueue<TResult>['clear'];
}

/**
 * Creates a queue for the component's lifetime, cancelling its uploads on disposal.
 * @remarks To keep uploads alive, hoist `createUploadQueue` and use {@link useUploadQueueSnapshot}.
 * @param options - Queue configuration; `transport` stays live and the rest is read once.
 */
export function useUploadQueue<TResult = unknown>(
  options: MaybeRefOrGetter<UploadQueueOptions<TResult>>,
): UseUploadQueueControls<TResult> {
  const queue = createUploadQueue<TResult>({
    ...toValue(options),
    // Delegated, not captured: the current transport handles every attempt.
    transport: { upload: (file, context) => toValue(options).transport.upload(file, context) },
  });

  onScopeDispose(queue.clear);
  const { items, state } = useUploadQueueSnapshot(queue);

  return {
    queue,
    items,
    state,
    add: queue.add,
    cancel: queue.cancel,
    cancelAll: queue.cancelAll,
    retry: queue.retry,
    remove: queue.remove,
    clear: queue.clear,
  };
}
