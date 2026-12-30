import type { ShallowRef } from 'vue';

import { useMediaQuery, type MediaQueryOptions } from './UseMediaQuery';

/** The media query of the reduced-motion setting. */
const ReducedMotionQuery = '(prefers-reduced-motion: reduce)';

/** Tracks the reduced-motion setting; when true, show a static final state instead of animating. */
export function useReducedMotion(options?: MediaQueryOptions): Readonly<ShallowRef<boolean>> {
  return useMediaQuery(ReducedMotionQuery, options);
}
