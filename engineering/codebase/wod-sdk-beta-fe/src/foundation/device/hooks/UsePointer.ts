import { computed, type ComputedRef } from 'vue';

import { useMediaQuery } from './UseMediaQuery';

import { PointerType } from '../enums/PointerType';

// The primary pointer, not `any-pointer`: a touch laptop driven by mouse must keep mouse sizing.
const FinePointerQuery = '(pointer: fine)';
const CoarsePointerQuery = '(pointer: coarse)';
const HoverQuery = '(hover: hover)';

/** Tracks the precision of the primary pointer; `none` under SSR, so never hide anything behind it. */
export function usePointerType(): ComputedRef<PointerType> {
  const fine = useMediaQuery(FinePointerQuery);
  const coarse = useMediaQuery(CoarsePointerQuery);

  // `fine` first, so a browser reporting both resolves to the more capable pointer.
  return computed(() => {
    if (fine.value) return PointerType.Fine;
    if (coarse.value) return PointerType.Coarse;
    return PointerType.None;
  });
}

/**
 * Tracks whether the primary pointer can hover; `false` under SSR.
 *
 * @remarks Never make hover the only path to an action: a touch screen cannot reach it.
 */
export function useHoverCapability(): ComputedRef<boolean> {
  const hover = useMediaQuery(HoverQuery);
  return computed(() => hover.value);
}
