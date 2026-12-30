// Reacts to DOM changes made by code this component does not own, passing records as one batch.

import { computed, toValue, watchPostEffect, type MaybeRefOrGetter } from 'vue';

import { observeMutation, supportsMutationObserver, type MutationOptions } from '../ObserveMutation';

/** The `MutationObserverInit` flags plus the one lifecycle knob. */
export interface UseMutationObserverOptions extends MutationOptions {
  /** Whether the node is observed. Default `true`; `false` suspends, `true` again re-subscribes. */
  readonly isEnabled?: boolean;
}

/**
 * Runs `callback` when the node behind `target` mutates, watching `childList` by default.
 * @param target - The node; a change re-subscribes.
 * @param callback - Receives the records and the observer.
 * @param options - The mutation kinds and `isEnabled`.
 */
export function useMutationObserver<T extends Node>(
  target: MaybeRefOrGetter<T | null | undefined>,
  callback: (records: ReadonlyArray<MutationRecord>, observer: MutationObserver) => void,
  options?: MaybeRefOrGetter<UseMutationObserverOptions | undefined>,
): void {
  // Both by value: observing again drops the records the observer still holds.
  const observed = computed(() => (toValue(options)?.isEnabled === false ? null : toValue(target)));
  const settings = computed(() => JSON.stringify(toValue(options) ?? {}));

  watchPostEffect((onCleanup) => {
    const init = JSON.parse(settings.value) as UseMutationObserverOptions;
    const node = observed.value;
    if (!node || !supportsMutationObserver()) return;

    const dispose = observeMutation(node, (records, observer) => callback(records, observer), init);
    onCleanup(dispose);
  });
}
