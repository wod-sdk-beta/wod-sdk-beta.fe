<script lang="ts">
/** Defines props for the grab handle of a bottom sheet. */
export interface OverlayHandleProps {
  /** Steps between rests: a focusable separator that speaks its height; else for the pointer only. Default `false`. */
  readonly isAdjustable?: boolean;

  /** The rest the panel sits at, from 0. Default 0. */
  readonly index?: number;

  /** The number of rests the panel has. Default 1. */
  readonly count?: number;
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { useLocale } from '../../foundation/i18n';
import { FocusRing } from '../../foundation/styles';

/** Renders the grab handle at the top of a bottom sheet. */
defineOptions({ name: 'OverlayHandle' });

const props = withDefaults(defineProps<OverlayHandleProps>(), { isAdjustable: false, index: 0, count: 1 });

const locale = useLocale();
const el = useTemplateRef<HTMLDivElement>('el');

/** The attributes of the separator a keyboard steps; a pointer-only handle is hidden from assistive tech. */
const semantics = computed(() => {
  if (!props.isAdjustable) return { 'aria-hidden': 'true' as const };
  const position = { index: props.index + 1, count: props.count };
  return {
    role: 'separator',
    'aria-orientation': 'horizontal' as const,
    'aria-valuenow': props.index,
    'aria-valuemin': 0,
    'aria-valuemax': props.count - 1,
    'aria-valuetext': locale.t('OverlayHandle.snapPosition', position, 'Height {index} of {count}'),
    'aria-label': locale.t('OverlayHandle.resize', undefined, 'Resize sheet'),
    tabindex: 0,
  };
});

defineExpose({ el });
</script>

<template>
  <div
    ref="el"
    data-sheet-handle
    v-bind="semantics"
    class="flex h-7 w-full shrink-0 cursor-grab touch-none items-center justify-center active:cursor-grabbing"
    :class="props.isAdjustable && [FocusRing.Ring, 'focus-visible:ring-inset']"
  >
    <span aria-hidden="true" class="h-1 w-10 rounded-full bg-border-strong forced-colors:bg-[CanvasText]" />
  </div>
</template>
