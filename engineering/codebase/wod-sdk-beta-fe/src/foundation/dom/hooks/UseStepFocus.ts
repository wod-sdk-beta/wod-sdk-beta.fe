import { toValue, watch, type MaybeRefOrGetter } from 'vue';

/**
 * Focuses the heading of the step a multi-step flow just opened; the first render takes no focus.
 *
 * @param headingOf Returns the step's heading, which needs `tabindex="-1"`.
 */
export function useStepFocus<TStep>(
  step: MaybeRefOrGetter<TStep>,
  headingOf: (step: TStep) => HTMLElement | null | undefined,
): void {
  watch(
    () => toValue(step),
    (current) => headingOf(current)?.focus(),
    { flush: 'post' },
  );
}
