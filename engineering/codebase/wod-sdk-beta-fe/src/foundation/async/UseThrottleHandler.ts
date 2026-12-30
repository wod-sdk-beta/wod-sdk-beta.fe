import { toValue, type MaybeRefOrGetter } from 'vue';

/** Throttles an event handler: the first call of each `throttleMs` window runs and the rest are default-prevented. */
export function useThrottleHandler<E extends Event = Event>(
  handler: ((event: E) => void) | undefined,
  throttleMs: MaybeRefOrGetter<number | undefined>,
): (event: E) => void {
  let lastTime = 0;
  return (event: E): void => {
    const interval = toValue(throttleMs);
    if (interval !== undefined) {
      const now = Date.now();
      const elapsed = now - lastTime;
      // Negative after the clock is set back, which opens a new window.
      if (elapsed >= 0 && elapsed < interval) {
        event.preventDefault();
        return;
      }
      lastTime = now;
    }
    handler?.(event);
  };
}
