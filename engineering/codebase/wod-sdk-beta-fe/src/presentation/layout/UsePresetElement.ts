import { computed, useTemplateRef, type ComputedRef } from 'vue';

/** @internal Returns the root element of the general layout a preset renders under `ref="inner"`. */
export function usePresetElement(): ComputedRef<HTMLElement | null> {
  const inner = useTemplateRef<{ el: HTMLElement | null }>('inner');
  return computed(() => inner.value?.el ?? null);
}
