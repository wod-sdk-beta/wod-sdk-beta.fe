import { computed, toValue, watchPostEffect, type MaybeRefOrGetter } from 'vue';

/** Runs `callback` on each size change of the element, after layout, until disabled or disposed. */
export function useResizeObserver<T extends HTMLElement = HTMLElement>(
  target: MaybeRefOrGetter<T | null | undefined>,
  callback: (entry: ResizeObserverEntry) => void,
  isEnabled: MaybeRefOrGetter<boolean> = true,
): void {
  // By value, since observing again reports the size again, though nothing was resized.
  const observed = computed(() => (toValue(isEnabled) ? toValue(target) : null));

  watchPostEffect((onCleanup) => {
    const element = observed.value;
    if (!element || typeof ResizeObserver === 'undefined') return;
    let disposed = false;
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!disposed && entry) callback(entry);
    });
    observer.observe(element);
    onCleanup(() => {
      disposed = true;
      observer.disconnect();
    });
  });
}
