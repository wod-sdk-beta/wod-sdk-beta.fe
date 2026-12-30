import { computed, watchPostEffect } from 'vue';

import { useMutationObserver } from '../../observers';
import { isRightToLeft } from '../IsRightToLeft';

/** @internal The attributes whose change can flip a reading direction. */
const DirectionAttributes = ['dir'] as const;

/**
 * Runs `onChange` when a `dir` attribute in the element's document flips its reading direction.
 * @param target - The element to watch; none watches nothing.
 * @param onChange - Runs once per flip.
 */
export function useDirectionChange(target: () => HTMLElement | null | undefined, onChange: () => void): void {
  let wasRightToLeft = false;
  // By value, so a getter with the same answer does not read a flip that is still to be reported.
  const element = computed(() => target());

  watchPostEffect(() => {
    wasRightToLeft = isRightToLeft(element.value);
  });

  useMutationObserver(
    () => element.value?.ownerDocument.documentElement,
    () => {
      const isMirrored = isRightToLeft(element.value);
      if (isMirrored === wasRightToLeft) return;
      wasRightToLeft = isMirrored;
      onChange();
    },
    { attributeFilter: DirectionAttributes, subtree: true },
  );
}
