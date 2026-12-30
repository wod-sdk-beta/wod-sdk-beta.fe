import { onScopeDispose, toValue, watch, type MaybeRefOrGetter } from 'vue';
import { useEventListener } from './UseEventListener';

/** Marks an element while it scrolls, which the `scrollbar-auto-hide` styles read. */
export const ScrollingAttribute = 'data-scrolling';

/** The quiet time after which an element is idle again (ms). */
export const ScrollIdleDelay = 800;

/** An element that may not be there yet. */
type Target = HTMLElement | null | undefined;

/**
 * Marks an element while it scrolls, without a re-render, so a touch device can show its scrollbar.
 *
 * @param isEnabled Turning it off clears the mark.
 */
export function useScrollActivity(target: MaybeRefOrGetter<Target>, isEnabled: MaybeRefOrGetter<boolean> = true): void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  /** The element that holds the mark, which `target` may have left since. */
  let marked: HTMLElement | undefined;

  /** Removes the mark and its timer. */
  function clear(): void {
    if (timer !== undefined) clearTimeout(timer);
    timer = undefined;
    marked?.removeAttribute(ScrollingAttribute);
    marked = undefined;
  }

  useEventListener(
    'scroll',
    () => {
      const element = toValue(target);
      if (!element || !toValue(isEnabled)) return;
      if (marked !== element) clear();
      marked = element;
      element.setAttribute(ScrollingAttribute, '');
      if (timer !== undefined) clearTimeout(timer);
      timer = setTimeout(clear, ScrollIdleDelay);
    },
    target,
    { passive: true },
  );

  watch(
    () => toValue(isEnabled),
    (enabled) => {
      if (!enabled) clear();
    },
  );

  onScopeDispose(clear);
}
