import { computed, toValue, type ComputedRef, type MaybeRefOrGetter, type ShallowRef } from 'vue';
import { useMediaQuery, type MediaQueryOptions } from './UseMediaQuery';
import type { BreakpointScale } from '../Breakpoints';

/** Builds the "at least `key`" query, one that never matches when the scale has no valid width for it. */
function atLeastQuery(scale: BreakpointScale, key: string): string {
  const width = scale[key];
  return typeof width === 'number' && Number.isFinite(width) && width >= 0 ? `(min-width: ${width}px)` : 'not all';
}

/**
 * Tracks whether the viewport is at least the `key` breakpoint; `false` on the server and the first render.
 *
 * @param scale The app's breakpoint map.
 * @param key The breakpoint name.
 */
export function useBreakpointUp<TScale extends BreakpointScale>(
  scale: MaybeRefOrGetter<TScale>,
  key: MaybeRefOrGetter<Extract<keyof TScale, string>>,
  options?: MediaQueryOptions,
): Readonly<ShallowRef<boolean>> {
  return useMediaQuery(() => atLeastQuery(toValue(scale), toValue(key)), options);
}

/**
 * Tracks whether the viewport is narrower than the `key` breakpoint; `true` on the server and the first render.
 *
 * @param scale The app's breakpoint map.
 * @param key The breakpoint name.
 */
export function useBreakpointBelow<TScale extends BreakpointScale>(
  scale: MaybeRefOrGetter<TScale>,
  key: MaybeRefOrGetter<Extract<keyof TScale, string>>,
  options?: MediaQueryOptions,
): ComputedRef<boolean> {
  const atLeast = useBreakpointUp(scale, key, { initialValue: !(options?.initialValue ?? true) });
  return computed(() => !atLeast.value);
}
